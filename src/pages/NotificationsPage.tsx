import { useMemo } from "react";
import { useAuth } from "@/context/AuthContext";

export function NotificationsPage() {
  const {
    currentUser,
    notifications,
    markNotificationRead,
    markAllMyNotificationsRead,
    browserNotificationPermission,
    requestBrowserNotificationPermission,
  } = useAuth();

  const myNotifications = useMemo(() => {
    if (!currentUser) {
      return [];
    }

    if (currentUser.role === "admin") {
      return [...notifications].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    }

    return [...notifications]
      .filter((item) => item.userId === currentUser.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [currentUser, notifications]);

  const unreadCount = myNotifications.filter((item) => !item.read).length;

  async function handleEnableBrowserNotifications() {
    await requestBrowserNotificationPermission();
  }

  return (
    <section className="panel">
      <h1>Notifications</h1>
      <p>Push-like risk notifications are shown here for accounts affected by area risk updates.</p>
      <p>
        Browser notification permission: <strong>{browserNotificationPermission}</strong>
      </p>
      <p>
        Unread: <strong>{unreadCount}</strong>
      </p>
      <button type="button" onClick={handleEnableBrowserNotifications}>
        Enable Browser Notifications
      </button>
      <button type="button" onClick={markAllMyNotificationsRead}>
        Mark All as Read
      </button>

      <div className="table-section">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Area</th>
              <th>Risk</th>
              <th>Recipient</th>
              <th>Role</th>
              <th>Message</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {myNotifications.length === 0 ? (
              <tr>
                <td colSpan={7}>No notifications available.</td>
              </tr>
            ) : (
              myNotifications.map((item) => (
                <tr key={item.id}>
                  <td>{new Date(item.createdAt).toLocaleString()}</td>
                  <td>{item.areaName}</td>
                  <td>{item.riskLevel}</td>
                  <td>{item.recipientEmail}</td>
                  <td>{item.recipientRole}</td>
                  <td>{item.message}</td>
                  <td>
                    {item.read ? (
                      "Read"
                    ) : (
                      <button type="button" onClick={() => markNotificationRead(item.id)}>
                        Mark as Read
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
