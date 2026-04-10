import { SEED_AREAS, SEED_REQUESTS, SEED_SETTINGS, SEED_USERS } from "@/data/mockData";
import type {
  AccountRequest,
  AlertMessage,
  AreaRisk,
  SystemSettings,
  User,
  UserNotification,
} from "@/types/auth";

const KEY_USERS = "ecowatch_users";
const KEY_REQUESTS = "ecowatch_requests";
const KEY_AREAS = "ecowatch_areas";
const KEY_ALERTS = "ecowatch_alerts";
const KEY_ALERT_KEYS = "ecowatch_alert_keys";
const KEY_NOTIFICATIONS = "ecowatch_notifications";
const KEY_NOTIFICATION_KEYS = "ecowatch_notification_keys";
const KEY_SETTINGS = "ecowatch_settings";

function parseOrSeed<T>(key: string, seed: T): T {
  const value = localStorage.getItem(key);
  if (!value) {
    localStorage.setItem(key, JSON.stringify(seed));
    return seed;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    localStorage.setItem(key, JSON.stringify(seed));
    return seed;
  }
}

function normalizeAdminDefaults(users: User[]): User[] {
  return users.map((user) => {
    if (user.id !== "u-admin-1") {
      return user;
    }

    return {
      ...user,
      name: "Riazul Rocky",
      email: "riazulrocky@gmail.com",
      password: "Admin123",
    };
  });
}

function ensureUttaraAlertUsers(users: User[]): User[] {
  const nextUsers = [...users];

  const hasGeneralTarget = nextUsers.some(
    (user) => user.email.toLowerCase() === "mehedihasana25@gmail.com",
  );

  if (!hasGeneralTarget) {
    nextUsers.push({
      id: "u-general-uttara",
      name: "Mehedi Hasan",
      email: "mehedihasana25@gmail.com",
      password: "User@123",
      role: "general",
      approved: true,
      location: "Uttara",
      createdAt: new Date().toISOString(),
    });
  }

  const hasGovernmentTarget = nextUsers.some(
    (user) => user.email.toLowerCase() === "sheikhforid138@gmail.com",
  );

  if (!hasGovernmentTarget) {
    nextUsers.push({
      id: "u-gov-uttara",
      name: "Sheikh Forid",
      email: "sheikhforid138@gmail.com",
      password: "Gov@123",
      role: "government",
      approved: true,
      location: "Uttara",
      department: "Environmental Response Unit",
      designation: "Government Response Officer",
      createdAt: new Date().toISOString(),
    });
  }

  return nextUsers;
}

export const storage = {
  getUsers(): User[] {
    const seeded = parseOrSeed(KEY_USERS, SEED_USERS);
    const normalized = ensureUttaraAlertUsers(normalizeAdminDefaults(seeded));

    const changed = JSON.stringify(seeded) !== JSON.stringify(normalized);
    if (changed) {
      localStorage.setItem(KEY_USERS, JSON.stringify(normalized));
    }

    return normalized;
  },
  saveUsers(users: User[]): void {
    localStorage.setItem(KEY_USERS, JSON.stringify(users));
  },
  getRequests(): AccountRequest[] {
    return parseOrSeed(KEY_REQUESTS, SEED_REQUESTS);
  },
  saveRequests(requests: AccountRequest[]): void {
    localStorage.setItem(KEY_REQUESTS, JSON.stringify(requests));
  },
  getAreas(): AreaRisk[] {
    return parseOrSeed(KEY_AREAS, SEED_AREAS);
  },
  saveAreas(areas: AreaRisk[]): void {
    localStorage.setItem(KEY_AREAS, JSON.stringify(areas));
  },
  getAlerts(): AlertMessage[] {
    return parseOrSeed(KEY_ALERTS, [] as AlertMessage[]);
  },
  saveAlerts(alerts: AlertMessage[]): void {
    localStorage.setItem(KEY_ALERTS, JSON.stringify(alerts));
  },
  getAlertKeys(): string[] {
    return parseOrSeed(KEY_ALERT_KEYS, [] as string[]);
  },
  saveAlertKeys(keys: string[]): void {
    localStorage.setItem(KEY_ALERT_KEYS, JSON.stringify(keys));
  },
  getNotifications(): UserNotification[] {
    return parseOrSeed(KEY_NOTIFICATIONS, [] as UserNotification[]);
  },
  saveNotifications(notifications: UserNotification[]): void {
    localStorage.setItem(KEY_NOTIFICATIONS, JSON.stringify(notifications));
  },
  getNotificationKeys(): string[] {
    return parseOrSeed(KEY_NOTIFICATION_KEYS, [] as string[]);
  },
  saveNotificationKeys(keys: string[]): void {
    localStorage.setItem(KEY_NOTIFICATION_KEYS, JSON.stringify(keys));
  },
  getSettings(): SystemSettings {
    return parseOrSeed(KEY_SETTINGS, SEED_SETTINGS);
  },
  saveSettings(settings: SystemSettings): void {
    localStorage.setItem(KEY_SETTINGS, JSON.stringify(settings));
  },
};
