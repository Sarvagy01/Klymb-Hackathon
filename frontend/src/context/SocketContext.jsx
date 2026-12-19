import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import { notificationService } from "../services/notificationService";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const socketRef = useRef(null);

  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await notificationService.list();
      setNotifications(data.notifications || []);
      setUnreadCount(Number(data.unreadCount || 0));
    } catch {
      // Keep UI responsive if notification fetch fails transiently
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
      setConnected(false);
      setNotifications([]);
      setUnreadCount(0);
      return undefined;
    }

    refreshNotifications();

    const nextSocket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 8,
    });

    socketRef.current = nextSocket;
    setSocket(nextSocket);

    nextSocket.on("connect", () => setConnected(true));
    nextSocket.on("disconnect", () => setConnected(false));
    nextSocket.on("connect_error", () => setConnected(false));

    nextSocket.on("notification:new", (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((prev) => prev + 1);
      showToast({
        title: notif.title || "Queue Update",
        message: notif.message,
        type: notif.type === "called" ? "success" : "info",
      });
    });

    return () => {
      nextSocket.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnected(false);
    };
  }, [isAuthenticated, token, refreshNotifications, showToast]);

  const subscribeDepartment = useCallback((departmentId) => {
    if (!socketRef.current || !departmentId) return;
    socketRef.current.emit("dept:subscribe", Number(departmentId));
  }, []);

  const unsubscribeDepartment = useCallback((departmentId) => {
    if (!socketRef.current || !departmentId) return;
    socketRef.current.emit("dept:unsubscribe", Number(departmentId));
  }, []);

  const markRead = useCallback(async (id) => {
    await notificationService.markRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    await notificationService.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    setUnreadCount(0);
  }, []);

  const value = useMemo(
    () => ({
      socket,
      connected,
      notifications,
      unreadCount,
      refreshNotifications,
      subscribeDepartment,
      unsubscribeDepartment,
      markRead,
      markAllRead,
    }),
    [
      socket,
      connected,
      notifications,
      unreadCount,
      refreshNotifications,
      subscribeDepartment,
      unsubscribeDepartment,
      markRead,
      markAllRead,
    ]
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
