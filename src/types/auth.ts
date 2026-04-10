export type Role = "general" | "government" | "admin";

export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  location?: string;
  department?: string;
  designation?: string;
  approved: boolean;
  createdAt: string;
};

export type AccountRequest = {
  id: string;
  name: string;
  email: string;
  roleRequested: "government" | "admin";
  department?: string;
  designation?: string;
  location?: string;
  reason?: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  // MVP note: password is stored only for pending request conversion to approved user.
  password?: string;
};

export type AreaRisk = {
  id: string;
  name: string;
  riskLevel: "low" | "moderate" | "high";
  latestAqi: number;
  assignedOfficerId?: string;
  actionStatus: "none" | "in-progress" | "resolved";
  updatedAt: string;
};

export type AlertMessage = {
  id: string;
  userId: string;
  recipientEmail: string;
  areaName: string;
  riskLevel: AreaRisk["riskLevel"];
  severity: "warning" | "urgent";
  dispatchMode: "automatic" | "manual";
  delivered: boolean;
  deliveryError?: string;
  message: string;
  createdAt: string;
};

export type UserNotification = {
  id: string;
  userId: string;
  recipientName: string;
  recipientEmail: string;
  recipientRole: Role;
  areaName: string;
  riskLevel: AreaRisk["riskLevel"];
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  deliveryType: "push-like";
};

export type SystemSettings = {
  moderateThreshold: number;
  highThreshold: number;
  emailAlertsEnabled: boolean;
};
