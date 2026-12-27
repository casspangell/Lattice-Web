import {
  arrayUnion,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type { ProductCategory } from "@/types";

function userDoc(uid: string) {
  return doc(getDb(), "users", uid);
}

export function normalizeCategoryName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

function readCategoryNames(data: Record<string, unknown> | undefined): string[] {
  if (!data || !Array.isArray(data.productCategories)) {
    return [];
  }

  const names = data.productCategories
    .filter((value): value is string => typeof value === "string")
    .map(normalizeCategoryName)
    .filter(Boolean);

  return Array.from(new Set(names)).sort((left, right) => left.localeCompare(right));
}

function toCategories(names: string[]): ProductCategory[] {
  return names.map((name) => ({ id: name, name }));
}

export function subscribeToProductCategories(
  uid: string,
  onChange: (categories: ProductCategory[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    userDoc(uid),
    (snapshot) => {
      onChange(toCategories(readCategoryNames(snapshot.data())));
    },
    onError,
  );
}

export async function createProductCategory(uid: string, name: string): Promise<ProductCategory> {
  const normalized = normalizeCategoryName(name);

  if (!normalized) {
    throw new Error("Enter a category name.");
  }

  const profileRef = userDoc(uid);
  const snapshot = await getDoc(profileRef);

  if (!snapshot.exists()) {
    throw new Error("Your workspace profile could not be found.");
  }

  const existing = readCategoryNames(snapshot.data());
  const match = existing.find((category) => category.toLowerCase() === normalized.toLowerCase());

  if (match) {
    return { id: match, name: match };
  }

  await updateDoc(profileRef, {
    productCategories: arrayUnion(normalized),
    updatedAt: serverTimestamp(),
  });

  return { id: normalized, name: normalized };
}

export async function ensureProductCategory(uid: string, name: string): Promise<void> {
  const normalized = normalizeCategoryName(name);

  if (!normalized) {
    return;
  }

  await createProductCategory(uid, normalized);
}
