export type UserProfile = {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type ClientStatus = "active" | "inactive" | "archived";

export type Client = {
  id: string;
  coachId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notes: string;
  status: ClientStatus;
  clientUid: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type ClientInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notes: string;
  status: Exclude<ClientStatus, "archived">;
};

export type ProductCategory = {
  id: string;
  name: string;
};

export type ProductStatus = "active" | "inactive" | "archived";
export type AssignmentStatus = "active" | "completed" | "discontinued";

export type AssignmentHistoryType =
  | "created"
  | "dosage_changed"
  | "frequency_changed"
  | "instructions_changed"
  | "start_date_changed"
  | "end_date_changed"
  | "completed"
  | "discontinued"
  | "field_changed";

export type AssignmentHistoryEvent = {
  id: string;
  type: AssignmentHistoryType;
  field?: string;
  previousValue?: string | null;
  newValue?: string | null;
  createdAt: Date | null;
};

export type ProductSnapshot = {
  name: string;
  brand: string;
  category: string;
  description: string;
  ingredients: string;
  instructions: string;
  selectedFields: ProductOptionalField[];
  defaultDosage: string;
  dosageUnit: string;
  frequency: string;
  recommendedTime: string;
  duration: string;
  additionalInstructions: string;
  notes: string;
};

export type Assignment = {
  id: string;
  clientId: string;
  productId: string;
  dosage: string;
  dosageUnit: string;
  frequency: string;
  recommendedTime: string;
  duration: string;
  startDate: Date | null;
  endDate: Date | null;
  instructions: string;
  additionalInstructions: string;
  notes: string;
  fieldValues: Partial<Record<ProductOptionalField, string>>;
  status: AssignmentStatus;
  productSnapshot: ProductSnapshot;
  history: AssignmentHistoryEvent[];
  reorderRequested: boolean;
  reorderRequestedAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type AssignmentDraft = Omit<
  Assignment,
  | "id"
  | "status"
  | "history"
  | "reorderRequested"
  | "reorderRequestedAt"
  | "createdAt"
  | "updatedAt"
  | "productSnapshot"
> & {
  productSnapshot: ProductSnapshot;
};

export const PRODUCT_OPTIONAL_FIELDS = [
  "brand",
  "ingredients",
  "imageUrl",
  "sku",
  "instructions",
  "defaultDosage",
  "dosageUnit",
  "frequency",
  "recommendedTime",
  "duration",
  "additionalInstructions",
  "storageInstructions",
  "warnings",
  "notes",
  "websiteUrl",
] as const;

export type ProductOptionalField = (typeof PRODUCT_OPTIONAL_FIELDS)[number];

export type ProductDosageDefaults = {
  defaultDosage: string;
  dosageUnit: string;
  frequency: string;
  recommendedTime: string;
  duration: string;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  category: string;
  status: ProductStatus;
  selectedFields: ProductOptionalField[];
  brand: string;
  ingredients: string;
  imageUrl: string;
  sku: string;
  instructions: string;
  defaultDosage: string;
  dosageUnit: string;
  frequency: string;
  recommendedTime: string;
  duration: string;
  additionalInstructions: string;
  storageInstructions: string;
  warnings: string;
  notes: string;
  websiteUrl: string;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type ProductInput = Omit<Product, "id" | "createdAt" | "updatedAt" | "status"> & {
  status: Exclude<ProductStatus, "archived">;
};

export type ActivityType =
  | "account_created"
  | "client_created"
  | "client_updated"
  | "client_archived"
  | "client_deleted"
  | "product_created"
  | "product_updated"
  | "product_archived"
  | "product_deleted"
  | "product_assigned"
  | "assignment_updated"
  | "assignment_completed"
  | "assignment_discontinued"
  | "refill_handled";

export type ActivityItem = {
  id: string;
  type: ActivityType;
  message: string;
  clientId?: string;
  productId?: string;
  assignmentId?: string;
  createdAt: Date | null;
};

export type DashboardStats = {
  totalClients: number;
  activeClients: number;
  totalProducts: number;
  totalAssignments: number;
  activeAssignments: number;
};

export type MessageSenderType = "owner" | "client";

export type MessageStatus = "draft" | "scheduled" | "sent" | "delivered" | "read" | "failed";

export type Conversation = {
  id: string;
  clientId: string;
  clientName: string;
  clientUid: string | null;
  lastMessage: string;
  lastMessageAt: Date | null;
  unreadCountForOwner: number;
  unreadCountForClient: number;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type ConversationMessage = {
  id: string;
  senderId: string;
  senderType: MessageSenderType;
  subject: string;
  body: string;
  status: MessageStatus;
  archived: boolean;
  replyToMessageId: string | null;
  createdAt: Date | null;
  sentAt: Date | null;
  readAt: Date | null;
  scheduledAt: Date | null;
  updatedAt: Date | null;
};

export type ClientInvite = {
  id: string;
  clientId: string;
  expiresAt: Date | null;
  usedAt: Date | null;
  createdAt: Date | null;
};

export type ClientLink = {
  clientUid: string;
  ownerUid: string;
  clientId: string;
  conversationId: string;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type RegisterInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

export type LoginInput = {
  email: string;
  password: string;
  rememberMe: boolean;
};
