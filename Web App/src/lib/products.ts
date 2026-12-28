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
import { ensureProductCategory } from "@/lib/productCategories";
import {
  EMPTY_PRODUCT_VALUES,
  inferSelectedFields,
  uniqueProductFields,
} from "@/lib/productFields";
import {
  PRODUCT_OPTIONAL_FIELDS,
  type Product,
  type ProductInput,
  type ProductOptionalField,
  type ProductStatus,
} from "@/types";

function productsCollection(uid: string) {
  return collection(getDb(), "users", uid, "products");
}

function productDoc(uid: string, productId: string) {
  return doc(getDb(), "users", uid, "products", productId);
}

function productsTableDoc(productId: string) {
  return doc(getDb(), "products", productId);
}

function productsTableFields(
  coachId: string,
  productId: string,
  product: ProductInput | Product,
) {
  const normalized = normalizeInput({
    name: product.name,
    description: product.description,
    category: product.category,
    status: product.status === "archived" ? "active" : product.status,
    selectedFields: product.selectedFields,
    brand: product.brand,
    ingredients: product.ingredients,
    imageUrl: product.imageUrl,
    sku: product.sku,
    instructions: product.instructions,
    defaultDosage: product.defaultDosage,
    dosageUnit: product.dosageUnit,
    frequency: product.frequency,
    recommendedTime: product.recommendedTime,
    duration: product.duration,
    additionalInstructions: product.additionalInstructions,
    storageInstructions: product.storageInstructions,
    warnings: product.warnings,
    notes: product.notes,
    websiteUrl: product.websiteUrl,
  });

  return {
    productId,
    coachId,
    ...normalized,
    status: product.status,
  };
}

async function writeProductsTableRecord(
  coachId: string,
  productId: string,
  product: ProductInput | Product,
): Promise<void> {
  const ref = productsTableDoc(productId);
  const snapshot = await getDoc(ref);

  await setDoc(
    ref,
    {
      ...productsTableFields(coachId, productId, product),
      ...(snapshot.exists() ? {} : { createdAt: serverTimestamp() }),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

function toDate(value: unknown): Date | null {
  if (value && typeof value === "object" && "toDate" in value) {
    return (value as Timestamp).toDate();
  }

  return null;
}

function isProductStatus(value: unknown): value is ProductStatus {
  return value === "active" || value === "inactive" || value === "archived";
}

function readString(data: Record<string, unknown>, key: string, fallbackKey?: string): string {
  if (typeof data[key] === "string") {
    return data[key];
  }

  if (fallbackKey && typeof data[fallbackKey] === "string") {
    return data[fallbackKey];
  }

  return "";
}

function mapOptionalValues(data: Record<string, unknown>): Record<ProductOptionalField, string> {
  return {
    brand: readString(data, "brand", "manufacturer"),
    ingredients: readString(data, "ingredients"),
    imageUrl: readString(data, "imageUrl", "image"),
    sku: readString(data, "sku", "productCode"),
    instructions: readString(data, "instructions", "instructionsForUse"),
    defaultDosage: readString(data, "defaultDosage", "dosage"),
    dosageUnit: readString(data, "dosageUnit"),
    frequency: readString(data, "frequency"),
    recommendedTime: readString(data, "recommendedTime"),
    duration: readString(data, "duration"),
    additionalInstructions: readString(data, "additionalInstructions"),
    storageInstructions: readString(data, "storageInstructions"),
    warnings: readString(data, "warnings", "precautions"),
    notes: readString(data, "notes"),
    websiteUrl: readString(data, "websiteUrl", "website"),
  };
}

export function mapProduct(id: string, data: Record<string, unknown>): Product {
  const optionalValues = mapOptionalValues(data);
  const storedFields = uniqueProductFields(data.selectedFields);
  const selectedFields =
    storedFields.length > 0 || Array.isArray(data.selectedFields)
      ? storedFields
      : inferSelectedFields(optionalValues);

  return {
    id,
    name: readString(data, "name", "productName"),
    description: readString(data, "description"),
    category: readString(data, "category", "productCategory"),
    status: isProductStatus(data.status) ? data.status : "active",
    selectedFields,
    ...optionalValues,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function normalizeInput(input: ProductInput): ProductInput {
  const selectedFields = uniqueProductFields(input.selectedFields);
  const optionalValues = { ...EMPTY_PRODUCT_VALUES };

  for (const field of PRODUCT_OPTIONAL_FIELDS) {
    optionalValues[field] = input[field].trim();
  }

  return {
    name: input.name.trim(),
    description: input.description.trim(),
    category: input.category.trim(),
    status: input.status,
    selectedFields,
    ...optionalValues,
  };
}

export async function listProducts(uid: string): Promise<Product[]> {
  const snapshot = await getDocs(productsCollection(uid));
  return snapshot.docs.map((productDocSnapshot) =>
    mapProduct(productDocSnapshot.id, productDocSnapshot.data()),
  );
}

export function subscribeToProducts(
  uid: string,
  onChange: (products: Product[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    productsCollection(uid),
    (snapshot) => {
      onChange(
        snapshot.docs.map((productDocSnapshot) =>
          mapProduct(productDocSnapshot.id, productDocSnapshot.data()),
        ),
      );
    },
    onError,
  );
}

export async function getProduct(uid: string, productId: string): Promise<Product | null> {
  const snapshot = await getDoc(productDoc(uid, productId));

  if (!snapshot.exists()) {
    return null;
  }

  return mapProduct(snapshot.id, snapshot.data());
}

export async function ensureProductsTableRecords(uid: string, products: Product[]): Promise<void> {
  for (const product of products) {
    const tableRecord = await getDoc(productsTableDoc(product.id));
    const tableData = tableRecord.exists() ? tableRecord.data() : null;
    const tableMatches =
      tableData &&
      tableData.coachId === uid &&
      tableData.productId === product.id &&
      tableData.name === product.name &&
      tableData.description === product.description &&
      tableData.category === product.category &&
      tableData.status === product.status;

    if (!tableRecord.exists() || !tableMatches) {
      await writeProductsTableRecord(uid, product.id, product);
    }
  }
}

export async function createProduct(uid: string, input: ProductInput): Promise<Product> {
  const normalized = normalizeInput(input);
  await ensureProductCategory(uid, normalized.category);
  const productRef = doc(productsCollection(uid));

  await setDoc(productRef, {
    ...normalized,
    coachId: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await writeProductsTableRecord(uid, productRef.id, normalized);

  await logActivity(uid, {
    type: "product_created",
    message: `${normalized.name} was added to the catalog`,
    productId: productRef.id,
  });

  const created = await getProduct(uid, productRef.id);

  if (!created) {
    throw new Error("The product was created, but could not be reloaded.");
  }

  return created;
}

export async function updateProduct(uid: string, productId: string, input: ProductInput): Promise<void> {
  const normalized = normalizeInput(input);
  await ensureProductCategory(uid, normalized.category);

  await updateDoc(productDoc(uid, productId), {
    ...normalized,
    coachId: uid,
    updatedAt: serverTimestamp(),
  });

  await writeProductsTableRecord(uid, productId, normalized);

  await logActivity(uid, {
    type: "product_updated",
    message: `${normalized.name} was updated`,
    productId,
  });
}

export async function setProductStatus(
  uid: string,
  productId: string,
  status: Exclude<ProductStatus, "archived">,
): Promise<void> {
  const existing = await getProduct(uid, productId);

  if (!existing) {
    throw new Error("This product could not be found.");
  }

  if (existing.status === "archived") {
    throw new Error("Restore this product before changing its status.");
  }

  await updateDoc(productDoc(uid, productId), {
    name: existing.name,
    description: existing.description,
    category: existing.category,
    selectedFields: existing.selectedFields,
    status,
    coachId: uid,
    updatedAt: serverTimestamp(),
  });

  await writeProductsTableRecord(uid, productId, { ...existing, status });

  await logActivity(uid, {
    type: "product_updated",
    message: `${existing.name} was marked ${status}`,
    productId,
  });
}

export async function archiveProduct(uid: string, productId: string): Promise<void> {
  const existing = await getProduct(uid, productId);

  if (!existing) {
    throw new Error("This product could not be found.");
  }

  await updateDoc(productDoc(uid, productId), {
    name: existing.name,
    description: existing.description,
    category: existing.category,
    selectedFields: existing.selectedFields,
    status: "archived",
    coachId: uid,
    updatedAt: serverTimestamp(),
  });

  await writeProductsTableRecord(uid, productId, { ...existing, status: "archived" });

  await logActivity(uid, {
    type: "product_archived",
    message: `${existing.name} was archived`,
    productId,
  });
}

export async function restoreProduct(uid: string, productId: string): Promise<void> {
  const existing = await getProduct(uid, productId);

  if (!existing) {
    throw new Error("This product could not be found.");
  }

  await updateDoc(productDoc(uid, productId), {
    name: existing.name,
    description: existing.description,
    category: existing.category,
    selectedFields: existing.selectedFields,
    status: "active",
    coachId: uid,
    updatedAt: serverTimestamp(),
  });

  await writeProductsTableRecord(uid, productId, { ...existing, status: "active" });

  await logActivity(uid, {
    type: "product_updated",
    message: `${existing.name} was restored`,
    productId,
  });
}

export async function deleteProduct(uid: string, productId: string): Promise<void> {
  const existing = await getProduct(uid, productId);

  if (!existing) {
    throw new Error("This product could not be found.");
  }

  await deleteDoc(productDoc(uid, productId));
  await deleteDoc(productsTableDoc(productId));

  await logActivity(uid, {
    type: "product_deleted",
    message: `${existing.name} was deleted`,
    productId,
  });
}
