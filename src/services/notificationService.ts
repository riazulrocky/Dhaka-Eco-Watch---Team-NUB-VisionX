import type { AreaRisk, User, UserNotification } from "@/types/auth";

type NotificationDispatchResult = {
  notifications: UserNotification[];
  sentKeys: string[];
};

function severityText(risk: AreaRisk["riskLevel"]): "High" | "Moderate" {
  return risk === "high" ? "High" : "Moderate";
}

export function dispatchRiskNotifications(params: {
  area: AreaRisk;
  users: User[];
  sentKeys: string[];
  timestamp: string;
}): NotificationDispatchResult {
  const { area, users, sentKeys, timestamp } = params;

  if (area.riskLevel !== "moderate" && area.riskLevel !== "high") {
    return { notifications: [], sentKeys };
  }

  const sent = new Set(sentKeys);
  const recipients = new Map<string, User>();

  users.forEach((user) => {
    if (!user.approved) {
      return;
    }

    const isGeneralAtRiskLocation = user.role === "general" && user.location === area.name;
    const isGovernmentAtRiskLocation = user.role === "government" && user.location === area.name;
    const isAssignedOfficer = user.role === "government" && user.id === area.assignedOfficerId;

    if (isGeneralAtRiskLocation || isGovernmentAtRiskLocation || isAssignedOfficer) {
      recipients.set(user.id, user);
    }
  });

  const notifications: UserNotification[] = [];

  recipients.forEach((user) => {
    const key = `${area.id}:${area.riskLevel}:${user.id}`;
    if (sent.has(key)) {
      return;
    }

    sent.add(key);

    const level = severityText(area.riskLevel);
    notifications.push({
      id: crypto.randomUUID(),
      userId: user.id,
      recipientName: user.name,
      recipientEmail: user.email,
      recipientRole: user.role,
      areaName: area.name,
      riskLevel: area.riskLevel,
      title: `${level} Risk Alert - ${area.name}`,
      message:
        area.riskLevel === "high"
          ? `URGENT: ${area.name} has reached high risk. Follow emergency guidance and avoid unsafe routes.`
          : `${area.name} is now at moderate risk. Please follow preventive guidance and monitor updates.`,
      createdAt: timestamp,
      read: false,
      deliveryType: "push-like",
    });
  });

  return { notifications, sentKeys: [...sent] };
}
