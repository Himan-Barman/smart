import React, { useEffect, useMemo, useState } from "react";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import type { PageType, UserRole } from "../types";
import {
  Building2,
  Bell,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  DoorOpen,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Scale,
  Target,
  Users,
  X,
} from "lucide-react";
import { ConfirmDialog } from "./ui";
import { useDialogFocus } from "../hooks/useDialogFocus";
import CampusMark from "./CampusMark";

interface NavItem {
  id: PageType;
  label: string;
  mobileLabel?: string;
  icon: React.ReactNode;
  roles: UserRole[];
  group: "Overview" | "Academics" | "Campus" | "Administration";
}

const ALL_NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard size={17} strokeWidth={1.9} />,
    roles: ["admin", "teacher", "student"],
    group: "Overview",
  },
  {
    id: "departments",
    label: "Courses",
    icon: <Building2 size={17} strokeWidth={1.9} />,
    roles: ["admin", "teacher"],
    group: "Academics",
  },
  {
    id: "schedule",
    label: "Timetable",
    icon: <CalendarDays size={17} strokeWidth={1.9} />,
    roles: ["admin", "teacher", "student"],
    group: "Academics",
  },
  {
    id: "attendance",
    label: "Attendance",
    icon: <QrCode size={17} strokeWidth={1.9} />,
    roles: ["admin", "teacher", "student"],
    group: "Academics",
  },
  {
    id: "academics",
    label: "Assessments",
    mobileLabel: "Exams",
    icon: <ClipboardCheck size={17} strokeWidth={1.9} />,
    roles: ["admin", "teacher", "student"],
    group: "Academics",
  },
  {
    id: "skills",
    label: "Skills",
    icon: <Target size={17} strokeWidth={1.9} />,
    roles: ["admin", "student"],
    group: "Academics",
  },
  {
    id: "fees",
    label: "Fees",
    icon: <CreditCard size={17} strokeWidth={1.9} />,
    roles: ["admin", "student"],
    group: "Campus",
  },
  {
    id: "notices",
    label: "Notices",
    icon: <Megaphone size={17} strokeWidth={1.9} />,
    roles: ["admin", "teacher", "student"],
    group: "Campus",
  },
  {
    id: "rooms",
    label: "Rooms",
    icon: <DoorOpen size={17} strokeWidth={1.9} />,
    roles: ["admin", "teacher", "student"],
    group: "Campus",
  },
  {
    id: "grievances",
    label: "Grievances",
    icon: <Scale size={17} strokeWidth={1.9} />,
    roles: ["admin", "teacher", "student"],
    group: "Campus",
  },
  {
    id: "feedback",
    label: "Feedback",
    icon: <MessageSquare size={17} strokeWidth={1.9} />,
    roles: ["admin", "teacher", "student"],
    group: "Campus",
  },
  {
    id: "admissions",
    label: "Admissions",
    icon: <FileSpreadsheet size={17} strokeWidth={1.9} />,
    roles: ["admin"],
    group: "Administration",
  },
  {
    id: "admin_upload",
    label: "Users",
    icon: <Users size={17} strokeWidth={1.9} />,
    roles: ["admin"],
    group: "Administration",
  },
];

const MOBILE_NOTIFICATIONS_ITEM: NavItem = {
  id: 'notifications', label: 'Notifications', mobileLabel: 'Alerts',
  icon: <Bell size={19} strokeWidth={1.9} />,
  roles: ['admin', 'teacher', 'student'], group: 'Overview',
};

const GROUPS: NavItem["group"][] = [
  "Overview",
  "Academics",
  "Campus",
  "Administration",
];

const Sidebar: React.FC = () => {
  const {
    currentPage,
    setCurrentPage,
    sidebarOpen,
    setSidebarOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
    admissions,
    grievances,
    bookings,
    fees,
    assignments,
  } = useApp();
  const { currentUser, logout } = useAuth();

  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia("(max-width: 768px)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(max-width: 768px)");
    const update = () => {
      setIsMobile(media.matches);
      if (!media.matches) setSidebarOpen(false);
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [setSidebarOpen]);

  const drawerRef = useDialogFocus(isMobile && sidebarOpen, () =>
    setSidebarOpen(false),
  );
  const compact = sidebarCollapsed && !isMobile;
  useEffect(() => {
    if (isMobile && !sidebarOpen) return;
    const frame = requestAnimationFrame(() => {
      drawerRef.current
        ?.querySelector('.sidebar__nav-item[aria-current="page"]')
        ?.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [currentPage, sidebarOpen, compact, isMobile, drawerRef]);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [tooltip, setTooltip] = useState<{
    label: string;
    count?: number;
    top: number;
  } | null>(null);

  const role: UserRole = currentUser?.role ?? "student";
  const navItems = useMemo(
    () =>
      ALL_NAV_ITEMS.filter(
        (item) => item.roles.includes(role),
      ),
    [role],
  );

  // Keyboard shortcut: Ctrl+B / Cmd+B toggles desktop sidebar collapse
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        !isMobile &&
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "b"
      ) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        setTooltip(null);
        setSidebarCollapsed(!sidebarCollapsed);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobile, setSidebarCollapsed, sidebarCollapsed]);

  const badges = useMemo(() => {
    const map: Partial<Record<PageType, number>> = {};
    if (role === "admin") {
      const pendingAdmissions = admissions.filter(
        (a) => a.status === "pending",
      ).length;
      const openGrievances = grievances.filter(
        (g) => g.status === "submitted",
      ).length;
      const pendingBookings = bookings.filter(
        (b) => b.status === "pending",
      ).length;
      if (pendingAdmissions > 0) map.admissions = pendingAdmissions;
      if (openGrievances > 0) map.grievances = openGrievances;
      if (pendingBookings > 0) map.rooms = pendingBookings;
    } else if (role === "student") {
      const pendingDue = fees.filter(
        (f) =>
          (f.studentId === currentUser?.id ||
            f.enrollmentNo === currentUser?.enrollmentNo) &&
          f.status !== "paid",
      ).length;
      const pendingAssignments = assignments.filter((a) =>
        a.submissions.some(
          (s) => s.studentId === currentUser?.id && s.status === "pending",
        ),
      ).length;
      if (pendingDue > 0) map.fees = pendingDue;
      if (pendingAssignments > 0) map.academics = pendingAssignments;
    } else if (role === "teacher") {
      const toGrade = assignments.reduce(
        (sum, a) =>
          sum + a.submissions.filter((s) => s.status === "submitted").length,
        0,
      );
      if (toGrade > 0) map.academics = toGrade;
    }
    return map;
  }, [
    admissions,
    assignments,
    bookings,
    currentUser?.enrollmentNo,
    currentUser?.id,
    fees,
    grievances,
    role,
  ]);

  const mobileNavOrder: Record<UserRole, PageType[]> = {
    admin: [
      "dashboard",
      "academics",
      "attendance",
      "admin_upload",
      "notifications",
    ],
    teacher: ["dashboard", "schedule", "attendance", "academics", "notifications"],
    student: ["dashboard", "schedule", "attendance", "academics", "notifications"],
  };

  const mobileNavItems = mobileNavOrder[role]
    .map((id) => id === 'notifications' ? MOBILE_NOTIFICATIONS_ITEM : navItems.find((item) => item.id === id))
    .filter((item): item is NavItem => Boolean(item));

  const getInitials = (name: string) => {
    const parts = name
      .replace(/^(Dr\.?|Prof\.?)\s+/i, "")
      .trim()
      .split(/\s+/);
    if (parts.length > 1) return `${parts[0][0]}${parts[parts.length - 1][0]}`;
    return parts[0]?.slice(0, 2) || "SC";
  };

  const roleLabel =
    role === "admin"
      ? "Administrator"
      : role === "teacher"
        ? "Faculty"
        : "Student";

  const isNavItemActive = (itemId: PageType) => {
    if (currentPage === itemId) return true;
    if (
      itemId === "departments" &&
      (currentPage === "department_detail" || currentPage === "course_detail")
    ) {
      return true;
    }
    return false;
  };

  const showCollapsedTooltip = (
    el: HTMLElement,
    label: string,
    count?: number,
  ) => {
    if (!compact) return;
    const rect = el.getBoundingClientRect();
    setTooltip({ label, count, top: rect.top + rect.height / 2 });
  };

  return (
    <>
      {sidebarOpen ? (
        <div
          className="sidebar-overlay open"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <aside
        ref={drawerRef}
        tabIndex={-1}
        inert={isMobile && !sidebarOpen}
        role={isMobile && sidebarOpen ? "dialog" : undefined}
        aria-modal={(isMobile && sidebarOpen) || undefined}
        className={`sidebar ${sidebarOpen ? "open" : ""} ${compact ? "sidebar--collapsed" : ""}`}
        aria-label="Primary navigation"
      >
        <div className="sidebar__header">
          <button
            type="button"
            className="sidebar__logo"
            onClick={() => {
              setCurrentPage("dashboard");
              setSidebarOpen(false);
            }}
            aria-label="Smart Campus Home"
          >
            <span className="sidebar__logo-icon" aria-hidden="true">
              <CampusMark size={38} />
            </span>
            <span className="sidebar__logo-text">
              <strong>Smart Campus</strong>
              <span>University workspace</span>
            </span>
          </button>

          <button
            type="button"
            className="sidebar__close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={17} />
          </button>
        </div>

        <nav
          className="sidebar__nav"
          aria-label="Campus"
          onScroll={() => setTooltip(null)}
        >
          {GROUPS.map((group) => {
            const items = navItems.filter((item) => item.group === group);
            if (items.length === 0) return null;
            return (
              <div
                key={group}
                className="sidebar__group"
                role="group"
                aria-label={group}
              >
                {group !== "Overview" && (
                  <span className="sidebar__group-label" aria-hidden="true">
                    {group}
                  </span>
                )}
                {items.map((item) => {
                  const active = isNavItemActive(item.id);
                  const count = badges[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`sidebar__nav-item ${active ? "sidebar__nav-item--active" : ""}`}
                      onClick={() => {
                        setCurrentPage(item.id);
                        setSidebarOpen(false);
                        setTooltip(null);
                      }}
                      onMouseEnter={(e) =>
                        showCollapsedTooltip(e.currentTarget, item.label, count)
                      }
                      onMouseLeave={() => setTooltip(null)}
                      onFocus={(e) =>
                        showCollapsedTooltip(e.currentTarget, item.label, count)
                      }
                      onBlur={() => setTooltip(null)}
                      aria-label={
                        count ? `${item.label} (${count} pending)` : item.label
                      }
                      aria-current={active ? "page" : undefined}
                    >
                      <span className="sidebar__nav-icon" aria-hidden="true">
                        {item.icon}
                        {compact && count ? (
                          <span className="sidebar__collapsed-dot" />
                        ) : null}
                      </span>
                      <span className="sidebar__nav-label">{item.label}</span>
                      {count ? (
                        <span className="sidebar__nav-badge" aria-hidden="true">
                          {count > 99 ? "99+" : count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="sidebar__footer">
          {currentUser ? (
            <div className="sidebar__footer-row">
              <button
                type="button"
                className="sidebar__user-card"
                onClick={() => {
                  setCurrentPage("profile");
                  setSidebarOpen(false);
                  setTooltip(null);
                }}
                onMouseEnter={(e) =>
                  showCollapsedTooltip(
                    e.currentTarget,
                    `${currentUser.name} (${roleLabel})`,
                  )
                }
                onMouseLeave={() => setTooltip(null)}
                onFocus={(e) =>
                  showCollapsedTooltip(e.currentTarget, currentUser.name)
                }
                onBlur={() => setTooltip(null)}
                aria-label={`Open profile for ${currentUser.name}`}
                aria-current={currentPage === "profile" ? "page" : undefined}
                title="Open account profile"
              >
                <span className="sidebar__avatar" aria-hidden="true">
                  {getInitials(currentUser.name).toUpperCase()}
                </span>
                <div className="sidebar__user-info">
                  <span className="sidebar__user-name">{currentUser.name}</span>
                  <span className="sidebar__user-role">{roleLabel}</span>
                </div>
              </button>

              <button
                type="button"
                className="sidebar__signout-btn"
                onClick={() => {
                  setSidebarOpen(false);
                  setTooltip(null);
                  setLogoutConfirmOpen(true);
                }}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : null}

          <button
            type="button"
            className="sidebar__collapse-btn"
            onClick={() => {
              setTooltip(null);
              setSidebarCollapsed(!sidebarCollapsed);
            }}
            aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!compact}
            title={
              compact ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"
            }
          >
            {compact ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
            <span>Collapse sidebar</span>
          </button>
        </div>
      </aside>

      {compact && tooltip ? (
        <div
          className="sidebar__tooltip"
          style={{ top: `${tooltip.top}px` }}
          role="tooltip"
        >
          <span>{tooltip.label}</span>
          {tooltip.count ? (
            <span className="sidebar__tooltip-badge">{tooltip.count}</span>
          ) : null}
        </div>
      ) : null}

      <nav
        className="mobile-bottom-nav"
        aria-label="Mobile quick navigation"
        inert={isMobile && sidebarOpen}
      >
        {mobileNavItems.map((item) => {
          const active = isNavItemActive(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-bottom-nav__item ${active ? "mobile-bottom-nav__item--active" : ""}`}
              onClick={() => {
                setCurrentPage(item.id);
                setSidebarOpen(false);
              }}
              aria-current={active ? "page" : undefined}
            >
              <span className="mobile-bottom-nav__icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.mobileLabel ?? item.label}</span>
            </button>
          );
        })}
      </nav>

      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          logout();
        }}
        title="Confirm Sign Out"
        description="Are you sure you want to sign out of your Smart Campus UMS session?"
        confirmLabel="Sign Out"
        tone="danger"
      />
    </>
  );
};

export default Sidebar;
