export async function registerNotificationServiceWorker(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  try {
    await navigator.serviceWorker.register("/notification-sw.js", { scope: "/" });
  } catch (error) {
    console.warn("Notification service worker registration failed:", error);
  }
}

export async function showPushLikeNotification(params: {
  title: string;
  body: string;
  tag: string;
}): Promise<void> {
  const { title, body, tag } = params;

  if (typeof window === "undefined" || !("Notification" in window)) {
    return;
  }

  if (Notification.permission !== "granted") {
    return;
  }

  if ("serviceWorker" in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(title, {
          body,
          tag,
          badge: "/globe.svg",
          icon: "/globe.svg",
        });
        return;
      }
    } catch (error) {
      console.warn("Service worker notification failed, falling back:", error);
    }
  }

  new Notification(title, { body, tag });
}
