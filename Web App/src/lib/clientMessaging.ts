import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type { ClientLink, Conversation, ConversationMessage, MessageStatus } from "@/types";

const CLIENT_VISIBLE_STATUSES: MessageStatus[] = ["sent", "delivered", "read", "failed"];

function toDate(value: unknown): Date | null {
  if (value && typeof value === "object" && "toDate" in value) {
    return (value as { toDate: () => Date }).toDate();
  }

  return null;
}

function mapLink(clientUid: string, data: Record<string, unknown>): ClientLink {
  return {
    clientUid,
    ownerUid: typeof data.ownerUid === "string" ? data.ownerUid : "",
    clientId: typeof data.clientId === "string" ? data.clientId : "",
    conversationId: typeof data.conversationId === "string" ? data.conversationId : "",
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapConversation(id: string, data: Record<string, unknown>): Conversation {
  return {
    id,
    clientId: typeof data.clientId === "string" ? data.clientId : id,
    clientName: typeof data.clientName === "string" ? data.clientName : "",
    clientUid: typeof data.clientUid === "string" && data.clientUid ? data.clientUid : null,
    lastMessage: typeof data.lastMessage === "string" ? data.lastMessage : "",
    lastMessageAt: toDate(data.lastMessageAt),
    unreadCountForOwner: typeof data.unreadCountForOwner === "number" ? data.unreadCountForOwner : 0,
    unreadCountForClient: typeof data.unreadCountForClient === "number" ? data.unreadCountForClient : 0,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapMessage(id: string, data: Record<string, unknown>): ConversationMessage {
  return {
    id,
    senderId: typeof data.senderId === "string" ? data.senderId : "",
    senderType: data.senderType === "client" ? "client" : "owner",
    subject: typeof data.subject === "string" ? data.subject : "",
    body: typeof data.body === "string" ? data.body : "",
    status:
      data.status === "draft" ||
      data.status === "scheduled" ||
      data.status === "sent" ||
      data.status === "delivered" ||
      data.status === "read" ||
      data.status === "failed"
        ? data.status
        : "sent",
    createdAt: toDate(data.createdAt),
    sentAt: toDate(data.sentAt),
    readAt: toDate(data.readAt),
    scheduledAt: toDate(data.scheduledAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function getClientLink(clientUid: string): Promise<ClientLink | null> {
  const snapshot = await getDoc(doc(getDb(), "clientLinks", clientUid));
  return snapshot.exists() ? mapLink(snapshot.id, snapshot.data()) : null;
}

export async function listLinkedConversations(clientUid: string): Promise<Conversation[]> {
  const link = await getClientLink(clientUid);

  if (!link?.ownerUid) {
    return [];
  }

  const snapshot = await getDocs(
    query(
      collection(getDb(), "users", link.ownerUid, "conversations"),
      where("clientUid", "==", clientUid),
      orderBy("updatedAt", "desc"),
    ),
  );

  return snapshot.docs.map((conversationSnapshot) => mapConversation(conversationSnapshot.id, conversationSnapshot.data()));
}

export function subscribeToLinkedConversations(
  clientUid: string,
  onChange: (conversations: Conversation[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  let conversationUnsubscribe: Unsubscribe | null = null;

  const linkUnsubscribe = onSnapshot(
    doc(getDb(), "clientLinks", clientUid),
    (snapshot) => {
      conversationUnsubscribe?.();
      conversationUnsubscribe = null;

      if (!snapshot.exists()) {
        onChange([]);
        return;
      }

      const link = mapLink(snapshot.id, snapshot.data());
      conversationUnsubscribe = onSnapshot(
        query(
          collection(getDb(), "users", link.ownerUid, "conversations"),
          where("clientUid", "==", clientUid),
          orderBy("updatedAt", "desc"),
        ),
        (conversationSnapshot) => {
          onChange(
            conversationSnapshot.docs.map((conversationDoc) =>
              mapConversation(conversationDoc.id, conversationDoc.data()),
            ),
          );
        },
        onError,
      );
    },
    onError,
  );

  return () => {
    conversationUnsubscribe?.();
    linkUnsubscribe();
  };
}

export async function listLinkedMessages(
  clientUid: string,
  conversationId: string,
): Promise<ConversationMessage[]> {
  const link = await getClientLink(clientUid);

  if (!link?.ownerUid) {
    throw new Error("This client account is not linked.");
  }

  const snapshot = await getDocs(
    query(
      collection(getDb(), "users", link.ownerUid, "conversations", conversationId, "messages"),
      where("status", "in", CLIENT_VISIBLE_STATUSES),
      orderBy("createdAt", "asc"),
    ),
  );

  return snapshot.docs.map((messageSnapshot) => mapMessage(messageSnapshot.id, messageSnapshot.data()));
}

export async function markMessageReadByClient(
  clientUid: string,
  conversationId: string,
  messageId: string,
): Promise<void> {
  const link = await getClientLink(clientUid);

  if (!link?.ownerUid) {
    throw new Error("This client account is not linked.");
  }

  const conversationRef = doc(getDb(), "users", link.ownerUid, "conversations", conversationId);
  const messageRef = doc(getDb(), "users", link.ownerUid, "conversations", conversationId, "messages", messageId);
  const [conversationSnapshot, messageSnapshot] = await Promise.all([getDoc(conversationRef), getDoc(messageRef)]);

  if (!conversationSnapshot.exists() || conversationSnapshot.data().clientUid !== clientUid) {
    throw new Error("This conversation is not available.");
  }

  if (!messageSnapshot.exists()) {
    throw new Error("This message could not be found.");
  }

  if (messageSnapshot.data().status === "read") {
    return;
  }

  await updateDoc(messageRef, {
    status: "read",
    readAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const unreadCountForClient =
    typeof conversationSnapshot.data().unreadCountForClient === "number"
      ? Math.max(conversationSnapshot.data().unreadCountForClient - 1, 0)
      : 0;

  await updateDoc(conversationRef, {
    unreadCountForClient,
    updatedAt: serverTimestamp(),
  });
}

export async function registerClientDevice(
  clientUid: string,
  input: { deviceId: string; token: string; platform?: "ios" },
): Promise<void> {
  const link = await getClientLink(clientUid);

  if (!link) {
    throw new Error("This client account is not linked.");
  }

  await setDoc(doc(getDb(), "clientLinks", clientUid, "devices", input.deviceId), {
    token: input.token.trim(),
    platform: input.platform ?? "ios",
    invalid: false,
    updatedAt: serverTimestamp(),
  });
}
