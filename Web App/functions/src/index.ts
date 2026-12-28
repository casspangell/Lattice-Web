import { createHash } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { logger } from "firebase-functions";
import { onDocumentCreated, onDocumentWritten } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { getRegisteredDeviceTokens, markDeviceTokenInvalid } from "./devices";

initializeApp();

const GENERIC_NOTIFICATION_BODY = "You have a new message.";

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// The client's Firebase Auth UID: from the conversation when the client was linked by invite,
// otherwise the Auth account whose email is the one on the coach's client record (the same
// email match the Firestore rules use to let that client read the conversation).
async function resolveClientUid(ownerUid: string, clientId: string, conversationClientUid: unknown): Promise<string | null> {
  if (typeof conversationClientUid === "string" && conversationClientUid) {
    return conversationClientUid;
  }

  const db = getFirestore();
  const coachClient = await db.collection("coaches").doc(ownerUid).collection("clients").doc(clientId).get();
  const email = coachClient.get("email");

  if (typeof email !== "string" || !email) {
    return null;
  }

  try {
    const user = await getAuth().getUserByEmail(email);
    return user.uid;
  } catch (error) {
    logger.warn("No Auth account for the client's email", {
      ownerUid,
      clientId,
      code: (error as { code?: string }).code,
    });
    return null;
  }
}

async function sendOwnerMessageNotification(ownerUid: string, conversationId: string, messageId: string) {
  const db = getFirestore();
  const conversationRef = db.collection("users").doc(ownerUid).collection("conversations").doc(conversationId);
  const conversationSnapshot = await conversationRef.get();

  if (!conversationSnapshot.exists) {
    logger.warn("Push skipped: conversation not found", { ownerUid, conversationId, messageId });
    return;
  }

  const clientUid = await resolveClientUid(
    ownerUid,
    String(conversationSnapshot.get("clientId") ?? conversationId),
    conversationSnapshot.get("clientUid"),
  );

  if (!clientUid) {
    logger.warn("Push skipped: no client account found for conversation", { ownerUid, conversationId, messageId });
    return;
  }

  await sendClientPush(
    clientUid,
    GENERIC_NOTIFICATION_BODY,
    {
      ownerUid,
      conversationId,
      messageId,
      clientId: String(conversationSnapshot.get("clientId") ?? conversationId),
    },
    { conversationId, messageId },
  );
}

async function sendClientPush(
  clientUid: string,
  body: string,
  data: Record<string, string>,
  logContext: Record<string, string>,
) {
  const devices = await getRegisteredDeviceTokens(clientUid);

  if (devices.length === 0) {
    logger.warn("Push skipped: client has no registered devices", { clientUid, ...logContext });
    return;
  }

  logger.info("Sending push", { clientUid, deviceCount: devices.length, ...logContext });

  const response = await getMessaging().sendEachForMulticast({
    tokens: devices.map((device) => device.token),
    notification: {
      title: "Lattice",
      body,
    },
    data,
    apns: {
      payload: {
        aps: {
          sound: "default",
        },
      },
    },
  });

  logger.info("Push result", {
    ...logContext,
    successCount: response.successCount,
    failureCount: response.failureCount,
    errors: response.responses
      .filter((result) => !result.success)
      .map((result) => ({ code: result.error?.code, message: result.error?.message })),
  });

  await Promise.all(
    response.responses.map(async (result, index) => {
      if (result.success) {
        return;
      }

      const code = result.error?.code ?? "";
      if (
        code.includes("registration-token-not-registered") ||
        code.includes("invalid-registration-token") ||
        code.includes("invalid-argument")
      ) {
        await markDeviceTokenInvalid(clientUid, devices[index].deviceId);
      }
    }),
  );
}

async function sendAssignmentNotification(ownerUid: string, assignmentId: string, clientId: string) {
  const clientSnapshot = await getFirestore()
    .collection("users")
    .doc(ownerUid)
    .collection("clients")
    .doc(clientId)
    .get();

  const clientUid = await resolveClientUid(ownerUid, clientId, clientSnapshot.get("clientUid"));

  if (!clientUid) {
    logger.warn("Push skipped: no client account found for assignment", { ownerUid, assignmentId, clientId });
    return;
  }

  await sendClientPush(
    clientUid,
    "You have a new product assignment.",
    {
      type: "assignment",
      ownerUid,
      clientId,
      assignmentId,
    },
    { assignmentId, clientId },
  );
}

export const onInviteWritten = onDocumentWritten("users/{ownerUid}/clientInvites/{inviteId}", async (event) => {
  const after = event.data?.after;
  const before = event.data?.before;
  const codeHash = after?.get("codeHash") ?? before?.get("codeHash");

  if (typeof codeHash !== "string" || !codeHash) {
    return;
  }

  const inviteCodeRef = getFirestore().collection("inviteCodes").doc(codeHash);

  if (!after?.exists || after.get("usedAt")) {
    await inviteCodeRef.delete();
    return;
  }

  await inviteCodeRef.set({
    ownerUid: event.params.ownerUid,
    clientId: after.get("clientId"),
    inviteId: event.params.inviteId,
    expiresAt: after.get("expiresAt"),
    createdAt: after.get("createdAt") ?? FieldValue.serverTimestamp(),
  });
});

export const redeemClientInvite = onCall(async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "Sign in to link this account.");
  }

  const code = typeof request.data?.code === "string" ? request.data.code.trim().toUpperCase() : "";

  if (!code) {
    throw new HttpsError("invalid-argument", "Enter a valid invite code.");
  }

  const db = getFirestore();
  const clientUid = request.auth.uid;
  const existingLink = await db.collection("clientLinks").doc(clientUid).get();

  if (existingLink.exists) {
    throw new HttpsError("already-exists", "This account is already linked to a client.");
  }

  const inviteCodeSnapshot = await db.collection("inviteCodes").doc(sha256(code)).get();

  if (!inviteCodeSnapshot.exists) {
    throw new HttpsError("not-found", "This invite code is invalid or has expired.");
  }

  const ownerUid = String(inviteCodeSnapshot.get("ownerUid") ?? "");
  const clientId = String(inviteCodeSnapshot.get("clientId") ?? "");
  const inviteId = String(inviteCodeSnapshot.get("inviteId") ?? "");
  const expiresAt = inviteCodeSnapshot.get("expiresAt") as Timestamp | undefined;

  if (!ownerUid || !clientId || !inviteId || (expiresAt && expiresAt.toMillis() < Date.now())) {
    throw new HttpsError("not-found", "This invite code is invalid or has expired.");
  }

  if (ownerUid === clientUid) {
    throw new HttpsError("permission-denied", "A Lattice owner cannot link their own account as a client.");
  }

  const clientRef = db.collection("users").doc(ownerUid).collection("clients").doc(clientId);
  const conversationRef = db.collection("users").doc(ownerUid).collection("conversations").doc(clientId);
  const inviteRef = db.collection("users").doc(ownerUid).collection("clientInvites").doc(inviteId);
  const linkRef = db.collection("clientLinks").doc(clientUid);

  await db.runTransaction(async (transaction) => {
    const [clientSnapshot, conversationSnapshot, inviteSnapshot] = await Promise.all([
      transaction.get(clientRef),
      transaction.get(conversationRef),
      transaction.get(inviteRef),
    ]);

    if (!clientSnapshot.exists) {
      throw new HttpsError("not-found", "This client could not be found.");
    }

    if (clientSnapshot.get("clientUid")) {
      throw new HttpsError("already-exists", "This client is already linked to an account.");
    }

    if (!inviteSnapshot.exists || inviteSnapshot.get("usedAt")) {
      throw new HttpsError("not-found", "This invite code is invalid or has expired.");
    }

    transaction.set(
      clientRef,
      {
        clientUid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    if (conversationSnapshot.exists) {
      transaction.update(conversationRef, {
        clientUid,
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else {
      const firstName = String(clientSnapshot.get("firstName") ?? "");
      const lastName = String(clientSnapshot.get("lastName") ?? "");
      transaction.set(conversationRef, {
        clientId,
        clientName: `${firstName} ${lastName}`.trim(),
        clientUid,
        lastMessage: "",
        lastMessageAt: null,
        unreadCountForOwner: 0,
        unreadCountForClient: 0,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    transaction.set(linkRef, {
      ownerUid,
      clientId,
      conversationId: clientId,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    transaction.update(inviteRef, {
      usedAt: FieldValue.serverTimestamp(),
      usedByUid: clientUid,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  return { ownerUid, clientId, conversationId: clientId };
});

export const linkClientByEmail = onCall(async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "Sign in to link this account.");
  }

  const ownerUid = typeof request.data?.ownerUid === "string" ? request.data.ownerUid.trim() : "";
  const clientId = typeof request.data?.clientId === "string" ? request.data.clientId.trim() : "";
  const authEmail = typeof request.auth.token.email === "string" ? request.auth.token.email.trim().toLowerCase() : "";

  if (!ownerUid || !clientId) {
    throw new HttpsError("invalid-argument", "A coach and client record are required.");
  }

  if (!authEmail) {
    throw new HttpsError("failed-precondition", "This account does not have an email address.");
  }

  const db = getFirestore();
  const clientUid = request.auth.uid;

  if (ownerUid === clientUid) {
    throw new HttpsError("permission-denied", "A Lattice owner cannot link their own account as a client.");
  }

  const existingLink = await db.collection("clientLinks").doc(clientUid).get();

  if (existingLink.exists) {
    const linkedOwnerUid = String(existingLink.get("ownerUid") ?? "");
    const linkedClientId = String(existingLink.get("clientId") ?? "");

    if (linkedOwnerUid === ownerUid && linkedClientId === clientId) {
      return { ownerUid, clientId, conversationId: String(existingLink.get("conversationId") ?? clientId) };
    }

    throw new HttpsError("already-exists", "This account is already linked to a client.");
  }

  const coachClientRef = db.collection("coaches").doc(ownerUid).collection("clients").doc(clientId);
  const clientRef = db.collection("users").doc(ownerUid).collection("clients").doc(clientId);
  const conversationRef = db.collection("users").doc(ownerUid).collection("conversations").doc(clientId);
  const linkRef = db.collection("clientLinks").doc(clientUid);

  await db.runTransaction(async (transaction) => {
    const [coachClientSnapshot, clientSnapshot, conversationSnapshot, linkSnapshot] = await Promise.all([
      transaction.get(coachClientRef),
      transaction.get(clientRef),
      transaction.get(conversationRef),
      transaction.get(linkRef),
    ]);

    if (linkSnapshot.exists) {
      throw new HttpsError("already-exists", "This account is already linked to a client.");
    }

    if (!coachClientSnapshot.exists || !clientSnapshot.exists) {
      throw new HttpsError("not-found", "This client could not be found.");
    }

    const coachEmail = String(coachClientSnapshot.get("email") ?? "").trim().toLowerCase();
    const clientEmail = String(clientSnapshot.get("email") ?? "").trim().toLowerCase();

    if (coachEmail !== authEmail && clientEmail !== authEmail) {
      throw new HttpsError("permission-denied", "This account email does not match the client record.");
    }

    if (coachClientSnapshot.get("status") === "archived" || clientSnapshot.get("status") === "archived") {
      throw new HttpsError("failed-precondition", "This client profile is no longer active.");
    }

    const existingClientUid = clientSnapshot.get("clientUid");

    if (typeof existingClientUid === "string" && existingClientUid && existingClientUid !== clientUid) {
      throw new HttpsError("already-exists", "This client is already linked to an account.");
    }

    transaction.set(
      clientRef,
      {
        clientUid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    if (conversationSnapshot.exists) {
      transaction.update(conversationRef, {
        clientUid,
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else {
      const firstName = String(clientSnapshot.get("firstName") ?? "");
      const lastName = String(clientSnapshot.get("lastName") ?? "");
      transaction.set(conversationRef, {
        clientId,
        clientName: `${firstName} ${lastName}`.trim(),
        clientUid,
        lastMessage: "",
        lastMessageAt: null,
        unreadCountForOwner: 0,
        unreadCountForClient: 0,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    transaction.set(linkRef, {
      ownerUid,
      clientId,
      conversationId: clientId,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  return { ownerUid, clientId, conversationId: clientId };
});

export const onOwnerMessageCreated = onDocumentCreated(
  "users/{ownerUid}/conversations/{conversationId}/messages/{messageId}",
  async (event) => {
    const message = event.data;

    if (!message) {
      return;
    }

    if (message.get("senderType") !== "owner" || message.get("status") !== "sent") {
      logger.info("Push skipped: not a sent coach message", {
        messageId: event.params.messageId,
        senderType: message.get("senderType"),
        status: message.get("status"),
      });
      return;
    }

    await sendOwnerMessageNotification(event.params.ownerUid, event.params.conversationId, event.params.messageId);
  },
);

export const onAssignmentCreated = onDocumentCreated(
  "users/{ownerUid}/assignments/{assignmentId}",
  async (event) => {
    const assignment = event.data;

    if (!assignment || assignment.get("status") !== "active") {
      return;
    }

    const clientId = assignment.get("clientId");
    if (typeof clientId !== "string" || !clientId) {
      logger.warn("Push skipped: assignment has no client", {
        ownerUid: event.params.ownerUid,
        assignmentId: event.params.assignmentId,
      });
      return;
    }

    await sendAssignmentNotification(event.params.ownerUid, event.params.assignmentId, clientId);
  },
);

export const dispatchScheduledMessages = onSchedule("every 5 minutes", async () => {
  const db = getFirestore();
  const now = Timestamp.now();
  const snapshot = await db.collectionGroup("messages").where("status", "==", "scheduled").where("scheduledAt", "<=", now).get();

  for (const messageDoc of snapshot.docs) {
    const conversationRef = messageDoc.ref.parent.parent;

    if (!conversationRef) {
      continue;
    }

    await db.runTransaction(async (transaction) => {
      const fresh = await transaction.get(messageDoc.ref);

      if (!fresh.exists || fresh.get("status") !== "scheduled") {
        return;
      }

      transaction.update(messageDoc.ref, {
        status: "sent",
        sentAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      transaction.update(conversationRef, {
        lastMessage: String(fresh.get("subject") || fresh.get("body") || "").slice(0, 140),
        lastMessageAt: FieldValue.serverTimestamp(),
        unreadCountForClient: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp(),
      });
    });

    const ownerUid = conversationRef.parent.parent?.id;
    const conversationId = conversationRef.id;

    if (ownerUid) {
      await sendOwnerMessageNotification(ownerUid, conversationId, messageDoc.id);
    }
  }
});
