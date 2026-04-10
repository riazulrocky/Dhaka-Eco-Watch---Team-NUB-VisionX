import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="panel auth-panel">
      <h1>Page not found</h1>
      <p>The requested page does not exist.</p>
      <p>
        Return to <Link to="/dashboard">dashboard</Link>.
      </p>
    </section>
  );
}
