import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { getClient } from "@/lib/clients";
import { getDb } from "@/lib/firebase";
import { getClientFullName } from "@/lib/utils";
import type {
  ClientInvite,
  Conversation,
  ConversationMessage,
  MessageSenderType,
  MessageStatus,
} from "@/types";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const CLIENT_VISIBLE_STATUSES: MessageStatus[] = ["sent", "delivered", "read", "failed"];

function conversationsCollection(uid: string) {
  return collection(getDb(), "users", uid, "conversations");
}

function conversationDoc(uid: string, conversationId: string) {
  return doc(getDb(), "users", uid, "conversations", conversationId);
}

function messagesCollection(uid: string, conversationId: string) {
  return collection(getDb(), "users", uid, "conversations", conversationId, "messages");
}

function invitesCollection(uid: string) {
  return collection(getDb(), "users", uid, "clientInvites");
}

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) {
    return value.toDate();
  }

  if (value && typeof value === "object" && "toDate" in value) {
    return (value as Timestamp).toDate();
  }

  return null;
}

function isSenderType(value: unknown): value is MessageSenderType {
  return value === "owner" || value === "client";
}

function isMessageStatus(value: unknown): value is MessageStatus {
  return (
    value === "draft" ||
    value === "scheduled" ||
    value === "sent" ||
    value === "delivered" ||
    value === "read" ||
    value === "failed"
  );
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
    senderType: isSenderType(data.senderType) ? data.senderType : "owner",
    subject: typeof data.subject === "string" ? data.subject : "",
    body: typeof data.body === "string" ? data.body : "",
    status: isMessageStatus(data.status) ? data.status : "draft",
    archived: data.archived === true,
    replyToMessageId: typeof data.replyToMessageId === "string" && data.replyToMessageId ? data.replyToMessageId : null,
    createdAt: toDate(data.createdAt),
    sentAt: toDate(data.sentAt),
    readAt: toDate(data.readAt),
    scheduledAt: toDate(data.scheduledAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapInvite(id: string, data: Record<string, unknown>): ClientInvite {
  return {
    id,
    clientId: typeof data.clientId === "string" ? data.clientId : "",
    expiresAt: toDate(data.expiresAt),
    usedAt: toDate(data.usedAt),
    createdAt: toDate(data.createdAt),
  };
}

function previewText(subject: string, body: string): string {
  const preview = subject.trim() || body.trim();
  return preview.slice(0, 140);
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function createInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export async function getConversation(uid: string, conversationId: string): Promise<Conversation | null> {
  const snapshot = await getDoc(conversationDoc(uid, conversationId));
  return snapshot.exists() ? mapConversation(snapshot.id, snapshot.data()) : null;
}

export async function listConversations(uid: string): Promise<Conversation[]> {
  const snapshot = await getDocs(query(conversationsCollection(uid), orderBy("updatedAt", "desc")));
  return snapshot.docs.map((conversationSnapshot) =>
    mapConversation(conversationSnapshot.id, conversationSnapshot.data()),
  );
}

export function subscribeToConversations(
  uid: string,
  onChange: (conversations: Conversation[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    query(conversationsCollection(uid), orderBy("updatedAt", "desc")),
    (snapshot) => {
      onChange(snapshot.docs.map((conversationSnapshot) => mapConversation(conversationSnapshot.id, conversationSnapshot.data())));
    },
    onError,
  );
}

export async function getOrCreateConversation(uid: string, clientId: string): Promise<Conversation> {
  const existing = await getConversation(uid, clientId);

  if (existing) {
    return existing;
  }

  const client = await getClient(uid, clientId);

  if (!client) {
    throw new Error("This client could not be found.");
  }

  await setDoc(conversationDoc(uid, clientId), {
    clientId,
    clientName: getClientFullName(client.firstName, client.lastName),
    clientUid: client.clientUid,
    lastMessage: "",
    lastMessageAt: null,
    unreadCountForOwner: 0,
    unreadCountForClient: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const created = await getConversation(uid, clientId);

  if (!created) {
    throw new Error("The conversation was created, but could not be reloaded.");
  }

  return created;
}

export async function listMessages(uid: string, conversationId: string): Promise<ConversationMessage[]> {
  const snapshot = await getDocs(query(messagesCollection(uid, conversationId), orderBy("createdAt", "asc")));
  return snapshot.docs.map((messageSnapshot) => mapMessage(messageSnapshot.id, messageSnapshot.data()));
}

export function subscribeToMessages(
  uid: string,
  conversationId: string,
  onChange: (messages: ConversationMessage[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    query(messagesCollection(uid, conversationId), orderBy("createdAt", "asc")),
    (snapshot) => {
      onChange(snapshot.docs.map((messageSnapshot) => mapMessage(messageSnapshot.id, messageSnapshot.data())));
    },
    onError,
  );
}

export async function sendOwnerMessage(
  uid: string,
  clientId: string,
  input: {
    subject?: string;
    body: string;
    status?: Extract<MessageStatus, "draft" | "scheduled" | "sent">;
    scheduledAt?: Date | null;
    replyToMessageId?: string | null;
  },
): Promise<ConversationMessage> {
  const body = input.body.trim();
  const subject = input.subject?.trim() ?? "";
  const status = input.status ?? "sent";

  if (!body) {
    throw new Error("Enter a message before sending.");
  }

  if (status === "scheduled" && !input.scheduledAt) {
    throw new Error("Choose a send time for a scheduled message.");
  }

  const conversation = await getOrCreateConversation(uid, clientId);
  const messageRef = doc(messagesCollection(uid, conversation.id));
  const now = serverTimestamp();

  await runTransaction(getDb(), async (transaction) => {
    const conversationSnapshot = await transaction.get(conversationDoc(uid, conversation.id));

    if (!conversationSnapshot.exists()) {
      throw new Error("This conversation could not be found.");
    }

    transaction.set(messageRef, {
      senderId: uid,
      senderType: "owner",
      subject,
      body,
      status,
      archived: false,
      replyToMessageId: input.replyToMessageId ?? null,
      createdAt: now,
      sentAt: status === "sent" ? now : null,
      readAt: null,
      scheduledAt: input.scheduledAt ? Timestamp.fromDate(input.scheduledAt) : null,
      updatedAt: now,
    });

    if (status === "sent") {
      const unreadCountForClient =
        typeof conversationSnapshot.data().unreadCountForClient === "number"
          ? conversationSnapshot.data().unreadCountForClient + 1
          : 1;

      transaction.update(conversationDoc(uid, conversation.id), {
        lastMessage: previewText(subject, body),
        lastMessageAt: now,
        unreadCountForClient,
        updatedAt: now,
      });
    }
  });

  const created = await getDoc(messageRef);

  if (!created.exists()) {
    throw new Error("The message was saved, but could not be reloaded.");
  }

  return mapMessage(created.id, created.data());
}

function isUnreadOwnerMessage(message: ConversationMessage): boolean {
  return (
    message.senderType === "client" &&
    message.status !== "read" &&
    CLIENT_VISIBLE_STATUSES.includes(message.status)
  );
}

function isUnreadClientMessage(message: ConversationMessage): boolean {
  return (
    message.senderType === "owner" &&
    message.status !== "read" &&
    CLIENT_VISIBLE_STATUSES.includes(message.status)
  );
}

function conversationPreview(messages: ConversationMessage[]): {
  lastMessage: string;
  lastMessageAt: Date | null;
} {
  const latest = [...messages]
    .reverse()
    .find((message) => !message.archived && CLIENT_VISIBLE_STATUSES.includes(message.status));

  if (!latest) {
    return { lastMessage: "", lastMessageAt: null };
  }

  return {
    lastMessage: previewText(latest.subject, latest.body),
    lastMessageAt: latest.sentAt ?? latest.createdAt,
  };
}

export async function setMessageArchived(
  uid: string,
  conversationId: string,
  messageId: string,
  archived: boolean,
): Promise<void> {
  const messages = await listMessages(uid, conversationId);
  const target = messages.find((message) => message.id === messageId);

  if (!target) {
    throw new Error("This message could not be found.");
  }

  if (target.archived === archived) {
    return;
  }

  const nextMessages = messages.map((message) =>
    message.id === messageId ? { ...message, archived } : message,
  );
  const preview = conversationPreview(nextMessages);

  await runTransaction(getDb(), async (transaction) => {
    const conversationSnapshot = await transaction.get(conversationDoc(uid, conversationId));
    const messageSnapshot = await transaction.get(doc(messagesCollection(uid, conversationId), messageId));

    if (!conversationSnapshot.exists()) {
      throw new Error("This conversation could not be found.");
    }

    if (!messageSnapshot.exists()) {
      throw new Error("This message could not be found.");
    }

    transaction.update(doc(messagesCollection(uid, conversationId), messageId), {
      archived,
      updatedAt: serverTimestamp(),
    });

    const currentUnread =
      typeof conversationSnapshot.data().unreadCountForOwner === "number"
        ? conversationSnapshot.data().unreadCountForOwner
        : 0;
    const unreadDelta = isUnreadOwnerMessage(target) ? (archived ? -1 : 1) : 0;

    transaction.update(conversationDoc(uid, conversationId), {
      lastMessage: preview.lastMessage,
      lastMessageAt: preview.lastMessageAt ? Timestamp.fromDate(preview.lastMessageAt) : null,
      unreadCountForOwner: Math.max(currentUnread + unreadDelta, 0),
      updatedAt: serverTimestamp(),
    });
  });
}

export async function deleteMessage(uid: string, conversationId: string, messageId: string): Promise<void> {
  const messages = await listMessages(uid, conversationId);
  const target = messages.find((message) => message.id === messageId);

  if (!target) {
    throw new Error("This message could not be found.");
  }

  const nextMessages = messages.filter((message) => message.id !== messageId);
  const preview = conversationPreview(nextMessages);

  await runTransaction(getDb(), async (transaction) => {
    const conversationSnapshot = await transaction.get(conversationDoc(uid, conversationId));
    const messageSnapshot = await transaction.get(doc(messagesCollection(uid, conversationId), messageId));

    if (!conversationSnapshot.exists()) {
      throw new Error("This conversation could not be found.");
    }

    if (!messageSnapshot.exists()) {
      throw new Error("This message could not be found.");
    }

    transaction.delete(doc(messagesCollection(uid, conversationId), messageId));

    const currentOwnerUnread =
      typeof conversationSnapshot.data().unreadCountForOwner === "number"
        ? conversationSnapshot.data().unreadCountForOwner
        : 0;
    const currentClientUnread =
      typeof conversationSnapshot.data().unreadCountForClient === "number"
        ? conversationSnapshot.data().unreadCountForClient
        : 0;
    const ownerUnreadDelta = isUnreadOwnerMessage(target) && !target.archived ? -1 : 0;
    const clientUnreadDelta = isUnreadClientMessage(target) ? -1 : 0;

    transaction.update(conversationDoc(uid, conversationId), {
      lastMessage: preview.lastMessage,
      lastMessageAt: preview.lastMessageAt ? Timestamp.fromDate(preview.lastMessageAt) : null,
      unreadCountForOwner: Math.max(currentOwnerUnread + ownerUnreadDelta, 0),
      unreadCountForClient: Math.max(currentClientUnread + clientUnreadDelta, 0),
      updatedAt: serverTimestamp(),
    });
  });
}

export async function markConversationReadByOwner(uid: string, conversationId: string): Promise<void> {
  const messages = await listMessages(uid, conversationId);
  const unread = messages.filter(
    (message) => message.senderType === "client" && message.status !== "read" && CLIENT_VISIBLE_STATUSES.includes(message.status),
  );

  await runTransaction(getDb(), async (transaction) => {
    for (const message of unread) {
      transaction.update(doc(messagesCollection(uid, conversationId), message.id), {
        status: "read",
        readAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    transaction.update(conversationDoc(uid, conversationId), {
      unreadCountForOwner: 0,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function createClientInvite(
  uid: string,
  clientId: string,
): Promise<{ invite: ClientInvite; code: string }> {
  const client = await getClient(uid, clientId);

  if (!client) {
    throw new Error("This client could not be found.");
  }

  if (client.clientUid) {
    throw new Error("This client already has a linked account.");
  }

  const code = createInviteCode();
  const codeHash = await sha256(code);
  const inviteRef = doc(invitesCollection(uid));
  const expiresAt = Timestamp.fromDate(new Date(Date.now() + INVITE_TTL_MS));

  await setDoc(inviteRef, {
    clientId,
    codeHash,
    expiresAt,
    usedAt: null,
    usedByUid: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const created = await getDoc(inviteRef);

  if (!created.exists()) {
    throw new Error("The invite was created, but could not be reloaded.");
  }

  return {
    invite: mapInvite(created.id, created.data()),
    code,
  };
}

export async function listClientInvites(uid: string, clientId: string): Promise<ClientInvite[]> {
  const snapshot = await getDocs(invitesCollection(uid));
  return snapshot.docs
    .map((inviteSnapshot) => mapInvite(inviteSnapshot.id, inviteSnapshot.data()))
    .filter((invite) => invite.clientId === clientId);
}
