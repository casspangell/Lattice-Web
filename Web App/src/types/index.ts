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
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notes: string;
  status: ClientStatus;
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

export type ProductStatus = "active" | "inactive" | "archived";
export type AssignmentStatus = "active" | "paused" | "completed" | "cancelled";

export type ActivityType =
  | "account_created"
  | "client_created"
  | "client_updated"
  | "client_archived"
  | "client_deleted"
  | "product_created"
  | "product_assigned";

export type ActivityItem = {
  id: string;
  type: ActivityType;
  message: string;
  clientId?: string;
  createdAt: Date | null;
};

export type DashboardStats = {
  totalClients: number;
  activeClients: number;
  totalProducts: number;
  activeAssignments: number;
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
