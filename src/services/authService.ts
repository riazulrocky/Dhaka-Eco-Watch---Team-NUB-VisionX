import type { AccountRequest, Role, User } from "@/types/auth";

export function createGeneralUser(input: {
  name: string;
  email: string;
  password: string;
  location: string;
}): User {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    email: input.email.toLowerCase().trim(),
    password: input.password,
    role: "general",
    location: input.location.trim(),
    approved: true,
    createdAt: new Date().toISOString(),
  };
}

export function createGovernmentRequest(input: {
  name: string;
  email: string;
  password: string;
  department: string;
  designation: string;
  location: string;
}): AccountRequest {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    email: input.email.toLowerCase().trim(),
    password: input.password,
    roleRequested: "government",
    department: input.department,
    designation: input.designation,
    location: input.location,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
}

export function createAdminRequest(input: {
  name: string;
  email: string;
  designation: string;
  reason: string;
}): AccountRequest {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    email: input.email.toLowerCase().trim(),
    roleRequested: "admin",
    designation: input.designation,
    reason: input.reason,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
}

export function findUserByCredentials(users: User[], email: string, password: string): User | null {
  const match = users.find(
    (user) => user.email.toLowerCase() === email.toLowerCase().trim() && user.password === password,
  );
  if (!match || !match.approved) {
    return null;
  }
  return match;
}

export function hasRole(user: User | null, roles: Role[]): boolean {
  if (!user) {
    return false;
  }
  return roles.includes(user.role);
}
