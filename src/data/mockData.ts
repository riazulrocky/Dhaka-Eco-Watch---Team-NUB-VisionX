import type { AccountRequest, AreaRisk, SystemSettings, User } from "@/types/auth";

const now = new Date().toISOString();

export const SEED_USERS: User[] = [
  {
    id: "u-admin-1",
    name: "Riazul Rocky",
    email: "riazulrocky@gmail.com",
    password: "Admin123",
    role: "admin",
    approved: true,
    location: "Farmgate",
    designation: "System Administrator",
    createdAt: now,
  },
  {
    id: "u-general-1",
    name: "Ayesha Rahman",
    email: "ayesha@example.com",
    password: "User@123",
    role: "general",
    approved: true,
    location: "Dhanmondi",
    createdAt: now,
  },
  {
    id: "u-general-uttara",
    name: "Mehedi Hasan",
    email: "mehedihasana25@gmail.com",
    password: "User@123",
    role: "general",
    approved: true,
    location: "Uttara",
    createdAt: now,
  },
  {
    id: "u-gov-1",
    name: "Rafiq Hasan",
    email: "rafiq@dncc.gov.bd",
    password: "Gov@123",
    role: "government",
    approved: true,
    location: "Uttara",
    department: "Drainage Management",
    designation: "Assistant Engineer",
    createdAt: now,
  },
  {
    id: "u-gov-uttara",
    name: "Sheikh Forid",
    email: "sheikhforid138@gmail.com",
    password: "Gov@123",
    role: "government",
    approved: true,
    location: "Uttara",
    department: "Environmental Response Unit",
    designation: "Government Response Officer",
    createdAt: now,
  },
];

export const SEED_REQUESTS: AccountRequest[] = [
  {
    id: "req-gov-1",
    name: "Nusrat Jahan",
    email: "nusrat@dncc.gov.bd",
    roleRequested: "government",
    department: "Waste Management",
    designation: "Field Officer",
    location: "Mirpur",
    password: "Gov@123",
    status: "pending",
    createdAt: now,
  },
];

export const SEED_AREAS: AreaRisk[] = [
  { id: "a1", name: "Farmgate", riskLevel: "high", latestAqi: 182, actionStatus: "in-progress", updatedAt: now },
  { id: "a2", name: "Dhanmondi", riskLevel: "moderate", latestAqi: 126, actionStatus: "none", updatedAt: now },
  { id: "a3", name: "Mirpur", riskLevel: "high", latestAqi: 168, actionStatus: "none", updatedAt: now },
  { id: "a4", name: "Uttara", riskLevel: "low", latestAqi: 94, assignedOfficerId: "u-gov-uttara", actionStatus: "resolved", updatedAt: now },
  { id: "a5", name: "Gulshan", riskLevel: "low", latestAqi: 108, actionStatus: "none", updatedAt: now },
  { id: "a6", name: "Motijheel", riskLevel: "high", latestAqi: 176, actionStatus: "in-progress", updatedAt: now },
  { id: "a7", name: "Mohammadpur", riskLevel: "moderate", latestAqi: 149, actionStatus: "none", updatedAt: now },
  { id: "a8", name: "Jatrabari", riskLevel: "high", latestAqi: 194, actionStatus: "none", updatedAt: now },
  { id: "a9", name: "Badda", riskLevel: "moderate", latestAqi: 157, actionStatus: "in-progress", updatedAt: now },
  { id: "a10", name: "Rampura", riskLevel: "moderate", latestAqi: 138, actionStatus: "none", updatedAt: now },
];

export const SEED_SETTINGS: SystemSettings = {
  moderateThreshold: 120,
  highThreshold: 170,
  emailAlertsEnabled: true,
};
