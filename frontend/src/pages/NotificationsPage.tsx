import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import {
  getDemoNotifications,
  markDemoNotificationsRead,
} from "../data/demoNotifications";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useApp, useBreadcrumbs } from "../context/AppContext";
import { Bell, CheckCircle, AlertTriangle, Building2 } from "lucide-react";
import { api } from "../api";
import { Button, EmptyState, ErrorState, LoadingState } from "../components/ui";

type NotificationItem = {
  id: string;
  title: string;
  desc: string;
  date: string;
  unread: boolean;
  type: "info" | "success" | "warning" | "error";
};

const iconByType: Record<NotificationItem["type"], React.ReactNode> = {
  info: <Bell size={18} />,
  success: <CheckCircle size={18} />,
  warning: <AlertTriangle size={18} />,
  error: <Building2 size={18} />,
};

const getDateGroup = (
  date: string,
): "Today" | "Yesterday" | "Earlier this week" | "Older" => {
  const now = new Date();
  const value = new Date(`${date}T00:00:00`);
  const diffDays = Math.floor(
    (now.getTime() - value.getTime()) / (24 * 60 * 60 * 1000),
  );

  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays <= 7) return "Earlier this week";
  return "Older";
};

const NotificationsPage: React.FC = () => {
  const { setCurrentPage } = useApp();
  const { currentUser, isDemoSession } = useAuth();
  const role = currentUser?.role ?? "student";
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useBreadcrumbs(
    [
      { label: "Dashboard", onClick: () => setCurrentPage("dashboard") },
      { label: "Notifications" },
    ],
    [setCurrentPage],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      setNotifications(
        isDemoSession
          ? getDemoNotifications(role)
          : await api.notifications.list(),
      );
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [isDemoSession, role]);

  useEffect(() => {
    void load();
    const refresh = () => { void load(); };
    window.addEventListener('smart-campus-notifications-updated', refresh);
    return () => window.removeEventListener('smart-campus-notifications-updated', refresh);
  }, [load]);

  const markRead = async (id?: string) => {
    if (saving) return;
    setSaving(true);
    try {
      if (isDemoSession) markDemoNotificationsRead(role, id);
      else if (id) await api.notifications.markRead(id);
      else await api.notifications.markAllRead();
      setNotifications((prev) =>
        prev.map((item) =>
          !id || item.id === id ? { ...item, unread: false } : item,
        ),
      );
      window.dispatchEvent(new Event("smart-campus-notifications-updated"));
    } catch {
      toast.error("Could not update notifications. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const groupedNotifications = useMemo(() => {
    return notifications.reduce(
      (acc, notification) => {
        const key = getDateGroup(notification.date);
        if (!acc[key]) {
          acc[key] = [];
        }
        acc[key].push(notification);
        return acc;
      },
      {} as Record<string, NotificationItem[]>,
    );
  }, [notifications]);

  if (loading) return <LoadingState />;
  if (loadError)
    return (
      <ErrorState
        title="Notifications unavailable"
        description="We could not load your campus notifications."
        onRetry={() => void load()}
      />
    );

  const dateOrder = ["Today", "Yesterday", "Earlier this week", "Older"];

  return (
    <div className="page" style={{ maxWidth: "800px", margin: "0 auto" }}>
      <div
        className="page__header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "24px",
        }}
      >
        <div>
          <h2
            className="page__title"
            style={{
              fontSize: "24px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <Bell size={24} className="text-accent-blue" /> Notifications
          </h2>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={saving || !notifications.some((item) => item.unread)}
          onClick={() => void markRead()}
        >
          Mark all as read
        </Button>
      </div>

      <div
        className="notifications-list"
        style={{
          background: "var(--color-surface)",
          borderRadius: "var(--radius-xl)",
          border: "1px solid var(--color-border)",
          boxShadow: "var(--shadow-sm)",
          overflow: "hidden",
        }}
      >
        {dateOrder.map((dateGroup) => {
          const groupNotifs = groupedNotifications[dateGroup];
          if (!groupNotifs || groupNotifs.length === 0) return null;

          return (
            <div key={dateGroup} className="notification-group">
              <h3
                style={{
                  fontSize: "15px",
                  fontWeight: "700",
                  color: "var(--color-text-primary)",
                  padding: "16px 20px 8px",
                  margin: 0,
                  background: "var(--color-surface)",
                }}
              >
                {dateGroup}
              </h3>

              {groupNotifs.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item-full ${notification.unread ? "unread" : ""}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${notification.title}${notification.unread ? ", mark as read" : ", read"}`}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      if (notification.unread) void markRead(notification.id);
                    }
                  }}
                  onClick={() => {
                    if (notification.unread) void markRead(notification.id);
                  }}
                  style={{
                    display: "flex",
                    gap: "16px",
                    padding: "16px 20px",
                    borderBottom: "1px solid var(--color-divider)",
                    cursor: "pointer",
                    background: notification.unread
                      ? "var(--color-primary-light)"
                      : "transparent",
                    transition: "background 0.2s",
                    position: "relative",
                  }}
                >
                  <div
                    className="notif-icon"
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "var(--radius-lg)",
                      background: notification.unread
                        ? "var(--color-primary-btn)"
                        : "var(--color-surface-subtle)",
                      color: notification.unread
                        ? "var(--color-text-inverse)"
                        : "var(--color-primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {iconByType[notification.type]}
                  </div>

                  <div className="notif-content" style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: "4px",
                      }}
                    >
                      <h4
                        style={{
                          fontSize: "15px",
                          fontWeight: notification.unread ? "700" : "600",
                          color: "var(--color-text-primary)",
                          margin: 0,
                        }}
                      >
                        {notification.title}
                      </h4>
                      {notification.unread && (
                        <span
                          style={{
                            width: "9px",
                            height: "9px",
                            borderRadius: "50%",
                            background: "var(--color-secondary)",
                            display: "inline-block",
                          }}
                        />
                      )}
                    </div>
                    <p
                      style={{
                        fontSize: "14px",
                        color: "var(--color-text-secondary)",
                        margin: "0 0 6px",
                        lineHeight: 1.4,
                      }}
                    >
                      {notification.desc}
                    </p>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: "600",
                        color: notification.unread
                          ? "var(--color-primary)"
                          : "var(--color-text-muted-subtle)",
                      }}
                    >
                      {notification.date}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          );
        })}

        {notifications.length === 0 && (
          <div style={{ padding: "24px" }}>
            <EmptyState
              icon={<Bell size={22} />}
              title="All caught up"
              description="You have no notifications at the moment."
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
