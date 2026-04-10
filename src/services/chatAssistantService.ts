import type { AlertMessage, AreaRisk, Role, SystemSettings, User, UserNotification } from "@/types/auth";

export type AssistantCitation = {
  label: string;
  path: string;
};

export type AssistantMessage = {
  id: string;
  sender: "user" | "assistant";
  text: string;
  createdAt: string;
  source?: "remote-ai" | "local-fallback";
  citations?: AssistantCitation[];
};

export type AssistantResponse = {
  text: string;
  source: "remote-ai" | "local-fallback";
  citations: AssistantCitation[];
};

type AssistantContext = {
  role: Role;
  areas: AreaRisk[];
  alerts: AlertMessage[];
  notifications: UserNotification[];
  settings: SystemSettings;
  users: User[];
  pendingRequests: number;
};

function historyKey(userId: string): string {
  return `ecowatch_chat_history_${userId}`;
}

function citationsForQuestion(question: string): AssistantCitation[] {
  const q = question.toLowerCase();
  const base: AssistantCitation[] = [{ label: "Routing", path: "src/App.tsx" }];

  if (q.includes("email") || q.includes("alert") || q.includes("mail")) {
    return [
      { label: "Alert Engine", path: "src/services/alertService.ts" },
      { label: "Mail API Client", path: "src/services/emailApi.ts" },
      { label: "Mail Server", path: "server/mail-server.cjs" },
    ];
  }

  if (q.includes("notification") || q.includes("push")) {
    return [
      { label: "Notification Service", path: "src/services/notificationService.ts" },
      { label: "Notifications Page", path: "src/pages/NotificationsPage.tsx" },
      { label: "Service Worker", path: "public/notification-sw.js" },
    ];
  }

  if (q.includes("role") || q.includes("permission") || q.includes("auth") || q.includes("signup")) {
    return [
      { label: "Auth Context", path: "src/context/AuthContext.tsx" },
      { label: "Route Guard", path: "src/components/ProtectedRoute.tsx" },
      { label: "Sign Up", path: "src/pages/SignUpPage.tsx" },
    ];
  }

  if (q.includes("dashboard") || q.includes("risk") || q.includes("aqi")) {
    return [
      { label: "Unified Dashboard", path: "src/pages/DashboardPage.tsx" },
      { label: "Admin Dashboard", path: "src/pages/AdminDashboardPage.tsx" },
      { label: "Seed Area Data", path: "src/data/mockData.ts" },
    ];
  }

  if (q.includes("run") || q.includes("build") || q.includes("command") || q.includes("setup")) {
    return [
      { label: "Project Scripts", path: "package.json" },
      { label: "Environment Example", path: ".env.example" },
      { label: "Project Guide", path: "README.md" },
    ];
  }

  return base;
}

function roleHint(role: Role): string {
  if (role === "admin") {
    return "Admin view: focus on approvals, area risk controls, and operational logs.";
  }
  if (role === "government") {
    return "Government view: focus on assigned areas, field action status, and urgent risk response.";
  }
  return "General view: focus on personal safety guidance, alerts, and notifications.";
}

export function loadAssistantHistory(userId: string): AssistantMessage[] {
  try {
    const raw = localStorage.getItem(historyKey(userId));
    if (!raw) {
      return [];
    }
    return JSON.parse(raw) as AssistantMessage[];
  } catch {
    return [];
  }
}

export function saveAssistantHistory(userId: string, messages: AssistantMessage[]): void {
  localStorage.setItem(historyKey(userId), JSON.stringify(messages));
}

export function clearAssistantHistory(userId: string): void {
  localStorage.removeItem(historyKey(userId));
}

function topRiskAreas(areas: AreaRisk[]): AreaRisk[] {
  const weight: Record<AreaRisk["riskLevel"], number> = { low: 1, moderate: 2, high: 3 };
  return [...areas]
    .sort((a, b) => {
      if (weight[a.riskLevel] !== weight[b.riskLevel]) {
        return weight[b.riskLevel] - weight[a.riskLevel];
      }
      return b.latestAqi - a.latestAqi;
    })
    .slice(0, 3);
}

function latestAreaUpdate(areas: AreaRisk[]): string {
  const latest = [...areas].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0];
  if (!latest) {
    return "No area updates yet.";
  }
  return `${latest.name} (${latest.riskLevel}, AQI ${latest.latestAqi}) at ${new Date(latest.updatedAt).toLocaleString()}.`;
}

function composeProjectStatus(context: AssistantContext): string {
  const high = context.areas.filter((area) => area.riskLevel === "high").length;
  const moderate = context.areas.filter((area) => area.riskLevel === "moderate").length;
  const low = context.areas.filter((area) => area.riskLevel === "low").length;

  return [
    `Live status: ${high} high-risk, ${moderate} moderate-risk, ${low} low-risk areas.`,
    `Email alerts logged: ${context.alerts.length}.`,
    `Push-like notifications logged: ${context.notifications.length}.`,
    `Pending account requests: ${context.pendingRequests}.`,
    `Latest update: ${latestAreaUpdate(context.areas)}`,
  ].join(" ");
}

function environmentGuidance(question: string, context: AssistantContext): string | null {
  const q = question.toLowerCase();

  if (q.includes("aqi") || q.includes("air quality") || q.includes("pollution")) {
    const top = topRiskAreas(context.areas)
      .map((area) => `${area.name} (${area.riskLevel}, AQI ${area.latestAqi})`)
      .join(", ");

    return `AQI quick guide: 0-50 good, 51-100 acceptable, 101-150 unhealthy for sensitive groups, 151+ unhealthy. Current top risk areas: ${top}. For moderate risk, reduce outdoor exposure and wear masks. For high risk, avoid unnecessary outdoor movement and follow emergency advisories.`;
  }

  if (q.includes("water") || q.includes("flood") || q.includes("waterlogging") || q.includes("rain")) {
    return "For waterlogging risk, prioritize drain hotspots, avoid low-lying routes during heavy rain, keep emergency transport paths clear, and report blocked drainage fast. In EcoWatch, focus first on areas marked high risk and in-progress action status.";
  }

  if (q.includes("waste") || q.includes("garbage")) {
    return "Waste hotspot response plan: identify recurring overflow points, increase pickup frequency in high-risk zones, enforce temporary containment, and monitor AQI + drainage impact together because unmanaged waste often worsens both.";
  }

  return null;
}

function projectQa(question: string, context: AssistantContext): string | null {
  const q = question.toLowerCase();

  if (q.includes("login") || q.includes("sign in") || q.includes("credential") || q.includes("admin")) {
    return "Default admin sign-in is riazulrocky@gmail.com / Admin123. General and government accounts can sign up from the public form, while admin requests are created only from the admin-only request page.";
  }

  if (q.includes("email") || q.includes("mail") || q.includes("alert")) {
    return `Email alert flow: automatic dispatch runs for moderate/high risk updates, and admin can trigger manual sends from Admin Dashboard. Email engine respects duplicate prevention windows in automatic mode. Email enabled: ${context.settings.emailAlertsEnabled ? "Yes" : "No"}.`;
  }

  if (q.includes("notification") || q.includes("push")) {
    return "Notifications are available to all signed-in users. End-users see their own push-like risk notifications in the Notifications page; admin can also review notification dispatch records with timestamp from the Admin Dashboard.";
  }

  if (q.includes("role") || q.includes("permission") || q.includes("access")) {
    return `Role model: general users access dashboard + notifications, government users additionally access government action dashboard, and admins have full controls including approvals, risk updates, assignments, and system settings. You are currently signed in as ${context.role}.`;
  }

  if (q.includes("run") || q.includes("start") || q.includes("build") || q.includes("command")) {
    return "Run commands: npm install, then npm run dev:all for app + mail server, or npm run dev for frontend only. Use npm run build for production build and npm run preview to preview build output.";
  }

  if (q.includes("api") || q.includes("backend") || q.includes("server")) {
    return "Backend API is used for email dispatch at /api/send-email through the local Express mail server. Frontend calls this endpoint via fetch, and Vite proxy forwards /api to the mail server port.";
  }

  if (q.includes("summary") || q.includes("status") || q.includes("overview")) {
    return composeProjectStatus(context);
  }

  return null;
}

export function buildAssistantReply(question: string, context: AssistantContext): string {
  return buildAssistantResponse(question, context).text;
}

export function buildAssistantResponse(question: string, context: AssistantContext): AssistantResponse {
  const cleanQuestion = question.trim();
  const citations = citationsForQuestion(cleanQuestion);

  if (!cleanQuestion) {
    return {
      text: "Ask me anything about environmental risk insights, dashboard usage, role permissions, alerts, or project setup.",
      source: "local-fallback",
      citations,
    };
  }

  const projectAnswer = projectQa(cleanQuestion, context);
  if (projectAnswer) {
    return {
      text: `${roleHint(context.role)} ${projectAnswer}`,
      source: "local-fallback",
      citations,
    };
  }

  const envAnswer = environmentGuidance(cleanQuestion, context);
  if (envAnswer) {
    return {
      text: `${roleHint(context.role)} ${envAnswer}`,
      source: "local-fallback",
      citations,
    };
  }

  const top = topRiskAreas(context.areas)
    .map((area) => `${area.name} (${area.riskLevel}, AQI ${area.latestAqi})`)
    .join(", ");

  return {
    text: [
      roleHint(context.role),
      "I can help with environment and project-specific questions.",
      `Current top risk areas: ${top}.`,
      "Try asking: 'What is the current risk summary?', 'How do email alerts work?', 'How can government users update actions?', or 'What should citizens do for high AQI?'.",
    ].join(" "),
    source: "local-fallback",
    citations,
  };
}

export function createAssistantMessage(
  sender: AssistantMessage["sender"],
  text: string,
  options?: { source?: AssistantMessage["source"]; citations?: AssistantCitation[] },
): AssistantMessage {
  return {
    id: crypto.randomUUID(),
    sender,
    text,
    createdAt: new Date().toISOString(),
    source: options?.source,
    citations: options?.citations,
  };
}
