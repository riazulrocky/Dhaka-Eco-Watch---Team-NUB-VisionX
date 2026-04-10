import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export function AppShell() {
  const { currentUser, signOut, notifications } = useAuth();
  const navigate = useNavigate();

  const unreadCount = currentUser
    ? notifications.filter((item) => item.userId === currentUser.id && !item.read).length
    : 0;

  function handleSignOut() {
    signOut();
    navigate("/signin");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-wrap">
          <Link to="/dashboard" className="brand">
            Dhaka EcoWatch
          </Link>
          <span className="brand-tag">Urban Risk Intelligence</span>
        </div>

        {currentUser ? (
          <nav className="nav-actions">
            <span className="user-badge">{currentUser.role.toUpperCase()}</span>
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/notifications">Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}</NavLink>
            <NavLink to="/assistant">AI Assistant</NavLink>
            {currentUser.role === "government" && <NavLink to="/government">Government</NavLink>}
            {currentUser.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
            {currentUser.role === "admin" && <NavLink to="/admin/request-admin">Request Admin</NavLink>}
            <button type="button" onClick={handleSignOut}>
              Sign out
            </button>
          </nav>
        ) : (
          <nav className="nav-actions">
            <NavLink to="/signin">Sign in</NavLink>
            <NavLink to="/signup">Sign up</NavLink>
          </nav>
        )}
      </header>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
