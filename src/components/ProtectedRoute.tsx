import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import type { Role } from "@/types/auth";

export function ProtectedRoute({ allowedRoles }: { allowedRoles: Role[] }) {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return <Navigate to="/signin" replace />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!currentUser.approved) {
    return <Navigate to="/signin" replace />;
  }

  return <Outlet />;
}
