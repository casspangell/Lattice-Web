import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { logActivity } from "@/lib/firestore";
import { getClientFullName } from "@/lib/utils";
import type { Client, ClientInput, ClientStatus } from "@/types";

function clientsCollection(uid: string) {
  return collection(getDb(), "users", uid, "clients");
}

function clientDoc(uid: string, clientId: string) {
  return doc(getDb(), "users", uid, "clients", clientId);
}

function toDate(value: unknown): Date | null {
  if (value && typeof value === "object" && "toDate" in value) {
    return (value as Timestamp).toDate();
  }

  return null;
}

function isClientStatus(value: unknown): value is ClientStatus {
  return value === "active" || value === "inactive" || value === "archived";
}

function mapClient(id: string, data: Record<string, unknown>): Client {
  return {
    id,
    firstName: typeof data.firstName === "string" ? data.firstName : "",
    lastName: typeof data.lastName === "string" ? data.lastName : "",
    email: typeof data.email === "string" ? data.email : "",
    phone: typeof data.phone === "string" ? data.phone : "",
    notes: typeof data.notes === "string" ? data.notes : "",
    status: isClientStatus(data.status) ? data.status : "active",
    clientUid: typeof data.clientUid === "string" && data.clientUid ? data.clientUid : null,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function normalizeInput(input: ClientInput): ClientInput {
  return {
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    notes: input.notes.trim(),
    status: input.status,
  };
}

export async function listClients(uid: string): Promise<Client[]> {
  const snapshot = await getDocs(clientsCollection(uid));
  return snapshot.docs.map((clientDocSnapshot) =>
    mapClient(clientDocSnapshot.id, clientDocSnapshot.data()),
  );
}

export function subscribeToClients(
  uid: string,
  onChange: (clients: Client[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    clientsCollection(uid),
    (snapshot) => {
      onChange(snapshot.docs.map((clientDocSnapshot) => mapClient(clientDocSnapshot.id, clientDocSnapshot.data())));
    },
    onError,
  );
}

export async function getClient(uid: string, clientId: string): Promise<Client | null> {
  const snapshot = await getDoc(clientDoc(uid, clientId));

  if (!snapshot.exists()) {
    return null;
  }

  return mapClient(snapshot.id, snapshot.data());
}

export async function createClient(uid: string, input: ClientInput): Promise<Client> {
  const normalized = normalizeInput(input);
  const clientRef = doc(clientsCollection(uid));

  await setDoc(clientRef, {
    ...normalized,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await logActivity(uid, {
    type: "client_created",
    message: `${getClientFullName(normalized.firstName, normalized.lastName)} was added`,
    clientId: clientRef.id,
  });

  const created = await getClient(uid, clientRef.id);

  if (!created) {
    throw new Error("The client was created, but could not be reloaded.");
  }

  return created;
}

export async function updateClient(uid: string, clientId: string, input: ClientInput): Promise<void> {
  const normalized = normalizeInput(input);

  await updateDoc(clientDoc(uid, clientId), {
    ...normalized,
    updatedAt: serverTimestamp(),
  });

  await logActivity(uid, {
    type: "client_updated",
    message: `${getClientFullName(normalized.firstName, normalized.lastName)} was updated`,
    clientId,
  });
}

export async function updateClientNotes(uid: string, clientId: string, notes: string): Promise<void> {
  const existing = await getClient(uid, clientId);

  if (!existing) {
    throw new Error("This client could not be found.");
  }

  await updateDoc(clientDoc(uid, clientId), {
    notes: notes.trim(),
    updatedAt: serverTimestamp(),
  });

  await logActivity(uid, {
    type: "client_updated",
    message: `${getClientFullName(existing.firstName, existing.lastName)} notes were updated`,
    clientId,
  });
}

export async function archiveClient(uid: string, clientId: string): Promise<void> {
  const existing = await getClient(uid, clientId);

  if (!existing) {
    throw new Error("This client could not be found.");
  }

  await updateDoc(clientDoc(uid, clientId), {
    status: "archived",
    updatedAt: serverTimestamp(),
  });

  await logActivity(uid, {
    type: "client_archived",
    message: `${getClientFullName(existing.firstName, existing.lastName)} was archived`,
    clientId,
  });
}

export async function restoreClient(uid: string, clientId: string): Promise<void> {
  const existing = await getClient(uid, clientId);

  if (!existing) {
    throw new Error("This client could not be found.");
  }

  await updateDoc(clientDoc(uid, clientId), {
    status: "active",
    updatedAt: serverTimestamp(),
  });

  await logActivity(uid, {
    type: "client_updated",
    message: `${getClientFullName(existing.firstName, existing.lastName)} was restored`,
    clientId,
  });
}

export async function deleteClient(uid: string, clientId: string): Promise<void> {
  const existing = await getClient(uid, clientId);

  if (!existing) {
    throw new Error("This client could not be found.");
  }

  await deleteDoc(clientDoc(uid, clientId));

  await logActivity(uid, {
    type: "client_deleted",
    message: `${getClientFullName(existing.firstName, existing.lastName)} was deleted`,
    clientId,
  });
}
