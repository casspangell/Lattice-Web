import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type { ActivityItem, ActivityType, DashboardStats, UserProfile } from "@/types";

function userDoc(uid: string) {
  return doc(getDb(), "users", uid);
}

function coachDoc(uid: string) {
  return doc(getDb(), "coaches", uid);
}

function coachProfileFields(
  uid: string,
  profile: Pick<UserProfile, "firstName" | "lastName" | "email">,
) {
  return {
    uid,
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
  };
}

async function writeCoachRecord(
  uid: string,
  profile: Pick<UserProfile, "firstName" | "lastName" | "email">,
): Promise<void> {
  const ref = coachDoc(uid);
  const snapshot = await getDoc(ref);

  await setDoc(
    ref,
    {
      ...coachProfileFields(uid, profile),
      ...(snapshot.exists()
        ? { updatedAt: serverTimestamp() }
        : { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
    },
    { merge: true },
  );
}

async function ensureCoachRecord(
  uid: string,
  profile: Pick<UserProfile, "firstName" | "lastName" | "email">,
): Promise<void> {
  try {
    await writeCoachRecord(uid, profile);
  } catch {
    // Profile loading should continue if the coaches collection is not writable yet.
  }
}

function userCollection(uid: string, name: "clients" | "products" | "assignments" | "activity") {
  return collection(getDb(), "users", uid, name);
}

function toDate(value: unknown): Date | null {
  if (value && typeof value === "object" && "toDate" in value) {
    return (value as Timestamp).toDate();
  }

  return null;
}

export async function createUserProfile(
  uid: string,
  profile: Pick<UserProfile, "firstName" | "lastName" | "email">,
): Promise<void> {
  const ref = userDoc(uid);

  await runTransaction(getDb(), async (transaction) => {
    const snapshot = await transaction.get(ref);
    const timestamps = snapshot.exists()
      ? { updatedAt: serverTimestamp() }
      : { createdAt: serverTimestamp(), updatedAt: serverTimestamp() };

    transaction.set(
      ref,
      {
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        ...timestamps,
      },
      { merge: true },
    );
  });

  await writeCoachRecord(uid, profile);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function ensureUserProfile(
  uid: string,
  fallback: Pick<UserProfile, "firstName" | "lastName" | "email">,
): Promise<UserProfile> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const existing = await getUserProfile(uid);

    if (existing) {
      await ensureCoachRecord(uid, existing);
      return existing;
    }

    await wait(150);
  }

  const ref = userDoc(uid);
  await runTransaction(getDb(), async (transaction) => {
    const snapshot = await transaction.get(ref);

    if (!snapshot.exists()) {
      transaction.set(ref, {
        firstName: fallback.firstName,
        lastName: fallback.lastName,
        email: fallback.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  });

  const created = await getUserProfile(uid);
  const profile =
    created ?? {
      uid,
      firstName: fallback.firstName,
      lastName: fallback.lastName,
      email: fallback.email,
      createdAt: null,
      updatedAt: null,
    };

  await ensureCoachRecord(uid, profile);
  return profile;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snapshot = await getDoc(userDoc(uid));

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  return {
    uid,
    firstName: typeof data.firstName === "string" ? data.firstName : "",
    lastName: typeof data.lastName === "string" ? data.lastName : "",
    email: typeof data.email === "string" ? data.email : "",
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function logActivity(
  uid: string,
  activity: {
    type: ActivityType;
    message: string;
    clientId?: string;
    productId?: string;
    assignmentId?: string;
  },
): Promise<void> {
  const activityRef = doc(userCollection(uid, "activity"));

  await setDoc(activityRef, {
    type: activity.type,
    message: activity.message,
    clientId: activity.clientId ?? null,
    productId: activity.productId ?? null,
    assignmentId: activity.assignmentId ?? null,
    createdAt: serverTimestamp(),
  });
}

export async function getDashboardStats(uid: string): Promise<DashboardStats> {
  const clientsRef = userCollection(uid, "clients");
  const productsRef = userCollection(uid, "products");
  const assignmentsRef = userCollection(uid, "assignments");

  const [
    totalClients,
    archivedClients,
    activeClients,
    totalProducts,
    archivedProducts,
    totalAssignments,
    activeAssignments,
  ] = await Promise.all([
    getCountFromServer(clientsRef),
    getCountFromServer(query(clientsRef, where("status", "==", "archived"))),
    getCountFromServer(query(clientsRef, where("status", "==", "active"))),
    getCountFromServer(productsRef),
    getCountFromServer(query(productsRef, where("status", "==", "archived"))),
    getCountFromServer(assignmentsRef),
    getCountFromServer(query(assignmentsRef, where("status", "==", "active"))),
  ]);

  return {
    totalClients: Math.max(totalClients.data().count - archivedClients.data().count, 0),
    activeClients: activeClients.data().count,
    totalProducts: Math.max(totalProducts.data().count - archivedProducts.data().count, 0),
    totalAssignments: totalAssignments.data().count,
    activeAssignments: activeAssignments.data().count,
  };
}

export async function getRecentActivity(uid: string, maxItems = 8): Promise<ActivityItem[]> {
  const activityQuery = query(
    userCollection(uid, "activity"),
    orderBy("createdAt", "desc"),
    limit(maxItems),
  );
  const snapshot = await getDocs(activityQuery);

  return snapshot.docs.map((activityDoc) => {
    const data = activityDoc.data();

    return {
      id: activityDoc.id,
      type: (data.type as ActivityType) ?? "account_created",
      message: typeof data.message === "string" ? data.message : "Activity recorded",
      clientId: typeof data.clientId === "string" ? data.clientId : undefined,
      productId: typeof data.productId === "string" ? data.productId : undefined,
      assignmentId: typeof data.assignmentId === "string" ? data.assignmentId : undefined,
      createdAt: toDate(data.createdAt),
    };
  });
}

export async function getClientActivity(uid: string, clientId: string): Promise<ActivityItem[]> {
  const snapshot = await getDocs(
    query(userCollection(uid, "activity"), where("clientId", "==", clientId)),
  );

  return snapshot.docs
    .map((activityDoc) => {
      const data = activityDoc.data();

      return {
        id: activityDoc.id,
        type: (data.type as ActivityType) ?? "client_updated",
        message: typeof data.message === "string" ? data.message : "Activity recorded",
        clientId,
        createdAt: toDate(data.createdAt),
      };
    })
    .sort((left, right) => (right.createdAt?.getTime() ?? 0) - (left.createdAt?.getTime() ?? 0));
}
