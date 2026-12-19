import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { TOKEN_STORAGE_KEY } from "../services/api";
import { authService } from "../services/authService";
import { useToast } from "./ToastContext";

const AuthContext = createContext(null);

export function getRoleHomePath(role) {
  switch (role) {
    case "patient":
      return "/patient";
    case "receptionist":
      return "/reception";
    case "doctor":
      return "/doctor";
    case "admin":
      return "/admin";
    default:
      return "/";
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
  const { showToast } = useToast();

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  // Restore session on page reload via GET /api/auth/me
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    authService
      .getMe()
      .then((fetchedUser) => {
        if (!cancelled) setUser(fetchedUser);
      })
      .catch(() => {
        if (!cancelled) clearSession();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, clearSession]);

  // Listen for 401 session-expired events from Axios interceptor
  useEffect(() => {
    const handleExpired = () => {
      clearSession();
      showToast({
        title: "Session expired",
        message: "Please sign in again to continue.",
        type: "warning",
      });
    };
    window.addEventListener("mediqueue:session-expired", handleExpired);
    return () => window.removeEventListener("mediqueue:session-expired", handleExpired);
  }, [clearSession, showToast]);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const data = await authService.register(payload);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const fetchedUser = await authService.getMe();
    setUser(fetchedUser);
    return fetchedUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
      refreshUser,
      getRoleHomePath,
    }),
    [user, token, loading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
