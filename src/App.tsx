import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { AdminDashboardPage } from "@/pages/AdminDashboardPage";
import { AdminRequestPage } from "@/pages/AdminRequestPage";
import { AssistantPage } from "@/pages/AssistantPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { GovernmentDashboardPage } from "@/pages/GovernmentDashboardPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { NotificationsPage } from "@/pages/NotificationsPage";
import { SignInPage } from "@/pages/SignInPage";
import { SignUpPage } from "@/pages/SignUpPage";

function HomeRedirect() {
  const { currentUser } = useAuth();
  if (!currentUser) {
    return <Navigate to="/signin" replace />;
  }
  return <Navigate to="/dashboard" replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<AppShell />}>
        <Route index element={<HomeRedirect />} />
        <Route path="signup" element={<SignUpPage />} />
        <Route path="signin" element={<SignInPage />} />

        <Route element={<ProtectedRoute allowedRoles={["general", "government", "admin"]} />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="assistant" element={<AssistantPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["government", "admin"]} />}>
          <Route path="government" element={<GovernmentDashboardPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="admin" element={<AdminDashboardPage />} />
          <Route path="admin/request-admin" element={<AdminRequestPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
