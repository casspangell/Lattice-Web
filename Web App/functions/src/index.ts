import { createHash } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { onDocumentCreated, onDocumentWritten } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { getRegisteredDeviceTokens, markDeviceTokenInvalid } from "./devices";

initializeApp();

const GENERIC_NOTIFICATION_BODY = "You have a new message.";

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

async function sendOwnerMessageNotification(ownerUid: string, conversationId: string, messageId: string) {
  const db = getFirestore();
  const conversationRef = db.collection("users").doc(ownerUid).collection("conversations").doc(conversationId);
  const conversationSnapshot = await conversationRef.get();

  if (!conversationSnapshot.exists) {
    return;
  }

  const clientUid = conversationSnapshot.get("clientUid");

  if (typeof clientUid !== "string" || !clientUid) {
    return;
  }

  const devices = await getRegisteredDeviceTokens(clientUid);

  if (devices.length === 0) {
    return;
  }

  const response = await getMessaging().sendEachForMulticast({
    tokens: devices.map((device) => device.token),
    notification: {
      title: "Lattice",
      body: GENERIC_NOTIFICATION_BODY,
    },
    data: {
      ownerUid,
      conversationId,
      messageId,
      clientId: String(conversationSnapshot.get("clientId") ?? conversationId),
    },
    apns: {
      payload: {
        aps: {
          sound: "default",
        },
      },
    },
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

export const onOwnerMessageCreated = onDocumentCreated(
  "users/{ownerUid}/conversations/{conversationId}/messages/{messageId}",
  async (event) => {
    const message = event.data;

    if (!message) {
      return;
    }

    if (message.get("senderType") !== "owner" || message.get("status") !== "sent") {
      return;
    }

    await sendOwnerMessageNotification(event.params.ownerUid, event.params.conversationId, event.params.messageId);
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
