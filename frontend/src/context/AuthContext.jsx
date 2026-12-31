import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  getCurrentUser,
  getStoredToken,
  loginUser,
  registerUser,
  setStoredToken,
} from "../services/api";
import {
  clearLocalSession,
  getLocalSession,
  loginLocalAccount,
  registerLocalAccount,
} from "../services/localStore";

const AuthContext = createContext(null);

const DEMO_USERS = {
  patient: {
    _id: "demo-patient",
    fullName: "Sarah Ahmed",
    email: "sarah.ahmed@example.com",
    role: "patient",
  },
  doctor: {
    _id: "demo-doctor",
    fullName: "Dr. Ayesha Khan",
    email: "ayesha.khan@smartcare.example.com",
    role: "doctor",
    specialty: "Cardiology",
  },
  admin: {
    _id: "demo-admin",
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
  const [authMode, setAuthMode] = useState("none"); // "api" | "local" | "demo" | "none"
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const savedToken = getStoredToken();
      if (savedToken) {
        try {
          const res = await getCurrentUser(savedToken);
          if (active && res.user) {
            setUser(res.user);
            setToken(savedToken);
            setAuthMode("api");
            setLoading(false);
            return;
          }
        } catch {
          setStoredToken("");
        }
      }

      // Restore local browser account session (GitHub Pages / offline mode)
      const localUser = getLocalSession();
      if (active && localUser) {
        setUser(localUser);
        setToken("");
        setAuthMode("local");
      } else if (active) {
        setUser(null);
        setToken("");
        setAuthMode("none");
      }

      if (active) setLoading(false);
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password, role, totpCode, backupCode, remember = true }) => {
    try {
      const res = await loginUser({ email, password, role, totpCode, backupCode });
      if (res.requiresTwoFactor) {
        return { requiresTwoFactor: true, message: res.message };
      }
      clearLocalSession();
      setStoredToken(res.token, remember);
      setToken(res.token);
      setUser(res.user);
      setAuthMode("api");
      return { user: res.user, mode: "api" };
    } catch (err) {
      if (!err.isNetworkError) throw err;
      // Backend unreachable (e.g. GitHub Pages) -> authenticate against local browser store
      const localUser = await loginLocalAccount({ email, password, role });
      setStoredToken("");
      setToken("");
      setUser(localUser);
      setAuthMode("local");
      return { user: localUser, mode: "local" };
    }
  }, []);

  const register = useCallback(async (payload, remember = true) => {
    try {
      const res = await registerUser(payload);
      clearLocalSession();
      setStoredToken(res.token, remember);
      setToken(res.token);
      setUser(res.user);
      setAuthMode("api");
      return { user: res.user, mode: "api" };
    } catch (err) {
      if (!err.isNetworkError) throw err;
      // Backend unreachable (e.g. GitHub Pages) -> save account in local browser store
      const localUser = await registerLocalAccount(payload);
      setStoredToken("");
      setToken("");
      setUser(localUser);
      setAuthMode("local");
      return { user: localUser, mode: "local" };
    }
  }, []);

  const enterDemoMode = useCallback((role = "patient") => {
    const demoUser = DEMO_USERS[role] || DEMO_USERS.patient;
    setStoredToken("");
    clearLocalSession();
    setToken("");
    setUser(demoUser);
    setAuthMode("demo");
    return demoUser;
  }, []);

  const logout = useCallback(() => {
    setStoredToken("");
    clearLocalSession();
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
