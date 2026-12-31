import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  getCurrentUser,
  getStoredToken,
  loginUser,
  registerUser,
  setStoredToken,
} from "../services/api";

const AuthContext = createContext(null);

const DEMO_USERS = {
  patient: {
    id: "demo-patient",
    fullName: "Sarah Ahmed",
    email: "sarah.ahmed@example.com",
    role: "patient",
  },
  doctor: {
    id: "demo-doctor",
    fullName: "Dr. Ayesha Khan",
    email: "ayesha.khan@smartcare.example.com",
    role: "doctor",
    specialty: "Senior Cardiologist",
  },
  admin: {
    id: "demo-admin",
    fullName: "System Admin",
    email: "admin@smartcare.example.com",
    role: "admin",
  },
};

export function getDashboardPathForRole(role) {
  if (role === "doctor") return "/doctor";
  if (role === "admin") return "/admin";
  return "/patient";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [authMode, setAuthMode] = useState("none"); // "api" | "demo" | "none"
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const savedToken = getStoredToken();
      if (!savedToken) {
        if (active) setLoading(false);
        return;
      }

      try {
        const res = await getCurrentUser(savedToken);
        if (active && res.user) {
          setUser(res.user);
          setToken(savedToken);
          setAuthMode("api");
        }
      } catch {
        setStoredToken("");
        if (active) {
          setUser(null);
          setToken("");
          setAuthMode("none");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password, role, remember = true }) => {
    const res = await loginUser({ email, password, role });
    setStoredToken(res.token, remember);
    setToken(res.token);
    setUser(res.user);
    setAuthMode("api");
    return res.user;
  }, []);

  const register = useCallback(async (payload, remember = true) => {
    const res = await registerUser(payload);
    setStoredToken(res.token, remember);
    setToken(res.token);
    setUser(res.user);
    setAuthMode("api");
    return res.user;
  }, []);

  const enterDemoMode = useCallback((role = "patient") => {
    const demoUser = DEMO_USERS[role] || DEMO_USERS.patient;
    setStoredToken("");
    setToken("");
    setUser(demoUser);
    setAuthMode("demo");
    return demoUser;
  }, []);

  const logout = useCallback(() => {
    setStoredToken("");
    setToken("");
    setUser(null);
    setAuthMode("none");
  }, []);

  const value = {
    user,
    token,
    authMode,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    enterDemoMode,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
