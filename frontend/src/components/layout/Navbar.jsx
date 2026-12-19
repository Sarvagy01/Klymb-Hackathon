import { useNavigate } from "react-router-dom";
import { Bell, Menu, UserCircle2 } from "lucide-react";
import ThemeSwitcher from "./ThemeSwitcher";
import { useSocket } from "../../context/SocketContext";

export default function Navbar({
  title = "Dashboard",
  subtitle,
  onMenuClick,
  user,
  unreadCount,
  onNotificationClick,
  rightSlot,
}) {
  const navigate = useNavigate();
  const socketCtx = useSocket();
  const effectiveUnread =
    unreadCount !== undefined ? unreadCount : socketCtx?.unreadCount || 0;
  const isLive = Boolean(socketCtx?.connected);

  const handleBellClick = () => {
    if (onNotificationClick) {
      onNotificationClick();
    } else {
      navigate("/notifications");
    }
  };
  return (
    <header className="sticky top-0 z-20 h-16 bg-surface/90 backdrop-blur-md border-b border-subtle px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-subtle bg-surface text-muted hover:text-main hover:bg-surface-muted transition"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold text-main truncate tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden sm:block text-xs text-muted truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {rightSlot}
        <ThemeSwitcher />

        <button
          type="button"
          onClick={handleBellClick}
          aria-label="Notifications"
          className="relative h-9 w-9 inline-flex items-center justify-center rounded-lg border border-subtle bg-surface text-muted hover:text-main hover:bg-surface-muted transition"
        >
          <Bell className="h-4 w-4" />
          {effectiveUnread > 0 && (
            <span className="absolute -top-1 -right-1 h-4 min-w-[1rem] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
              {effectiveUnread > 9 ? "9+" : effectiveUnread}
            </span>
          )}
        </button>

        {user && (
          <span
            title={isLive ? "Live updates connected" : "Reconnecting..."}
            className={`hidden md:inline-block h-2.5 w-2.5 rounded-full ${
              isLive ? "bg-emerald-500" : "bg-amber-400 animate-pulse"
            }`}
          />
        )}

        <div className="hidden sm:flex items-center gap-2 pl-2 ml-1 border-l border-subtle">
          <UserCircle2 className="h-7 w-7 text-primary shrink-0" />
          <div className="leading-tight">
            <p className="text-xs font-semibold text-main truncate max-w-[120px]">
              {user?.fullName || "Guest Preview"}
            </p>
            <p className="text-[11px] text-muted capitalize">
              {user?.role || "Phase 2 UI"}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
