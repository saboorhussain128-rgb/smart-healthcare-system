import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/HomePage";
import FindDoctorsPage from "./pages/FindDoctorsPage";
import HealthHubPage from "./pages/HealthHubPage";
import LoginPage from "./pages/LoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import SecurityCenterPage from "./pages/SecurityCenterPage";
import IntegrationsPage from "./pages/IntegrationsPage";
import AiHealthcarePage from "./pages/AiHealthcarePage";
import LiveCenterPage from "./pages/LiveCenterPage";
import MobileAppPage from "./pages/MobileAppPage";
import RegisterPage from "./pages/RegisterPage";
import PatientDashboard from "./pages/PatientDashboard";
import DoctorDashboard from "./pages/DoctorDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import NotFoundPage from "./pages/NotFoundPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/doctors" element={<FindDoctorsPage />} />
        <Route path="/hub" element={<HealthHubPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route
          path="/security"
          element={
            <ProtectedRoute allowedRoles={["patient", "doctor", "admin"]}>
              <SecurityCenterPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/integrations"
          element={
            <ProtectedRoute allowedRoles={["patient", "doctor", "admin"]}>
              <IntegrationsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/ai" element={<AiHealthcarePage />} />
        <Route path="/live" element={<LiveCenterPage />} />
        <Route path="/mobile" element={<MobileAppPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/patient"
          element={
            <ProtectedRoute allowedRoles={["patient", "admin"]}>
              <PatientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor"
          element={
            <ProtectedRoute allowedRoles={["doctor", "admin"]}>
              <DoctorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  );
}
