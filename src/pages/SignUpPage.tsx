import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

type SignUpMode = "general" | "government";

export function SignUpPage() {
  const { registerGeneral, requestGovernment } = useAuth();
  const [mode, setMode] = useState<SignUpMode>("general");
  const [message, setMessage] = useState("");

  const [general, setGeneral] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    location: "",
  });

  const [government, setGovernment] = useState({
    name: "",
    email: "",
    password: "",
    department: "",
    designation: "",
    location: "",
  });

  function submitGeneral(event: FormEvent) {
    event.preventDefault();

    if (general.password !== general.confirmPassword) {
      setMessage("Password and confirm password must match.");
      return;
    }

    const result = registerGeneral({
      name: general.name,
      email: general.email,
      password: general.password,
      location: general.location,
    });
    setMessage(result.message);
  }

  function submitGovernment(event: FormEvent) {
    event.preventDefault();
    const result = requestGovernment(government);
    setMessage(result.message);
  }

  return (
    <section className="panel auth-panel signup-panel">
      <div className="hero-chip">Role Based Onboarding</div>
      <h1>Create EcoWatch Account</h1>
      <p>
        Public signup supports General and Government requests only. Admin signup is strictly unavailable
        here.
      </p>

      <div className="tabs">
        <button
          type="button"
          className={mode === "general" ? "active" : ""}
          onClick={() => setMode("general")}
        >
          General Account
        </button>
        <button
          type="button"
          className={mode === "government" ? "active" : ""}
          onClick={() => setMode("government")}
        >
          Government Request
        </button>
      </div>

      {mode === "general" ? (
        <form onSubmit={submitGeneral} className="form-grid">
          <label>
            Full name
            <input
              value={general.name}
              onChange={(e) => setGeneral((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={general.email}
              onChange={(e) => setGeneral((prev) => ({ ...prev, email: e.target.value }))}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={general.password}
              onChange={(e) => setGeneral((prev) => ({ ...prev, password: e.target.value }))}
              required
            />
          </label>
          <label>
            Confirm password
            <input
              type="password"
              value={general.confirmPassword}
              onChange={(e) => setGeneral((prev) => ({ ...prev, confirmPassword: e.target.value }))}
              required
            />
          </label>
          <label>
            Location (required)
            <input
              value={general.location}
              onChange={(e) => setGeneral((prev) => ({ ...prev, location: e.target.value }))}
              required
            />
          </label>
          <button type="submit">Create General Account</button>
        </form>
      ) : (
        <form onSubmit={submitGovernment} className="form-grid">
          <label>
            Full name
            <input
              value={government.name}
              onChange={(e) => setGovernment((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </label>
          <label>
            Official email
            <input
              type="email"
              value={government.email}
              onChange={(e) => setGovernment((prev) => ({ ...prev, email: e.target.value }))}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={government.password}
              onChange={(e) => setGovernment((prev) => ({ ...prev, password: e.target.value }))}
              required
            />
          </label>
          <label>
            Department
            <input
              value={government.department}
              onChange={(e) => setGovernment((prev) => ({ ...prev, department: e.target.value }))}
              required
            />
          </label>
          <label>
            Designation
            <input
              value={government.designation}
              onChange={(e) => setGovernment((prev) => ({ ...prev, designation: e.target.value }))}
              required
            />
          </label>
          <label>
            Assigned location
            <input
              value={government.location}
              onChange={(e) => setGovernment((prev) => ({ ...prev, location: e.target.value }))}
              required
            />
          </label>
          <button type="submit">Submit Government Request</button>
        </form>
      )}

      {message && <p className="status-message">{message}</p>}
      <p>
        Already have an account? <Link to="/signin">Sign in</Link>
      </p>
    </section>
  );
}
