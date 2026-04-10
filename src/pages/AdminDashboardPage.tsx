import { useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";

function escapeCsv(value: string): string {
  const normalized = value.replace(/\r?\n|\r/g, " ");
  if (/[",]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function AdminDashboardPage() {
  const {
    users,
    requests,
    areas,
    settings,
    approveRequest,
    rejectRequest,
    deleteUser,
    updateAreaRisk,
    assignOfficerToArea,
    updateSettings,
    alerts,
    notifications,
    sendManualRiskEmails,
  } = useAuth();
  const [mailActionMessage, setMailActionMessage] = useState("");
  const [recipientFilter, setRecipientFilter] = useState("");
  const [riskFilter, setRiskFilter] = useState<"all" | "low" | "moderate" | "high">("all");
  const [dispatchFilter, setDispatchFilter] = useState<"all" | "automatic" | "manual">("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const governmentOfficers = useMemo(
    () => users.filter((user) => user.role === "government" && user.approved),
    [users],
  );

  const pendingGovernmentRequests = requests.filter(
    (request) => request.roleRequested === "government" && request.status === "pending",
  );

  const pendingAdminRequests = requests.filter(
    (request) => request.roleRequested === "admin" && request.status === "pending",
  );

  const analytics = {
    totalUsers: users.length,
    pendingRequests: requests.filter((req) => req.status === "pending").length,
    highRiskAreas: areas.filter((area) => area.riskLevel === "high").length,
    sentAlerts: alerts.length,
  };

  const mailLogs = useMemo(() => [...alerts].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)), [alerts]);
  const notificationLogs = useMemo(
    () => [...notifications].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [notifications],
  );

  const filteredMailLogs = useMemo(() => {
    return mailLogs.filter((log) => {
      const matchesRecipient =
        recipientFilter.trim() === "" ||
        log.recipientEmail.toLowerCase().includes(recipientFilter.toLowerCase().trim());

      const matchesRisk = riskFilter === "all" || log.riskLevel === riskFilter;
      const matchesDispatch = dispatchFilter === "all" || log.dispatchMode === dispatchFilter;

      const createdDate = new Date(log.createdAt);
      const fromBoundary = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
      const toBoundary = toDate ? new Date(`${toDate}T23:59:59`) : null;
      const matchesDateRange =
        (!fromBoundary || createdDate >= fromBoundary) && (!toBoundary || createdDate <= toBoundary);

      return matchesRecipient && matchesRisk && matchesDispatch && matchesDateRange;
    });
  }, [dispatchFilter, fromDate, mailLogs, recipientFilter, riskFilter, toDate]);

  async function handleManualSend() {
    const result = await sendManualRiskEmails();
    setMailActionMessage(result.message);
  }

  function exportMailLogsCsv() {
    if (filteredMailLogs.length === 0) {
      setMailActionMessage("No email records to export for current filters.");
      return;
    }

    const header = [
      "time",
      "dispatch",
      "recipientEmail",
      "location",
      "riskLevel",
      "severity",
      "delivered",
      "deliveryError",
      "message",
    ];
    const rows = filteredMailLogs.map((log) => [
      new Date(log.createdAt).toISOString(),
      log.dispatchMode,
      log.recipientEmail,
      log.areaName,
      log.riskLevel,
      log.severity,
      String(log.delivered),
      log.deliveryError ?? "",
      log.message,
    ]);

    const csvText = [
      header.join(","),
      ...rows.map((row) => row.map((item) => escapeCsv(String(item))).join(",")),
    ].join("\n");

    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `risk-mail-logs-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setMailActionMessage(`CSV exported with ${filteredMailLogs.length} record(s).`);
  }

  return (
    <section className="panel">
      <h1>Admin Dashboard</h1>
      <p>
        Role permissions: full website control, account approvals, user management, environmental updates,
        thresholds, officer assignment, and analytics.
      </p>

      <div className="card-grid">
        <article className="card">
          <h2>System Analytics</h2>
          <p>Total users: {analytics.totalUsers}</p>
          <p>Pending requests: {analytics.pendingRequests}</p>
          <p>High-risk areas: {analytics.highRiskAreas}</p>
          <p>Total alert emails sent: {analytics.sentAlerts}</p>
        </article>

        <article className="card">
          <h2>Email and Threshold Settings</h2>
          <label>
            Moderate threshold
            <input
              type="number"
              value={settings.moderateThreshold}
              onChange={(event) =>
                updateSettings({ ...settings, moderateThreshold: Number(event.target.value) })
              }
            />
          </label>
          <label>
            High threshold
            <input
              type="number"
              value={settings.highThreshold}
              onChange={(event) => updateSettings({ ...settings, highThreshold: Number(event.target.value) })}
            />
          </label>
          <label className="inline">
            <input
              type="checkbox"
              checked={settings.emailAlertsEnabled}
              onChange={(event) =>
                updateSettings({ ...settings, emailAlertsEnabled: event.target.checked })
              }
            />
            Enable email alerts
          </label>
          <button type="button" onClick={handleManualSend}>
            Send Risk Area Mail Manually
          </button>
          {mailActionMessage ? <p className="status-message">{mailActionMessage}</p> : null}
        </article>
      </div>

      <section className="table-section">
        <h2>Email Dispatch Records (Admin View)</h2>
        <div className="card-grid">
          <article className="card">
            <h3>Filter Mail Logs</h3>
            <label>
              Recipient email
              <input
                type="text"
                value={recipientFilter}
                onChange={(event) => setRecipientFilter(event.target.value)}
                placeholder="e.g. mehedihasana25@gmail.com"
              />
            </label>
            <label>
              Risk level
              <select value={riskFilter} onChange={(event) => setRiskFilter(event.target.value as typeof riskFilter)}>
                <option value="all">All</option>
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
              </select>
            </label>
            <label>
              Dispatch mode
              <select
                value={dispatchFilter}
                onChange={(event) => setDispatchFilter(event.target.value as typeof dispatchFilter)}
              >
                <option value="all">All</option>
                <option value="automatic">Automatic</option>
                <option value="manual">Manual</option>
              </select>
            </label>
            <label>
              From date
              <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
            </label>
            <label>
              To date
              <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
            </label>
            <button type="button" onClick={exportMailLogsCsv}>
              Export Filtered Logs CSV
            </button>
          </article>
        </div>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Dispatch</th>
              <th>Recipient Email</th>
              <th>Location</th>
              <th>Risk</th>
              <th>Severity</th>
              <th>Delivered</th>
              <th>Error</th>
              <th>Message</th>
            </tr>
          </thead>
          <tbody>
            {filteredMailLogs.length === 0 ? (
              <tr>
                <td colSpan={9}>No email records yet.</td>
              </tr>
            ) : (
              filteredMailLogs.map((log) => (
                <tr key={log.id}>
                  <td>{new Date(log.createdAt).toLocaleString()}</td>
                  <td>{log.dispatchMode}</td>
                  <td>{log.recipientEmail}</td>
                  <td>{log.areaName}</td>
                  <td>{log.riskLevel}</td>
                  <td>{log.severity}</td>
                  <td>{log.delivered ? "Yes" : "No"}</td>
                  <td>{log.deliveryError ?? "-"}</td>
                  <td>{log.message}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className="table-section">
        <h2>Push Notification Records (Admin View)</h2>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Recipient Name</th>
              <th>Recipient Email</th>
              <th>Role</th>
              <th>Area</th>
              <th>Risk</th>
              <th>Delivery Type</th>
              <th>Message</th>
            </tr>
          </thead>
          <tbody>
            {notificationLogs.length === 0 ? (
              <tr>
                <td colSpan={8}>No notification records yet.</td>
              </tr>
            ) : (
              notificationLogs.map((log) => (
                <tr key={log.id}>
                  <td>{new Date(log.createdAt).toLocaleString()}</td>
                  <td>{log.recipientName}</td>
                  <td>{log.recipientEmail}</td>
                  <td>{log.recipientRole}</td>
                  <td>{log.areaName}</td>
                  <td>{log.riskLevel}</td>
                  <td>{log.deliveryType}</td>
                  <td>{log.message}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className="table-section">
        <h2>Approve Government Requests</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Designation</th>
              <th>Location</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {pendingGovernmentRequests.map((request) => (
              <tr key={request.id}>
                <td>{request.name}</td>
                <td>{request.email}</td>
                <td>{request.department}</td>
                <td>{request.designation}</td>
                <td>{request.location}</td>
                <td>
                  <button onClick={() => approveRequest(request.id)}>Approve</button>
                  <button className="danger" onClick={() => rejectRequest(request.id)}>
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="table-section">
        <h2>Approve Admin Requests</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Designation</th>
              <th>Reason</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {pendingAdminRequests.map((request) => (
              <tr key={request.id}>
                <td>{request.name}</td>
                <td>{request.email}</td>
                <td>{request.designation}</td>
                <td>{request.reason}</td>
                <td>
                  <button onClick={() => approveRequest(request.id)}>Approve</button>
                  <button className="danger" onClick={() => rejectRequest(request.id)}>
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="table-section">
        <h2>Manage Users</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Location</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.role}</td>
                <td>{user.location ?? "-"}</td>
                <td>
                  {user.role !== "admin" ? (
                    <button className="danger" onClick={() => deleteUser(user.id)}>
                      Remove
                    </button>
                  ) : (
                    "Protected"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="table-section">
        <h2>Edit Environmental Data and Assign Officers</h2>
        <table>
          <thead>
            <tr>
              <th>Area</th>
              <th>AQI</th>
              <th>Risk level</th>
              <th>Assigned officer</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {areas.map((area) => (
              <tr key={area.id}>
                <td>{area.name}</td>
                <td>
                  <input
                    type="number"
                    value={area.latestAqi}
                    onChange={(event) =>
                      updateAreaRisk(area.id, area.riskLevel, Number(event.target.value) || 0)
                    }
                  />
                </td>
                <td>
                  <select
                    value={area.riskLevel}
                    onChange={(event) =>
                      updateAreaRisk(area.id, event.target.value as typeof area.riskLevel, area.latestAqi)
                    }
                  >
                    <option value="low">Low</option>
                    <option value="moderate">Moderate</option>
                    <option value="high">High</option>
                  </select>
                </td>
                <td>
                  <select
                    value={area.assignedOfficerId ?? ""}
                    onChange={(event) => assignOfficerToArea(area.id, event.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {governmentOfficers.map((officer) => (
                      <option key={officer.id} value={officer.id}>
                        {officer.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td>{area.actionStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </section>
  );
}
