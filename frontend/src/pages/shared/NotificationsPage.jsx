import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, CheckCheck, RefreshCw } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
} from "../../components/ui";
import { getRoleHomePath, useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { formatDateTime } from "../../utils/formatters";

const TYPE_META = {
  called: { label: "Token Called", variant: "success" },
  queue_update: { label: "Queue Update", variant: "primary" },
  warning: { label: "Alert", variant: "warning" },
  system: { label: "System", variant: "info" },
  info: { label: "Info", variant: "neutral" },
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const socketCtx = useSocket();

  const notifications = socketCtx?.notifications || [];
  const unreadCount = socketCtx?.unreadCount || 0;

  const homePath = getRoleHomePath(user?.role);

  return (
    <DashboardLayout
      navItems={[
        { to: homePath, label: "Back to Dashboard", icon: ArrowLeft, end: true },
        { to: "/notifications", label: "Notifications", icon: Bell, badge: unreadCount || undefined },
      ]}
      title="Notifications"
      subtitle="Persisted in MySQL — stays available after page refresh"
      user={user}
      rightSlot={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            leftIcon={RefreshCw}
            onClick={() => socketCtx?.refreshNotifications()}
          >
            Refresh
          </Button>
          {unreadCount > 0 && (
            <Button
              size="sm"
              leftIcon={CheckCheck}
              onClick={() => socketCtx?.markAllRead()}
            >
              Mark All Read
            </Button>
          )}
        </div>
      }
    >
      <Card>
        {notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up"
            description="Queue calls, check-ins, and status updates will appear here in real time."
            action={
              <Button size="sm" variant="outline" onClick={() => navigate(homePath)}>
                Return to Dashboard
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-subtle">
            {notifications.map((n) => {
              const meta = TYPE_META[n.type] || TYPE_META.info;
              const isUnread = !n.is_read;

              return (
                <CardContent
                  key={n.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                    isUnread ? "bg-primary-soft/20" : ""
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={meta.variant} dot={isUnread}>
                        {meta.label}
                      </Badge>
                      <span className="text-xs text-muted">
                        {formatDateTime(n.created_at)}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-main">{n.title}</h4>
                    <p className="text-xs text-muted leading-relaxed">{n.message}</p>
                  </div>

                  {isUnread && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => socketCtx?.markRead(n.id)}
                      className="shrink-0"
                    >
                      Mark Read
                    </Button>
                  )}
                </CardContent>
              );
            })}
          </div>
        )}
      </Card>
    </DashboardLayout>
  );
}
