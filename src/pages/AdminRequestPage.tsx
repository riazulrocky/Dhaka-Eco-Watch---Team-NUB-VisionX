import { FormEvent, useState } from "react";
import { useAuth } from "@/context/AuthContext";

export function AdminRequestPage() {
  const { requestAdminAccess } = useAuth();
  const [payload, setPayload] = useState({
    name: "",
    email: "",
    designation: "",
    reason: "",
  });
  const [message, setMessage] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = requestAdminAccess(payload);
    setMessage(result.message);
  }

  return (
    <section className="panel auth-panel">
      <h1>Admin Access Request (Admin-only)</h1>
      <p>Only logged-in admins can submit and review these requests.</p>

      <form onSubmit={onSubmit} className="form-grid">
        <label>
          Name
          <input value={payload.name} onChange={(e) => setPayload((p) => ({ ...p, name: e.target.value }))} required />
        </label>
        <label>
          Official email
          <input
            type="email"
            value={payload.email}
            onChange={(e) => setPayload((p) => ({ ...p, email: e.target.value }))}
            required
          />
        </label>
        <label>
          Designation
          <input
            value={payload.designation}
            onChange={(e) => setPayload((p) => ({ ...p, designation: e.target.value }))}
            required
          />
        </label>
        <label>
          Reason for admin access
          <textarea
            value={payload.reason}
            onChange={(e) => setPayload((p) => ({ ...p, reason: e.target.value }))}
            required
          />
        </label>
        <button type="submit">Submit Request</button>
      </form>

      {message && <p className="status-message">{message}</p>}
    </section>
  );
}
