import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  createAdminRequest,
  createGeneralUser,
  createGovernmentRequest,
  findUserByCredentials,
} from "@/services/authService";
import { dispatchRiskEmails } from "@/services/alertService";
import { showPushLikeNotification } from "@/services/browserNotificationService";
import { dispatchRiskNotifications } from "@/services/notificationService";
import { storage } from "@/services/storage";
import type {
  AccountRequest,
  AlertMessage,
  AreaRisk,
  SystemSettings,
  User,
  UserNotification,
} from "@/types/auth";

type AuthContextValue = {
  currentUser: User | null;
  users: User[];
  requests: AccountRequest[];
  areas: AreaRisk[];
  alerts: AlertMessage[];
  notifications: UserNotification[];
  settings: SystemSettings;
  signIn: (email: string, password: string) => { ok: boolean; message: string };
  signOut: () => void;
  registerGeneral: (payload: {
    name: string;
    email: string;
    password: string;
    location: string;
  }) => { ok: boolean; message: string };
  requestGovernment: (payload: {
    name: string;
    email: string;
    password: string;
    department: string;
    designation: string;
    location: string;
  }) => { ok: boolean; message: string };
  requestAdminAccess: (payload: {
    name: string;
    email: string;
    designation: string;
    reason: string;
  }) => { ok: boolean; message: string };
  approveRequest: (requestId: string) => void;
  rejectRequest: (requestId: string) => void;
  deleteUser: (userId: string) => void;
  updateAreaRisk: (areaId: string, riskLevel: AreaRisk["riskLevel"], latestAqi: number) => void;
  assignOfficerToArea: (areaId: string, officerId: string) => void;
  updateAreaActionStatus: (areaId: string, status: AreaRisk["actionStatus"]) => void;
  updateSettings: (next: SystemSettings) => void;
  sendManualRiskEmails: () => Promise<{ ok: boolean; message: string; sent: number }>;
  markNotificationRead: (notificationId: string) => void;
  markAllMyNotificationsRead: () => void;
  browserNotificationPermission: NotificationPermission | "unsupported";
  requestBrowserNotificationPermission: () => Promise<{ ok: boolean; message: string }>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function duplicateEmailExists(users: User[], requests: AccountRequest[], email: string): boolean {
  const normalized = email.toLowerCase().trim();
  return (
    users.some((user) => user.email.toLowerCase() === normalized) ||
    requests.some((request) => request.email.toLowerCase() === normalized && request.status === "pending")
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>(() => storage.getUsers());
  const [requests, setRequests] = useState<AccountRequest[]>(() => storage.getRequests());
  const [areas, setAreas] = useState<AreaRisk[]>(() => storage.getAreas());
  const [alerts, setAlerts] = useState<AlertMessage[]>(() => storage.getAlerts());
  const [sentAlertKeys, setSentAlertKeys] = useState<string[]>(() => storage.getAlertKeys());
  const [notifications, setNotifications] = useState<UserNotification[]>(() => storage.getNotifications());
  const [sentNotificationKeys, setSentNotificationKeys] = useState<string[]>(() =>
    storage.getNotificationKeys(),
  );
  const [settings, setSettings] = useState<SystemSettings>(() => storage.getSettings());
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [browserNotificationPermission, setBrowserNotificationPermission] = useState<
    NotificationPermission | "unsupported"
  >(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported";
    }
    return Notification.permission;
  });
  const shownBrowserNotificationIds = useRef<Set<string>>(new Set());

  async function runRiskEmailDispatch(params: {
    area: AreaRisk;
    dispatchMode: "automatic" | "manual";
    forceSend?: boolean;
    timestamp?: string;
  }): Promise<{ sent: number; sentKeys: string[] }> {
    const timestamp = params.timestamp ?? new Date().toISOString();

    const { alerts: newAlerts, sentKeys } = await dispatchRiskEmails({
      area: params.area,
      users,
      sentKeys: sentAlertKeys,
      timestamp,
      dispatchMode: params.dispatchMode,
      forceSend: params.forceSend,
    });

    if (newAlerts.length > 0) {
      setAlerts((prev) => {
        const nextAlerts = [...newAlerts, ...prev];
        storage.saveAlerts(nextAlerts);
        return nextAlerts;
      });
    }

    setSentAlertKeys(sentKeys);
    storage.saveAlertKeys(sentKeys);

    return { sent: newAlerts.length, sentKeys };
  }

  function signIn(email: string, password: string) {
    const match = findUserByCredentials(users, email, password);
    if (!match) {
      return { ok: false, message: "Invalid credentials or account not approved." };
    }
    setCurrentUser(match);
    return { ok: true, message: `Signed in as ${match.role}.` };
  }

  function signOut() {
    setCurrentUser(null);
  }

  function registerGeneral(payload: {
    name: string;
    email: string;
    password: string;
    location: string;
  }) {
    if (duplicateEmailExists(users, requests, payload.email)) {
      return { ok: false, message: "Email already exists." };
    }

    const user = createGeneralUser(payload);
    const next = [...users, user];
    setUsers(next);
    storage.saveUsers(next);
    return { ok: true, message: "General account created. Please sign in." };
  }

  function requestGovernment(payload: {
    name: string;
    email: string;
    password: string;
    department: string;
    designation: string;
    location: string;
  }) {
    if (duplicateEmailExists(users, requests, payload.email)) {
      return { ok: false, message: "Email already exists." };
    }

    const request = createGovernmentRequest(payload);
    const next = [...requests, request];
    setRequests(next);
    storage.saveRequests(next);
    return { ok: true, message: "Government account request submitted for admin approval." };
  }

  function requestAdminAccess(payload: {
    name: string;
    email: string;
    designation: string;
    reason: string;
  }) {
    if (!currentUser || currentUser.role !== "admin") {
      return { ok: false, message: "Only logged-in admins can submit admin requests." };
    }

    if (duplicateEmailExists(users, requests, payload.email)) {
      return { ok: false, message: "Email already exists." };
    }

    const request = createAdminRequest(payload);
    const next = [...requests, request];
    setRequests(next);
    storage.saveRequests(next);
    return { ok: true, message: "Admin request submitted for review." };
  }

  function approveRequest(requestId: string) {
    const target = requests.find((item) => item.id === requestId && item.status === "pending");
    if (!target) {
      return;
    }

    const updatedRequests = requests.map((item) =>
      item.id === requestId ? { ...item, status: "approved" as const } : item,
    );
    setRequests(updatedRequests);
    storage.saveRequests(updatedRequests);

    const newUser: User = {
      id: crypto.randomUUID(),
      name: target.name,
      email: target.email,
      password: target.password ?? "Temp@123",
      role: target.roleRequested,
      approved: true,
      location: target.location,
      department: target.department,
      designation: target.designation,
      createdAt: new Date().toISOString(),
    };

    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    storage.saveUsers(updatedUsers);
  }

  function rejectRequest(requestId: string) {
    const updatedRequests = requests.map((item) =>
      item.id === requestId ? { ...item, status: "rejected" as const } : item,
    );
    setRequests(updatedRequests);
    storage.saveRequests(updatedRequests);
  }

  function deleteUser(userId: string) {
    if (currentUser?.id === userId) {
      return;
    }

    const updatedUsers = users.filter((user) => user.id !== userId);
    setUsers(updatedUsers);
    storage.saveUsers(updatedUsers);

    const updatedAreas = areas.map((area) =>
      area.assignedOfficerId === userId ? { ...area, assignedOfficerId: undefined } : area,
    );
    setAreas(updatedAreas);
    storage.saveAreas(updatedAreas);
  }

  function updateAreaRisk(areaId: string, riskLevel: AreaRisk["riskLevel"], latestAqi: number) {
    const now = new Date().toISOString();

    const updatedAreas = areas.map((area) =>
      area.id === areaId ? { ...area, riskLevel, latestAqi, updatedAt: now } : area,
    );

    setAreas(updatedAreas);
    storage.saveAreas(updatedAreas);

    if (!settings.emailAlertsEnabled) {
      return;
    }

    const updatedArea = updatedAreas.find((area) => area.id === areaId);
    if (!updatedArea) {
      return;
    }

    const {
      notifications: newNotifications,
      sentKeys: nextNotificationKeys,
    } = dispatchRiskNotifications({
      area: updatedArea,
      users,
      sentKeys: sentNotificationKeys,
      timestamp: now,
    });

    if (newNotifications.length > 0) {
      setNotifications((prev) => {
        const next = [...newNotifications, ...prev];
        storage.saveNotifications(next);
        return next;
      });
      setSentNotificationKeys(nextNotificationKeys);
      storage.saveNotificationKeys(nextNotificationKeys);
    }

    void runRiskEmailDispatch({ area: updatedArea, dispatchMode: "automatic", timestamp: now });
  }

  async function sendManualRiskEmails() {
    const riskAreas = areas.filter((area) => area.riskLevel === "moderate" || area.riskLevel === "high");
    if (riskAreas.length === 0) {
      return { ok: false, message: "No moderate/high risk areas found for manual dispatch.", sent: 0 };
    }

    let totalSent = 0;
    for (const area of riskAreas) {
      const result = await runRiskEmailDispatch({
        area,
        dispatchMode: "manual",
        forceSend: true,
      });
      totalSent += result.sent;
    }

    return {
      ok: totalSent > 0,
      message:
        totalSent > 0
          ? `Manual email sent successfully to ${totalSent} recipient(s) across ${riskAreas.length} risk area(s).`
          : "No eligible recipients found for manual send.",
      sent: totalSent,
    };
  }

  function assignOfficerToArea(areaId: string, officerId: string) {
    const updated = areas.map((area) =>
      area.id === areaId ? { ...area, assignedOfficerId: officerId || undefined } : area,
    );
    setAreas(updated);
    storage.saveAreas(updated);
  }

  function updateAreaActionStatus(areaId: string, status: AreaRisk["actionStatus"]) {
    const updated = areas.map((area) =>
      area.id === areaId ? { ...area, actionStatus: status, updatedAt: new Date().toISOString() } : area,
    );
    setAreas(updated);
    storage.saveAreas(updated);
  }

  function updateSettings(next: SystemSettings) {
    setSettings(next);
    storage.saveSettings(next);
  }

  function markNotificationRead(notificationId: string) {
    setNotifications((prev) => {
      const next = prev.map((item) =>
        item.id === notificationId ? { ...item, read: true } : item,
      );
      storage.saveNotifications(next);
      return next;
    });
  }

  function markAllMyNotificationsRead() {
    if (!currentUser) {
      return;
    }

    setNotifications((prev) => {
      const next = prev.map((item) =>
        item.userId === currentUser.id ? { ...item, read: true } : item,
      );
      storage.saveNotifications(next);
      return next;
    });
  }

  async function requestBrowserNotificationPermission() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setBrowserNotificationPermission("unsupported");
      return { ok: false, message: "Browser notifications are not supported in this environment." };
    }

    const permission = await Notification.requestPermission();
    setBrowserNotificationPermission(permission);

    if (permission === "granted") {
      return { ok: true, message: "Browser notification permission granted." };
    }

    return { ok: false, message: "Browser notification permission was not granted." };
  }

  useEffect(() => {
    if (!settings.emailAlertsEnabled) {
      return;
    }

    const intervalId = window.setInterval(() => {
      const riskAreas = areas.filter((area) => area.riskLevel === "moderate" || area.riskLevel === "high");
      riskAreas.forEach((area) => {
        void runRiskEmailDispatch({ area, dispatchMode: "automatic" });
      });
    }, 60 * 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [areas, sentAlertKeys, settings.emailAlertsEnabled, users]);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return;
    }

    if (browserNotificationPermission !== "granted") {
      return;
    }

    if (!currentUser || currentUser.role === "admin") {
      return;
    }

    const myNewNotifications = notifications.filter(
      (item) => item.userId === currentUser.id && !shownBrowserNotificationIds.current.has(item.id),
    );

    myNewNotifications.forEach((item) => {
      shownBrowserNotificationIds.current.add(item.id);
      void showPushLikeNotification({
        title: item.title,
        body: item.message,
        tag: `ecowatch-${item.id}`,
      });
    });
  }, [browserNotificationPermission, currentUser, notifications]);

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      users,
      requests,
      areas,
      alerts,
      notifications,
      settings,
      signIn,
      signOut,
      registerGeneral,
      requestGovernment,
      requestAdminAccess,
      approveRequest,
      rejectRequest,
      deleteUser,
      updateAreaRisk,
      assignOfficerToArea,
      updateAreaActionStatus,
      updateSettings,
      sendManualRiskEmails,
      markNotificationRead,
      markAllMyNotificationsRead,
      browserNotificationPermission,
      requestBrowserNotificationPermission,
    }),
    [
      currentUser,
      users,
      requests,
      areas,
      alerts,
      notifications,
      settings,
      browserNotificationPermission,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
