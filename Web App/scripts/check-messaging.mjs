import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signOut,
} from "firebase/auth";
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

const app = initializeApp({
  apiKey: "demo-api-key",
  authDomain: "demo-lattice.firebaseapp.com",
  projectId: "demo-lattice",
  appId: "demo-app-id",
});

const auth = getAuth(app);
const db = getFirestore(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
connectFirestoreEmulator(db, "127.0.0.1", 8080);

const stamp = Date.now();
const password = "LatticePass123";

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function createAccount(email) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  return credential.user;
}

async function adminWrite(path, fields) {
  const response = await fetch(
    `http://127.0.0.1:8080/v1/projects/demo-lattice/databases/(default)/documents/${path}`,
    {
      method: "PATCH",
      headers: {
        Authorization: "Bearer owner",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ fields }),
    },
  );

  if (!response.ok) {
    throw new Error(`Admin write failed for ${path}: ${await response.text()}`);
  }
}

async function expectDenied(action, message) {
  try {
    await action();
    throw new Error(message);
  } catch (error) {
    if (error instanceof Error && error.message === message) {
      throw error;
    }
  }
}

async function main() {
  const owner = await createAccount(`owner-${stamp}@lattice.test`);
  await setDoc(doc(db, "users", owner.uid), {
    firstName: "Owner",
    lastName: "Test",
    email: owner.email,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const averyClientRef = doc(collection(db, "users", owner.uid, "clients"));
  const blairClientRef = doc(collection(db, "users", owner.uid, "clients"));

  await setDoc(averyClientRef, {
    firstName: "Avery",
    lastName: "Chen",
    email: "avery@lattice.test",
    phone: "",
    notes: "",
    status: "active",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await setDoc(blairClientRef, {
    firstName: "Blair",
    lastName: "Nguyen",
    email: "blair@lattice.test",
    phone: "",
    notes: "",
    status: "active",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const productRef = doc(collection(db, "users", owner.uid, "products"));
  await setDoc(productRef, {
    name: "Calm Capsules",
    description: "",
    category: "",
    status: "active",
    selectedFields: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await setDoc(doc(db, "users", owner.uid, "conversations", averyClientRef.id), {
    clientId: averyClientRef.id,
    clientName: "Avery Chen",
    clientUid: null,
    lastMessage: "Welcome to Lattice",
    lastMessageAt: serverTimestamp(),
    unreadCountForOwner: 0,
    unreadCountForClient: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const messageRef = doc(collection(db, "users", owner.uid, "conversations", averyClientRef.id, "messages"));
  await setDoc(messageRef, {
    senderId: owner.uid,
    senderType: "owner",
    subject: "Welcome",
    body: "Welcome to Lattice",
    status: "sent",
    createdAt: serverTimestamp(),
    sentAt: serverTimestamp(),
    readAt: null,
    scheduledAt: null,
    updatedAt: serverTimestamp(),
  });

  const storedMessage = await getDoc(messageRef);
  assert(storedMessage.exists() && storedMessage.data().body === "Welcome to Lattice", "Owner message was not stored.");

  await signOut(auth);
  const avery = await createAccount(`avery-${stamp}@lattice.test`);
  await signOut(auth);
  const blair = await createAccount(`blair-${stamp}@lattice.test`);
  await signOut(auth);
  const stranger = await createAccount(`stranger-${stamp}@lattice.test`);

  await adminWrite(`users/${owner.uid}/clients/${averyClientRef.id}`, {
    firstName: { stringValue: "Avery" },
    lastName: { stringValue: "Chen" },
    email: { stringValue: "avery@lattice.test" },
    phone: { stringValue: "" },
    notes: { stringValue: "" },
    status: { stringValue: "active" },
    clientUid: { stringValue: avery.uid },
    createdAt: { timestampValue: new Date().toISOString() },
    updatedAt: { timestampValue: new Date().toISOString() },
  });
  await adminWrite(`users/${owner.uid}/conversations/${averyClientRef.id}`, {
    clientId: { stringValue: averyClientRef.id },
    clientName: { stringValue: "Avery Chen" },
    clientUid: { stringValue: avery.uid },
    lastMessage: { stringValue: "Welcome to Lattice" },
    lastMessageAt: { timestampValue: new Date().toISOString() },
    unreadCountForOwner: { integerValue: "0" },
    unreadCountForClient: { integerValue: "1" },
    createdAt: { timestampValue: new Date().toISOString() },
    updatedAt: { timestampValue: new Date().toISOString() },
  });
  await adminWrite(`clientLinks/${avery.uid}`, {
    ownerUid: { stringValue: owner.uid },
    clientId: { stringValue: averyClientRef.id },
    conversationId: { stringValue: averyClientRef.id },
    createdAt: { timestampValue: new Date().toISOString() },
    updatedAt: { timestampValue: new Date().toISOString() },
  });
  await adminWrite(`clientLinks/${avery.uid}/devices/iphone-avery`, {
    token: { stringValue: "avery-device-token" },
    platform: { stringValue: "ios" },
    invalid: { booleanValue: false },
    updatedAt: { timestampValue: new Date().toISOString() },
  });
  await adminWrite(`clientLinks/${blair.uid}/devices/iphone-blair`, {
    token: { stringValue: "blair-device-token" },
    platform: { stringValue: "ios" },
    invalid: { booleanValue: false },
    updatedAt: { timestampValue: new Date().toISOString() },
  });

  await signOut(auth);
  await createAccount(`unused-${stamp}@lattice.test`);
  await signOut(auth);

  const { signInWithEmailAndPassword } = await import("firebase/auth");
  await signInWithEmailAndPassword(auth, avery.email, password);

  const linkedConversation = await getDoc(doc(db, "users", owner.uid, "conversations", averyClientRef.id));
  assert(linkedConversation.exists(), "Linked client could not read the conversation.");

  const linkedMessages = await getDocs(
    query(
      collection(db, "users", owner.uid, "conversations", averyClientRef.id, "messages"),
      where("status", "in", ["sent", "delivered", "read", "failed"]),
      orderBy("createdAt", "asc"),
    ),
  );
  assert(linkedMessages.size === 1, "Linked client could not read message history.");

  await updateDoc(doc(db, "users", owner.uid, "conversations", averyClientRef.id, "messages", messageRef.id), {
    status: "read",
    readAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "users", owner.uid, "conversations", averyClientRef.id), {
    unreadCountForClient: 0,
    updatedAt: serverTimestamp(),
  });

  const devices = await getDocs(collection(db, "clientLinks", avery.uid, "devices"));
  const tokens = devices.docs.map((deviceDoc) => deviceDoc.data().token);
  assert(tokens.includes("avery-device-token"), "Avery's device token was not found.");
  assert(!tokens.includes("blair-device-token"), "Device lookup returned another client's token.");

  await signOut(auth);
  await signInWithEmailAndPassword(auth, blair.email, password);
  await expectDenied(
    () => getDoc(doc(db, "users", owner.uid, "conversations", averyClientRef.id)),
    "Unrelated client was able to read Avery's conversation.",
  );
  await expectDenied(
    () => getDocs(collection(db, "users", owner.uid, "conversations", averyClientRef.id, "messages")),
    "Unrelated client was able to read Avery's messages.",
  );

  await signOut(auth);
  await signInWithEmailAndPassword(auth, stranger.email, password);
  await expectDenied(
    () => getDoc(doc(db, "users", owner.uid, "conversations", averyClientRef.id)),
    "Unrelated account was able to read the conversation.",
  );

  await signOut(auth);
  await signInWithEmailAndPassword(auth, owner.email, password);
  const ownerMessage = await getDoc(messageRef);
  assert(ownerMessage.data()?.status === "read", "Read receipt was not visible to the Lattice owner.");
  assert(ownerMessage.data()?.readAt, "Read timestamp was not stored.");

  const ownerClients = await getDocs(collection(db, "users", owner.uid, "clients"));
  const ownerProducts = await getDocs(collection(db, "users", owner.uid, "products"));
  assert(ownerClients.size === 2, "Existing client reads failed after messaging changes.");
  assert(ownerProducts.size === 1, "Existing product reads failed after messaging changes.");

  console.log("Messaging checks passed.");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
