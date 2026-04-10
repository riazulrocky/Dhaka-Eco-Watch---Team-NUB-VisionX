import { FormEvent, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export function SignInPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("riazulrocky@gmail.com");
  const [password, setPassword] = useState("Admin123");
  const [message, setMessage] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = signIn(email, password);
    setMessage(result.message);
    if (result.ok) {
      navigate("/dashboard");
    }
  }

  return (
    <section className="panel auth-panel signin-panel">
      <div className="hero-chip">Secure Access Portal</div>
      <h1>Sign in to Dhaka EcoWatch</h1>
      <p>Use your approved account credentials. Admin demo login is prefilled for quick testing.</p>
      <form onSubmit={onSubmit} className="form-grid">
        <label>
          Email
          <input value={email} type="email" onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input value={password} type="password" onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button type="submit">Sign in</button>
      </form>
      {message && <p className="status-message">{message}</p>}
      <p>
        Need an account? <Link to="/signup">Create one here</Link>
      </p>
    </section>
  );
}
