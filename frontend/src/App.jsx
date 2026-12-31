import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

// Route-level code splitting & lazy loading (Phase 16)
const HomePage = lazy(() => import("./pages/HomePage"));
const FindDoctorsPage = lazy(() => import("./pages/FindDoctorsPage"));
const HealthHubPage = lazy(() => import("./pages/HealthHubPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const SecurityCenterPage = lazy(() => import("./pages/SecurityCenterPage"));
const IntegrationsPage = lazy(() => import("./pages/IntegrationsPage"));
const AiHealthcarePage = lazy(() => import("./pages/AiHealthcarePage"));
const LiveCenterPage = lazy(() => import("./pages/LiveCenterPage"));
const MobileAppPage = lazy(() => import("./pages/MobileAppPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const FeedbackLaunchPage = lazy(() => import("./pages/FeedbackLaunchPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const PatientDashboard = lazy(() => import("./pages/PatientDashboard"));
const DoctorDashboard = lazy(() => import("./pages/DoctorDashboard"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
      Loading SmartCare...
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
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
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/feedback" element={<FeedbackLaunchPage />} />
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
      </Suspense>
    </AuthProvider>
  );
}
