import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { logActivity } from "@/lib/firestore";
import { getClientFullName } from "@/lib/utils";
import type {
  Assignment,
  AssignmentDraft,
  AssignmentHistoryEvent,
  AssignmentHistoryType,
  AssignmentStatus,
  Client,
  Product,
  ProductOptionalField,
  ProductSnapshot,
} from "@/types";

const EXTRA_ASSIGNMENT_FIELDS: ProductOptionalField[] = [
  "brand",
  "ingredients",
  "imageUrl",
  "sku",
  "storageInstructions",
  "warnings",
  "websiteUrl",
];

function assignmentsCollection(uid: string) {
  return collection(getDb(), "users", uid, "assignments");
}

function assignmentDoc(uid: string, assignmentId: string) {
  return doc(getDb(), "users", uid, "assignments", assignmentId);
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

function toTimestamp(value: Date | null): Timestamp | null {
  return value ? Timestamp.fromDate(value) : null;
}

function localDateParts(value: Date): { year: number; month: string; day: string } {
  return {
    year: value.getFullYear(),
    month: String(value.getMonth() + 1).padStart(2, "0"),
    day: String(value.getDate()).padStart(2, "0"),
  };
}

export function parseDateInput(value: string): Date | null {
  if (!value) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) {
    return null;
  }

  return new Date(year, month - 1, day);
}

export function toDateInput(value: Date | null): string {
  if (!value) {
    return "";
  }

  const parts = localDateParts(value);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function toCalendarDate(value: unknown): Date | null {
  const date = toDate(value);

  if (!date) {
    return null;
  }

  if (date.getUTCHours() === 0 && date.getUTCMinutes() === 0 && date.getUTCSeconds() === 0) {
    return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  }

  return date;
}

export function datesAreInvalid(startDate: Date | null, endDate: Date | null): boolean {
  if (!startDate || !endDate) {
    return false;
  }

  return endDate.getTime() < startDate.getTime();
}

function isAssignmentStatus(value: unknown): value is AssignmentStatus {
  return value === "active" || value === "completed" || value === "discontinued";
}

function readString(data: Record<string, unknown>, key: string): string {
  return typeof data[key] === "string" ? data[key] : "";
}

function snapshotFromProduct(product: Product): ProductSnapshot {
  return {
    name: product.name,
    brand: product.brand,
    category: product.category,
    description: product.description,
    ingredients: product.ingredients,
    instructions: product.instructions,
    selectedFields: product.selectedFields,
    defaultDosage: product.defaultDosage,
    dosageUnit: product.dosageUnit,
    frequency: product.frequency,
    recommendedTime: product.recommendedTime,
    duration: product.duration,
    additionalInstructions: product.additionalInstructions,
    notes: product.notes,
  };
}

function mapSnapshot(value: unknown, fallbackName = "Unavailable product"): ProductSnapshot {
  const data = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const selectedFields = Array.isArray(data.selectedFields)
    ? data.selectedFields.filter((field): field is ProductOptionalField => typeof field === "string")
    : [];

  return {
    name: readString(data, "name") || fallbackName,
    brand: readString(data, "brand"),
    category: readString(data, "category"),
    description: readString(data, "description"),
    ingredients: readString(data, "ingredients"),
    instructions: readString(data, "instructions"),
    selectedFields,
    defaultDosage: readString(data, "defaultDosage"),
    dosageUnit: readString(data, "dosageUnit"),
    frequency: readString(data, "frequency"),
    recommendedTime: readString(data, "recommendedTime"),
    duration: readString(data, "duration"),
    additionalInstructions: readString(data, "additionalInstructions"),
    notes: readString(data, "notes"),
  };
}

function mapFieldValues(value: unknown): Partial<Record<ProductOptionalField, string>> {
  if (!value || typeof value !== "object") {
    return {};
  }

  const entries = Object.entries(value as Record<string, unknown>).filter(
    (entry): entry is [ProductOptionalField, string] =>
      EXTRA_ASSIGNMENT_FIELDS.includes(entry[0] as ProductOptionalField) && typeof entry[1] === "string",
  );

  return Object.fromEntries(entries);
}

function mapHistory(value: unknown): AssignmentHistoryEvent[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const events: AssignmentHistoryEvent[] = [];

  for (const item of value) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const data = item as Record<string, unknown>;
    events.push({
      id: readString(data, "id") || crypto.randomUUID(),
      type: (readString(data, "type") || "field_changed") as AssignmentHistoryType,
      field: readString(data, "field") || undefined,
      previousValue: typeof data.previousValue === "string" ? data.previousValue : null,
      newValue: typeof data.newValue === "string" ? data.newValue : null,
      createdAt: toDate(data.createdAt),
    });
  }

  return events;
}

export function mapAssignment(id: string, data: Record<string, unknown>): Assignment {
  return {
    id,
    clientId: readString(data, "clientId"),
    productId: readString(data, "productId"),
    dosage: readString(data, "dosage"),
    dosageUnit: readString(data, "dosageUnit"),
    frequency: readString(data, "frequency"),
    recommendedTime: readString(data, "recommendedTime"),
    duration: readString(data, "duration"),
    startDate: toCalendarDate(data.startDate),
    endDate: toCalendarDate(data.endDate),
    instructions: readString(data, "instructions"),
    additionalInstructions: readString(data, "additionalInstructions"),
    notes: readString(data, "notes"),
    fieldValues: mapFieldValues(data.fieldValues),
    status: isAssignmentStatus(data.status) ? data.status : "active",
    productSnapshot: mapSnapshot(data.productSnapshot),
    history: mapHistory(data.history),
    reorderRequested: data.reorderRequested === true,
    reorderRequestedAt: toDate(data.reorderRequestedAt),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export function extraFieldsForProduct(product: Pick<Product, "selectedFields">): ProductOptionalField[] {
  return EXTRA_ASSIGNMENT_FIELDS.filter((field) => product.selectedFields.includes(field));
}

export function instructionsFromSavedProduct(
  product: Pick<
    Product,
    "defaultDosage" | "dosageUnit" | "frequency" | "recommendedTime" | "duration" | "instructions"
  >,
): string {
  const dosage = [product.defaultDosage.trim(), product.dosageUnit.trim()].filter(Boolean).join(" ");
  const frequency = product.frequency.trim();
  const recommendedTime = product.recommendedTime.trim();
  const duration = product.duration.trim();
  const existing = product.instructions.trim();
  const parts: string[] = [];

  if (dosage) {
    parts.push(`Take ${dosage}`);
  }

  if (frequency) {
    parts.push(dosage ? frequency : `Use this product ${frequency}`);
  }

  if (recommendedTime) {
    parts.push(parts.length > 0 ? `at ${recommendedTime}` : `Use this product at ${recommendedTime}`);
  }

  if (duration) {
    parts.push(parts.length > 0 ? `for ${duration}` : `Use this product for ${duration}`);
  }

  const paragraph = parts.length > 0 ? `${parts.join(" ")}.` : "";
  return [paragraph, existing].filter(Boolean).join(" ");
}

export function draftFromProduct(clientId: string, product: Product): AssignmentDraft {
  const fieldValues: Partial<Record<ProductOptionalField, string>> = {};

  for (const field of extraFieldsForProduct(product)) {
    fieldValues[field] = product[field];
  }

  return {
    clientId,
    productId: product.id,
    dosage: product.defaultDosage,
    dosageUnit: product.dosageUnit,
    frequency: product.frequency,
    recommendedTime: product.recommendedTime,
    duration: product.duration,
    startDate: parseDateInput(toDateInput(new Date())),
    endDate: null,
    instructions: instructionsFromSavedProduct(product),
    additionalInstructions: product.additionalInstructions,
    notes: product.notes,
    fieldValues,
    productSnapshot: snapshotFromProduct(product),
  };
}

export function hasActiveDuplicate(
  assignments: Assignment[],
  clientId: string,
  productId: string,
  ignoreAssignmentId?: string,
): boolean {
  return assignments.some(
    (assignment) =>
      assignment.id !== ignoreAssignmentId &&
      assignment.clientId === clientId &&
      assignment.productId === productId &&
      assignment.status === "active",
  );
}

export function subscribeToAssignments(
  uid: string,
  onChange: (assignments: Assignment[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    assignmentsCollection(uid),
    (snapshot) => {
      onChange(
        snapshot.docs
          .map((assignmentSnapshot) => mapAssignment(assignmentSnapshot.id, assignmentSnapshot.data()))
          .sort((left, right) => (right.createdAt?.getTime() ?? 0) - (left.createdAt?.getTime() ?? 0)),
      );
    },
    onError,
  );
}

export async function listAssignments(uid: string): Promise<Assignment[]> {
  const snapshot = await getDocs(assignmentsCollection(uid));
  return snapshot.docs.map((assignmentSnapshot) =>
    mapAssignment(assignmentSnapshot.id, assignmentSnapshot.data()),
  );
}

export async function getAssignment(uid: string, assignmentId: string): Promise<Assignment | null> {
  const snapshot = await getDoc(assignmentDoc(uid, assignmentId));

  if (!snapshot.exists()) {
    return null;
  }

  return mapAssignment(snapshot.id, snapshot.data());
}

export function subscribeToAssignment(
  uid: string,
  assignmentId: string,
  onChange: (assignment: Assignment | null) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    assignmentDoc(uid, assignmentId),
    (snapshot) => {
      onChange(snapshot.exists() ? mapAssignment(snapshot.id, snapshot.data()) : null);
    },
    onError,
  );
}

function historyEvent(
  type: AssignmentHistoryType,
  previousValue?: string | null,
  newValue?: string | null,
  field?: string,
): AssignmentHistoryEvent {
  return {
    id: crypto.randomUUID(),
    type,
    field,
    previousValue: previousValue ?? null,
    newValue: newValue ?? null,
    createdAt: new Date(),
  };
}

function serializeHistory(events: AssignmentHistoryEvent[]) {
  return events.map((event) => ({
    id: event.id,
    type: event.type,
    field: event.field ?? null,
    previousValue: event.previousValue ?? null,
    newValue: event.newValue ?? null,
    createdAt: toTimestamp(event.createdAt ?? new Date()),
  }));
}

function assignmentPayload(draft: AssignmentDraft, status: AssignmentStatus, history: AssignmentHistoryEvent[]) {
  return {
    clientId: draft.clientId,
    productId: draft.productId,
    dosage: draft.dosage.trim(),
    dosageUnit: draft.dosageUnit.trim(),
    frequency: draft.frequency.trim(),
    recommendedTime: draft.recommendedTime.trim(),
    duration: draft.duration.trim(),
    startDate: toTimestamp(draft.startDate),
    endDate: toTimestamp(draft.endDate),
    instructions: draft.instructions.trim(),
    additionalInstructions: draft.additionalInstructions.trim(),
    notes: draft.notes.trim(),
    fieldValues: draft.fieldValues,
    status,
    productSnapshot: draft.productSnapshot,
    history: serializeHistory(history),
  };
}

export async function createAssignments(
  uid: string,
  drafts: AssignmentDraft[],
  client: Pick<Client, "firstName" | "lastName">,
  allowDuplicate = false,
): Promise<void> {
  const existing = await listAssignments(uid);

  if (!allowDuplicate) {
    for (const draft of drafts) {
      if (hasActiveDuplicate(existing, draft.clientId, draft.productId)) {
        throw new Error(
          `${draft.productSnapshot.name} already has an active assignment for this client. Confirm another assignment before saving.`,
        );
      }
    }
  }

  const refs = drafts.map(() => doc(assignmentsCollection(uid)));

  await runTransaction(getDb(), async (transaction) => {
    drafts.forEach((draft, index) => {
      const created = historyEvent("created", null, draft.productSnapshot.name, "assignment");

      transaction.set(refs[index], {
        ...assignmentPayload(draft, "active", [created]),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  });

  await Promise.all(
    drafts.map((draft, index) =>
      logActivity(uid, {
        type: "product_assigned",
        message: `${draft.productSnapshot.name} was assigned to ${getClientFullName(client.firstName, client.lastName)}`,
        clientId: draft.clientId,
        productId: draft.productId,
        assignmentId: refs[index].id,
      }),
    ),
  );
}

function displayValue(value: string | Date | null): string {
  if (value instanceof Date) {
    return toDateInput(value);
  }

  return value ?? "";
}

function buildHistoryDiff(previous: Assignment, next: AssignmentDraft, nextStatus: AssignmentStatus): AssignmentHistoryEvent[] {
  const events: AssignmentHistoryEvent[] = [];
  const comparisons: Array<[string, string, string, AssignmentHistoryType]> = [
    ["dosage", previous.dosage, next.dosage.trim(), "dosage_changed"],
    ["frequency", previous.frequency, next.frequency.trim(), "frequency_changed"],
    ["instructions", previous.instructions, next.instructions.trim(), "instructions_changed"],
    ["startDate", displayValue(previous.startDate), displayValue(next.startDate), "start_date_changed"],
    ["endDate", displayValue(previous.endDate), displayValue(next.endDate), "end_date_changed"],
    ["dosageUnit", previous.dosageUnit, next.dosageUnit.trim(), "field_changed"],
    ["recommendedTime", previous.recommendedTime, next.recommendedTime.trim(), "field_changed"],
    ["duration", previous.duration, next.duration.trim(), "field_changed"],
    ["additionalInstructions", previous.additionalInstructions, next.additionalInstructions.trim(), "field_changed"],
    ["notes", previous.notes, next.notes.trim(), "field_changed"],
  ];

  for (const [field, before, after, type] of comparisons) {
    if (before !== after) {
      events.push(historyEvent(type, before, after, field));
    }
  }

  const fields = new Set([...Object.keys(previous.fieldValues), ...Object.keys(next.fieldValues)]);

  for (const field of fields) {
    const before = previous.fieldValues[field as ProductOptionalField] ?? "";
    const after = next.fieldValues[field as ProductOptionalField] ?? "";

    if (before !== after) {
      events.push(historyEvent("field_changed", before, after, field));
    }
  }

  if (previous.status !== nextStatus) {
    if (nextStatus === "completed") {
      events.push(historyEvent("completed", previous.status, nextStatus, "status"));
    } else if (nextStatus === "discontinued") {
      events.push(historyEvent("discontinued", previous.status, nextStatus, "status"));
    } else {
      events.push(historyEvent("field_changed", previous.status, nextStatus, "status"));
    }
  }

  return events;
}

export async function updateAssignment(
  uid: string,
  assignmentId: string,
  draft: AssignmentDraft,
  status: AssignmentStatus,
  clientName: string,
): Promise<void> {
  const ref = assignmentDoc(uid, assignmentId);

  await runTransaction(getDb(), async (transaction) => {
    const snapshot = await transaction.get(ref);

    if (!snapshot.exists()) {
      throw new Error("This assignment could not be found.");
    }

    const previous = mapAssignment(snapshot.id, snapshot.data());
    const events = buildHistoryDiff(previous, draft, status);

    transaction.update(ref, {
      ...assignmentPayload(draft, status, [...previous.history, ...events]),
      updatedAt: serverTimestamp(),
    });
  });

  const activityType =
    status === "completed"
      ? "assignment_completed"
      : status === "discontinued"
        ? "assignment_discontinued"
        : "assignment_updated";

  await logActivity(uid, {
    type: activityType,
    message: `${draft.productSnapshot.name} assignment for ${clientName} was ${
      status === "completed" ? "completed" : status === "discontinued" ? "archived" : "updated"
    }`,
    clientId: draft.clientId,
    productId: draft.productId,
    assignmentId,
  });
}

export async function resolveReorderRequest(
  uid: string,
  assignmentId: string,
  clientName: string,
  productName: string,
): Promise<void> {
  const ref = assignmentDoc(uid, assignmentId);
  const snapshot = await getDoc(ref);

  if (!snapshot.exists()) {
    throw new Error("This assignment could not be found.");
  }

  const assignment = mapAssignment(snapshot.id, snapshot.data());

  await updateDoc(ref, {
    reorderRequested: false,
    updatedAt: serverTimestamp(),
  });

  await logActivity(uid, {
    type: "refill_handled",
    message: `Refill handled for ${productName} (${clientName})`,
    clientId: assignment.clientId,
    productId: assignment.productId,
    assignmentId,
  });
}

export function draftFromAssignment(assignment: Assignment): AssignmentDraft {
  return {
    clientId: assignment.clientId,
    productId: assignment.productId,
    dosage: assignment.dosage,
    dosageUnit: assignment.dosageUnit,
    frequency: assignment.frequency,
    recommendedTime: assignment.recommendedTime,
    duration: assignment.duration,
    startDate: assignment.startDate,
    endDate: assignment.endDate,
    instructions: assignment.instructions,
    additionalInstructions: assignment.additionalInstructions,
    notes: assignment.notes,
    fieldValues: assignment.fieldValues,
    productSnapshot: assignment.productSnapshot,
  };
}
