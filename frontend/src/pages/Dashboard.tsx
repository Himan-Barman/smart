import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock3,
  DoorOpen,
  GraduationCap,
  Megaphone,
  QrCode,
  Users,
} from "lucide-react";
import { useApp, useBreadcrumbs } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import type { PageType } from "../types";
import { EmptyState } from "../components/ui";

const shortDate = (value: string) =>
  new Date(value.slice(0, 10) + "T12:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

function Panel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`overview-panel ${className}`}>
      <div className="overview-panel__head">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const { currentUser: user, registeredPersons, isDemoSession } = useAuth();
  const {
    setCurrentPage,
    schedule,
    notices,
    assignments,
    fees,
    bookings,
    grievances,
    admissions,
    departments,
    attendanceSession,
  } = useApp();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  useBreadcrumbs([], []);
  if (!user) return null;
  const greetingName = user.name.replace(/^(?:(?:dr|prof|mr|mrs|ms)\.?\s+)+/i, '').trim().split(/\s+/)[0] || 'there';
  const role = user.role;
  const isAdmin = role === "admin";
  const isStudent = role === "student";
  const day = now.toLocaleDateString("en-US", { weekday: "long" });
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const mySchedule = schedule.filter(
    (slot) =>
      isAdmin ||
      (isStudent
        ? slot.department === user.department && slot.semester === user.semester
        : slot.facultyId === user.id),
  );
  const todaysClasses = mySchedule
    .filter((slot) => slot.day === day)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const nextClass = todaysClasses.find((slot) => slot.endTime > time);
  const myAssignments = assignments.filter(
    (a) =>
      isAdmin ||
      (isStudent
        ? a.department === user.department && a.semester === user.semester
        : a.facultyId === user.id),
  );
  const pendingAssignments = myAssignments
    .filter(
      (a) =>
        a.status === "active" &&
        a.submissions.some(
          (s) => s.studentId === user.id && s.status === "pending",
        ),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const gradingCount = myAssignments.reduce(
    (sum, a) =>
      sum + a.submissions.filter((s) => s.status === "submitted").length,
    0,
  );
  const myFees = fees.filter((f) => f.studentId === user.id);
  const due = myFees.reduce(
    (sum, f) => sum + Math.max(0, f.totalAmount - f.paidAmount),
    0,
  );
  const pendingRooms = bookings.filter((b) => b.status === "pending").length;
  const openGrievances = grievances.filter(
    (g) => g.status === "submitted" || g.status === "in_progress",
  ).length;
  const pendingAdmissions = admissions.filter(
    (a) => a.status === "pending",
  ).length;
  const recentNotices = [...notices]
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date),
    )
    .slice(0, 3);
  const go = (page: PageType) => () => setCurrentPage(page);
  const link = (label: string, page: PageType) => (
    <button type="button" className="overview-link" onClick={go(page)}>
      {label}
      <ArrowRight size={14} />
    </button>
  );
  const metrics: Array<{
    label: string;
    value: string | number;
    detail: string;
    page: PageType;
    Icon: typeof CalendarDays;
  }> = isAdmin
    ? [
        {
          label: "Campus directory",
          value: registeredPersons.length,
          detail: "Registered people",
          page: "admin_upload",
          Icon: Users,
        },
        {
          label: "Departments",
          value: departments.length,
          detail: "Academic departments",
          page: "departments",
          Icon: GraduationCap,
        },
        {
          label: "Room requests",
          value: pendingRooms,
          detail: "Awaiting approval",
          page: "rooms",
          Icon: DoorOpen,
        },
        {
          label: "Open grievances",
          value: openGrievances,
          detail: "Awaiting resolution",
          page: "grievances",
          Icon: Megaphone,
        },
      ]
    : [
        {
          label: "Classes today",
          value: todaysClasses.length,
          detail: nextClass
            ? `Next · ${nextClass.startTime}`
            : "No more classes today",
          page: "schedule",
          Icon: CalendarDays,
        },
        {
          label: "My courses",
          value: new Set(mySchedule.map((s) => s.courseCode)).size,
          detail: "On your timetable",
          page: "schedule",
          Icon: BookOpen,
        },
        {
          label: isStudent ? "Assignments due" : "To review",
          value: isDemoSession
            ? isStudent
              ? pendingAssignments.length
              : gradingCount
            : "—",
          detail: isDemoSession
            ? isStudent
              ? "Awaiting submission"
              : "Submitted assignments"
            : "Service not connected",
          page: "academics",
          Icon: GraduationCap,
        },
        {
          label: isStudent ? "Fee balance" : "Attendance session",
          value: isStudent
            ? isDemoSession
              ? money(due)
              : "—"
            : attendanceSession?.isActive
              ? "Active"
              : "Ready",
          detail: isStudent
            ? isDemoSession
              ? "Outstanding amount"
              : "Service not connected"
            : "Manage class attendance",
          page: isStudent ? "fees" : "attendance",
          Icon: isStudent ? BookOpen : QrCode,
        },
      ];
  const tasks: Array<{
    title: string;
    detail: string;
    page: PageType;
    urgent?: boolean;
  }> = isAdmin
    ? [
        ...(pendingRooms
          ? [
              {
                title: `${pendingRooms} room request${pendingRooms === 1 ? "" : "s"}`,
                detail: "Review campus reservations",
                page: "rooms" as const,
              },
            ]
          : []),
        ...(openGrievances
          ? [
              {
                title: `${openGrievances} open grievance${openGrievances === 1 ? "" : "s"}`,
                detail: "Review and respond",
                page: "grievances" as const,
              },
            ]
          : []),
        ...(pendingAdmissions
          ? [
              {
                title: `${pendingAdmissions} admission application${pendingAdmissions === 1 ? "" : "s"}`,
                detail: "Awaiting review",
                page: "admissions" as const,
              },
            ]
          : []),
      ]
    : isStudent
      ? [
          ...pendingAssignments
            .slice(0, 2)
            .map((a) => ({
              title: a.title,
              detail: `${a.courseCode} · ${a.dueDate < today ? "Overdue since" : "Due"} ${shortDate(a.dueDate)}`,
              page: "academics" as const,
              urgent: a.dueDate < today,
            })),
          ...(due > 0
            ? [
                {
                  title: "Review your fee balance",
                  detail: `${money(due)} outstanding`,
                  page: "fees" as const,
                },
              ]
            : []),
        ]
      : [
          ...(gradingCount
            ? [
                {
                  title: `${gradingCount} submission${gradingCount === 1 ? "" : "s"} to review`,
                  detail: "Coursework awaiting your feedback",
                  page: "academics" as const,
                },
              ]
            : []),
          ...(attendanceSession?.isActive
            ? [
                {
                  title: "Attendance session in progress",
                  detail: attendanceSession.courseName,
                  page: "attendance" as const,
                },
              ]
            : []),
        ];
  const shortcuts: Array<{
    label: string;
    detail: string;
    page: PageType;
    Icon: typeof CalendarDays;
  }> = isAdmin
    ? [
        {
          label: "Manage people",
          detail: "Students & faculty",
          page: "admin_upload",
          Icon: Users,
        },
        {
          label: "Publish a notice",
          detail: "Keep campus informed",
          page: "notices",
          Icon: Megaphone,
        },
        {
          label: "Courses & curriculum",
          detail: "Department directory",
          page: "departments",
          Icon: BookOpen,
        },
      ]
    : [
        {
          label: isStudent ? "My attendance" : "Take attendance",
          detail: isStudent
            ? "Check your class record"
            : "Start a class session",
          page: "attendance",
          Icon: QrCode,
        },
        {
          label: "Academic calendar",
          detail: "Plan your semester",
          page: "schedule",
          Icon: CalendarDays,
        },
        {
          label: isStudent ? "My profile" : "Campus rooms",
          detail: isStudent
            ? "Your university details"
            : "Find a teaching space",
          page: isStudent ? "profile" : "rooms",
          Icon: isStudent ? Users : DoorOpen,
        },
      ];
  return (
    <div className="overview">
      <header className="overview-heading">
        <div>
          <span className="overview-eyebrow">
            {isAdmin
              ? "CAMPUS OVERVIEW"
              : isStudent
                ? "YOUR ACADEMIC DAY"
                : "FACULTY WORKSPACE"}
          </span>
          <h1>
            {now.getHours() < 12
              ? "Good morning"
              : now.getHours() < 17
                ? "Good afternoon"
                : "Good evening"}
            , {greetingName}.
          </h1>
          <p>
            {isAdmin
              ? "A clear view of your campus. Start with what needs attention."
              : "Everything you need for a more focused day."}
          </p>
        </div>
        <div className="overview-date">
          <CalendarDays size={17} />
          <span>
            {now.toLocaleDateString("en-IN", {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
      </header>
      <div className="overview-metrics">
        {metrics.map(({ label, value, detail, page, Icon }) => (
          <button
            type="button"
            key={label}
            className="overview-metric"
            onClick={go(page)}
          >
            <span className="overview-metric__label">
              <span>{label}</span>
              <Icon size={17} strokeWidth={1.6} />
            </span>
            <strong>{value}</strong>
            <span className="overview-metric__detail">
              {detail}
              <ArrowUpRight size={13} />
            </span>
          </button>
        ))}
      </div>
      <div className="overview-grid">
        <Panel
          title={isAdmin ? "Campus timetable" : "Today's timetable"}
          description={`${day} · ${todaysClasses.length} scheduled ${todaysClasses.length === 1 ? "class" : "classes"}`}
          action={link("View timetable", "schedule")}
        >
          {todaysClasses.length ? (
            <div className="overview-schedule">
              {todaysClasses.slice(0, 4).map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  className="overview-class"
                  onClick={go("schedule")}
                >
                  <span className="overview-class__time">
                    <strong>{slot.startTime}</strong>
                    <small>{slot.endTime}</small>
                  </span>
                  <span className="overview-class__line" />
                  <span className="overview-class__info">
                    <span className="overview-class__code">
                      {slot.courseCode} <span>· {slot.type}</span>
                    </span>
                    <strong>{slot.subject}</strong>
                    <small>
                      {slot.room} · {isStudent ? slot.faculty : slot.course}
                    </small>
                  </span>
                  <span
                    className={`overview-tag ${slot.startTime <= time && slot.endTime > time ? "overview-tag--active" : ""}`}
                  >
                    {slot.endTime <= time
                      ? "Finished"
                      : slot.startTime <= time
                        ? "In progress"
                        : "Upcoming"}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              title="A little room in your day"
              description="There are no classes scheduled for today. Your weekly timetable is always available."
              icon={<CalendarDays size={24} />}
              action={link("Open weekly timetable", "schedule")}
            />
          )}
          <div className="overview-panel__foot">
            <Clock3 size={14} />
            <span>Times follow your campus timetable.</span>
          </div>
        </Panel>
        <Panel
          title="Needs your attention"
          description="A short list to keep you on track."
          className="overview-attention"
        >
          {tasks.length ? (
            <div className="overview-tasks">
              {tasks.slice(0, 3).map((task, i) => (
                <button
                  type="button"
                  key={task.title}
                  onClick={go(task.page)}
                  className="overview-task"
                >
                  <span
                    className={`overview-task__number ${task.urgent ? "overview-task__number--urgent" : ""}`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <strong>{task.title}</strong>
                    <small className={task.urgent ? "overview-overdue" : ""}>
                      {task.detail}
                    </small>
                  </span>
                  <ArrowUpRight size={15} />
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              title="You're all caught up"
              description="No pending items in your connected services."
              icon={<Check size={23} />}
            />
          )}
        </Panel>
        <Panel
          title="Around campus"
          description="The latest from your notice board."
          action={link("All notices", "notices")}
        >
          {recentNotices.length ? (
            <div className="overview-notices">
              {recentNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={go("notices")}
                  className="overview-notice"
                >
                  <span
                    className={`overview-notice__icon ${notice.category === "urgent" ? "overview-notice__icon--urgent" : ""}`}
                  >
                    <Megaphone size={18} strokeWidth={1.6} />
                  </span>
                  <span>
                    <small>
                      {notice.category}
                      {notice.pinned ? " · Pinned" : ""} ·{" "}
                      {shortDate(notice.date)}
                    </small>
                    <strong>{notice.title}</strong>
                    <p>{notice.author}</p>
                  </span>
                  <ArrowUpRight size={15} />
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No notices yet"
              description="Updates from your campus will appear here."
            />
          )}
        </Panel>
        <Panel title="Quick access" description="Your everyday essentials.">
          <div className="overview-shortcuts">
            {shortcuts.map(({ label, detail, page, Icon }) => (
              <button type="button" key={page} onClick={go(page)}>
                <span className="overview-shortcut-icon">
                  <Icon size={19} strokeWidth={1.6} />
                </span>
                <span>
                  <strong>{label}</strong>
                  <small>{detail}</small>
                </span>
                <ArrowRight size={15} />
              </button>
            ))}
          </div>
        </Panel>
      </div>
      <footer className="overview-footer">
        <GraduationCap size={16} />
        <span>
          {user.department}
          {isStudent && user.semester ? ` · Semester ${user.semester}` : ""}
        </span>
        <span>Smart Campus</span>
      </footer>
    </div>
  );
}
