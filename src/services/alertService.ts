import type { AlertMessage, AreaRisk, User } from "@/types/auth";
import { sendEmailByApi } from "@/services/emailApi";

type DispatchResult = {
  alerts: AlertMessage[];
  sentKeys: string[];
};

export const AUTO_EMAIL_WINDOW_MINUTES = 5;

function recommendedActionsByRisk(risk: AreaRisk["riskLevel"]): string[] {
  if (risk === "moderate") {
    return [
      "Reduce prolonged outdoor exposure.",
      "Use masks in high traffic zones.",
      "Follow local drainage/flood advisories.",
    ];
  }

  if (risk === "high") {
    return [
      "Avoid unnecessary outdoor movement.",
      "Use protective masks and stay indoors where possible.",
      "Follow emergency guidance from local authorities immediately.",
    ];
  }

  return [];
}

function buildEmailBody(params: {
  areaName: string;
  riskLevel: AreaRisk["riskLevel"];
  recipientType: "general" | "government";
  timestamp: string;
}): string {
  const { areaName, riskLevel, recipientType, timestamp } = params;
  const actions = recommendedActionsByRisk(riskLevel)
    .map((item, index) => `${index + 1}. ${item}`)
    .join(" ");

  const warningMessage =
    riskLevel === "moderate"
      ? `Warning: Moderate environmental risk detected in ${areaName}.`
      : `URGENT: High environmental risk detected in ${areaName}.`;

  const audienceMessage =
    recipientType === "general"
      ? "This alert is for residents subscribed to area risk notifications."
      : "This alert is for assigned government response officers.";

  return `${warningMessage} Location: ${areaName}. Risk Level: ${riskLevel.toUpperCase()}. ${audienceMessage} Recommended actions: ${actions} Timestamp: ${timestamp}`;
}

function getTimeWindowKey(timestamp: string): string {
  const millis = new Date(timestamp).getTime();
  const windowMs = AUTO_EMAIL_WINDOW_MINUTES * 60 * 1000;
  return String(Math.floor(millis / windowMs));
}

export async function dispatchRiskEmails(params: {
  area: AreaRisk;
  users: User[];
  sentKeys: string[];
  timestamp: string;
  dispatchMode?: "automatic" | "manual";
  forceSend?: boolean;
}): Promise<DispatchResult> {
  const {
    area,
    users,
    sentKeys,
    timestamp,
    dispatchMode = "automatic",
    forceSend = false,
  } = params;

  if (area.riskLevel !== "moderate" && area.riskLevel !== "high") {
    return { alerts: [], sentKeys };
  }

  const severity: AlertMessage["severity"] = area.riskLevel === "high" ? "urgent" : "warning";

  const sent = new Set(sentKeys);
  const alerts: AlertMessage[] = [];

  const recipients: Array<{ user: User; recipientType: "general" | "government" }> = [];

  users.forEach((user) => {
    if (!user.approved) {
      return;
    }

    const isGeneralAtArea = user.role === "general" && user.location === area.name;
    const isGovernmentAtArea = user.role === "government" && user.location === area.name;
    const isAssignedOfficer = user.role === "government" && user.id === area.assignedOfficerId;

    if (isGeneralAtArea) {
      recipients.push({ user, recipientType: "general" });
    } else if (area.riskLevel === "high" && (isGovernmentAtArea || isAssignedOfficer)) {
      recipients.push({ user, recipientType: "government" });
    }
  });

  for (const { user, recipientType } of recipients) {
    const key =
      dispatchMode === "automatic"
        ? `${area.id}:${area.riskLevel}:${user.email.toLowerCase()}:${getTimeWindowKey(timestamp)}`
        : `${area.id}:manual:${area.riskLevel}:${user.email.toLowerCase()}:${timestamp}`;

    if (!forceSend && sent.has(key)) {
      continue;
    }

    const body = buildEmailBody({
      areaName: area.name,
      riskLevel: area.riskLevel,
      recipientType,
      timestamp,
    });

    const subject =
      area.riskLevel === "high"
        ? `URGENT EcoWatch Alert - ${area.name}`
        : `EcoWatch Warning - ${area.name}`;

    const deliveryResult = await sendEmailByApi({
      to: user.email,
      subject,
      text: body,
    });

    if (!deliveryResult.ok && dispatchMode === "automatic" && !forceSend) {
      continue;
    }

    if (dispatchMode === "automatic") {
      sent.add(key);
    }

    alerts.push({
      id: crypto.randomUUID(),
      userId: user.id,
      recipientEmail: user.email,
      areaName: area.name,
      riskLevel: area.riskLevel,
      severity,
      dispatchMode,
      delivered: deliveryResult.ok,
      deliveryError: deliveryResult.ok ? undefined : deliveryResult.message,
      message: body,
      createdAt: timestamp,
    });
  }

  return { alerts, sentKeys: [...sent] };
}
