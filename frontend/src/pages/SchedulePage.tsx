import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useApp, type NavTrailStep } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import type { DayOfWeek, ScheduleSlot } from "../types";
import AcademicCalendarView, {
  type AcademicCalendarTab,
  type AcademicCalendarTabCounts,
} from "./AcademicCalendarView";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Modal,
  Select,
  Tabs,
} from "../components/ui";
import {
  BookOpen,
  CalendarDays,
  Clock,
  Coffee,
  Edit3,
  GraduationCap,
  History,
  MapPin,
  Plus,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";
import { departmentsMatch, normalizeScopeKey } from "./scheduleScope";
import {
  DAYS,
  currentDay,
  formatHours,
  slotDuration,
  slotStatus,
  timeToMinutes,
} from "./schedulePresentation";
import "../styles/timetable.css";

const TYPES: { value: ScheduleSlot["type"]; label: string }[] = [
  { value: "lecture", label: "Lecture" },
  { value: "lab", label: "Lab" },
  { value: "tutorial", label: "Tutorial" },
  { value: "seminar", label: "Seminar" },
];
const TEACHING_START = 8 * 60;
const TEACHING_END = 18 * 60;
const TIME_STEP = 15;
const formatClassTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const CLASS_TIMES = Array.from(
  { length: (TEACHING_END - TEACHING_START) / TIME_STEP + 1 },
  (_, index) => formatClassTime(TEACHING_START + index * TIME_STEP),
);
const timeChoices = (min: number, max: number, current: string) => {
  const choices = CLASS_TIMES.filter((time) => {
    const minutes = timeToMinutes(time)!;
    return minutes >= min && minutes <= max;
  });
  const currentMinutes = timeToMinutes(current);
  if (currentMinutes !== null && currentMinutes >= min && currentMinutes <= max && !choices.includes(current)) {
    choices.push(current);
    choices.sort();
  }
  return choices;
};
const emptyForm: Omit<ScheduleSlot, "id"> = {
  day: "Monday",
  startTime: "09:00",
  endTime: "10:00",
  subject: "",
  courseCode: "",
  faculty: "",
  facultyId: "",
  room: "",
  type: "lecture",
  department: "",
  semester: 0,
  course: "",
};

const SchedulePage: React.FC = () => {
  const {
    schedule,
    addScheduleSlot,
    updateScheduleSlot,
    deleteScheduleSlot,
    departments,
    rooms,
    setNavTrail,
  } = useApp();
  const { currentUser, registeredPersons } = useAuth();
  const role = currentUser?.role ?? "student";
  const canEdit = role === "admin";
  const [now, setNow] = useState(() => new Date());
  const today = currentDay(now);
  const [activeDay, setActiveDay] = useState<DayOfWeek>(
    () => currentDay(new Date()) ?? "Monday",
  );
  const [viewMode, setViewMode] = useState<"schedule" | "calendar">("schedule");
  const showSchedule = useCallback(() => setViewMode("schedule"), []);
  const [calendarTab, setCalendarTab] =
    useState<AcademicCalendarTab>("current");
  const [calendarNavTick, setCalendarNavTick] = useState(0);
  const [calendarCounts, setCalendarCounts] =
    useState<AcademicCalendarTabCounts>({ current: 0, leaves: 0, records: 0 });
  const [filterDept, setFilterDept] = useState("all");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScheduleSlot | null>(null);
  const [form, setForm] = useState<Omit<ScheduleSlot, "id">>(emptyForm);
  const [attemptedSave, setAttemptedSave] = useState(false);

  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  useEffect(() => {
    if (viewMode !== "schedule") return;
    const steps: NavTrailStep[] = [
      {
        label: "Timetable",
        onClick: () => {
          setFilterDept("all");
          setQuery("");
        },
      },
      { label: activeDay },
    ];
    setNavTrail(steps);
  }, [viewMode, activeDay, setNavTrail]);

  const scopedSchedule = useMemo(
    () =>
      schedule.filter((slot) => {
        if (role === "student")
          return (
            departmentsMatch(
              departments,
              slot.department,
              currentUser?.department,
            ) && slot.semester === currentUser?.semester
          );
        if (role === "teacher" && filterDept === "mine") {
          return [currentUser?.id, currentUser?.employeeId]
            .filter(Boolean)
            .map(normalizeScopeKey)
            .includes(normalizeScopeKey(slot.facultyId));
        }
        return (
          filterDept === "all" ||
          departmentsMatch(departments, slot.department, filterDept)
        );
      }),
    [schedule, role, departments, currentUser, filterDept],
  );
  const matchingSchedule = useMemo(() => {
    const term = query.trim().toLowerCase();
    return scopedSchedule.filter((slot) =>
      [slot.subject, slot.courseCode, slot.room, slot.faculty]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [scopedSchedule, query]);
  const daySlots = useMemo(
    () =>
      matchingSchedule
        .filter((slot) => slot.day === activeDay)
        .sort(
          (a, b) =>
            a.startTime.localeCompare(b.startTime) ||
            a.subject.localeCompare(b.subject),
        ),
    [matchingSchedule, activeDay],
  );
  const nextStart = daySlots.find(
    (slot) => slotStatus(slot, now) === "upcoming",
  )?.startTime;
  const dailyMinutes = daySlots.reduce(
    (sum, slot) => sum + slotDuration(slot),
    0,
  );
  const hasFilters = query.trim() !== "" || filterDept !== "all";
  const scopeLabel =
    role === "student"
      ? `${currentUser?.course || currentUser?.department || "My timetable"} · Semester ${currentUser?.semester ?? "—"}`
      : filterDept === "mine"
        ? "My classes"
        : filterDept === "all"
          ? "All departments"
          : filterDept;

  const selectedDept = departments.find(
    (dept) => dept.name === form.department,
  );
  const availableSubjects =
    selectedDept?.semesters.find(
      (semester) => semester.semester === form.semester,
    )?.subjects ?? [];
  const selectedSubject = availableSubjects.find((subject) => subject.code === form.courseCode);
  const facultyOptions = useMemo(() => {
    const options = new Map(
      registeredPersons
        .filter((user) => user.role === "teacher")
        .map((user) => [user.id, { id: user.id, name: user.name }]),
    );
    schedule.forEach((slot) => {
      if (slot.facultyId && !options.has(slot.facultyId))
        options.set(slot.facultyId, { id: slot.facultyId, name: slot.faculty });
    });
    return Array.from(options.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [registeredPersons, schedule]);
  const roomOptions = [
    ...new Set([
      ...rooms.map((room) => room.name),
      ...schedule.map((slot) => slot.room),
    ]),
  ]
    .filter(Boolean)
    .sort();
  const selectedStartMinutes = timeToMinutes(form.startTime);
  const startTimeChoices = timeChoices(TEACHING_START, TEACHING_END - TIME_STEP, form.startTime);
  const endTimeChoices = timeChoices(
    (selectedStartMinutes ?? TEACHING_START) + 1,
    TEACHING_END,
    form.endTime,
  );

  const openAdd = () => {
    const dept =
      departments.find((item) => item.name === filterDept) ?? departments[0];
    setForm({
      ...emptyForm,
      day: activeDay,
      department: dept?.name ?? "",
      course: dept?.course ?? "",
    });
    setEditingId(null);
    setAttemptedSave(false);
    setShowForm(true);
  };
  const openEdit = (slot: ScheduleSlot) => {
    const { id, ...values } = slot;
    const dept = departments.find((item) =>
      departmentsMatch(departments, item.name, slot.department),
    );
    setForm({ ...values, department: dept?.name ?? values.department });
    setEditingId(id);
    setAttemptedSave(false);
    setShowForm(true);
  };
  const formError = (() => {
    if (!selectedDept) return "Choose a department.";
    if (!form.semester) return "Choose a semester.";
    if (
      !availableSubjects.some(
        (subject) =>
          subject.code === form.courseCode && subject.name === form.subject,
      )
    )
      return "Choose a subject for this semester.";
    if (!facultyOptions.some((faculty) => faculty.id === form.facultyId))
      return "Choose a faculty member.";
    if (selectedSubject?.facultyPersonId && selectedSubject.facultyPersonId !== form.facultyId)
      return "Choose the faculty assigned to this subject in Courses.";
    if (!form.room) return "Choose a room.";
    const start = timeToMinutes(form.startTime);
    const end = timeToMinutes(form.endTime);
    if (start === null || end === null)
      return "Enter a valid start and end time.";
    if (start >= end) return "End time must be later than start time.";
    if (start < 480 || end > 1080)
      return "Class times must be between 08:00 and 18:00.";
    return "";
  })();
  const saveClass = (event: React.FormEvent) => {
    event.preventDefault();
    setAttemptedSave(true);
    if (formError || !selectedDept) return;
    const slot = { ...form, course: selectedDept.course };
    if (editingId) updateScheduleSlot(editingId, slot);
    else addScheduleSlot(slot);
    setActiveDay(form.day);
    setShowForm(false);
  };
  const dayKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % DAYS.length;
    else if (event.key === "ArrowLeft")
      next = (index + DAYS.length - 1) % DAYS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = DAYS.length - 1;
    else return;
    event.preventDefault();
    setActiveDay(DAYS[next]);
    event.currentTarget.parentElement
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [next]?.focus();
  };

  return (
    <div className="timetable">
      <header className="timetable__header">
        <div>
          <span className="timetable__eyebrow">Academics</span>
          <h1>
            {viewMode === "schedule"
              ? "Your week, organised."
              : "Academic calendar"}
          </h1>
          <p>
            {viewMode === "schedule"
              ? "Class times, places and people. All in one place."
              : "Key dates, examinations and campus holidays."}
          </p>
        </div>
        {canEdit && viewMode === "schedule" && (
          <Button leftIcon={<Plus size={16} />} onClick={openAdd}>
            Add class
          </Button>
        )}
      </header>
      <div
        className="timetable__views"
        role="group"
        aria-label="Timetable views"
      >
        <button
          type="button"
          aria-pressed={viewMode === "schedule"}
          onClick={() => setViewMode("schedule")}
        >
          <Clock size={16} />
          Class timetable
        </button>
        <button
          type="button"
          aria-pressed={viewMode === "calendar"}
          onClick={() => setViewMode("calendar")}
        >
          <CalendarDays size={16} />
          Academic calendar
        </button>
      </div>

      {viewMode === "schedule" ? (
        <>
          <div className="timetable__toolbar">
            <div className="timetable__scope">
              {role !== "student" ? (
                <label className="timetable__field">
                  <span>Department</span>
                  <select
                    value={filterDept}
                    onChange={(event) => setFilterDept(event.target.value)}
                  >
                    <option value="all">All departments</option>
                    {role === "teacher" && (
                      <option value="mine">My classes</option>
                    )}
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.name}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <div className="timetable__student-scope">
                  <GraduationCap size={18} />
                  <span>{scopeLabel}</span>
                </div>
              )}
            </div>
            <label className="timetable__field timetable__search">
              <span>Find a class</span>
              <div>
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Find a class"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Subject, room or faculty"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear class search"
                    onClick={() => setQuery("")}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </label>
          </div>
          <section
            className="timetable__board"
            aria-label="Weekly class timetable"
          >
            <div className="timetable__week-head">
              <span>
                <CalendarDays size={15} />
                Weekly timetable <small>Monday–Saturday</small>
              </span>
              {today && activeDay !== today && (
                <button type="button" onClick={() => setActiveDay(today)}>
                  Go to today
                </button>
              )}
            </div>
            <div
              className="timetable__days"
              role="tablist"
              aria-label="Day of week"
            >
              {DAYS.map((day, index) => {
                const count = matchingSchedule.filter(
                  (slot) => slot.day === day,
                ).length;
                return (
                  <button
                    key={day}
                    type="button"
                    id={`timetable-tab-${day}`}
                    role="tab"
                    aria-selected={activeDay === day}
                    aria-controls="timetable-agenda"
                    tabIndex={activeDay === day ? 0 : -1}
                    aria-label={`${day}${day === today ? ", today" : ""}, ${count} ${count === 1 ? "class" : "classes"}`}
                    onClick={() => setActiveDay(day)}
                    onKeyDown={(event) => dayKeyDown(event, index)}
                  >
                    <span className="timetable__day-name">
                      <span>{day.slice(0, 3)}</span>
                      {today === day && <i aria-hidden="true" />}
                    </span>
                    <span className="timetable__day-count">
                      {count}
                      <small>{count === 1 ? "class" : "classes"}</small>
                    </span>
                  </button>
                );
              })}
            </div>
            <div
              id="timetable-agenda"
              role="tabpanel"
              aria-labelledby={`timetable-tab-${activeDay}`}
              tabIndex={0}
            >
              <div className="timetable__agenda-head">
                <div>
                  <h2>
                    {activeDay}
                    {activeDay === today && <span>Today</span>}
                  </h2>
                  <p>
                    {daySlots.length}{" "}
                    {daySlots.length === 1 ? "class" : "classes"}
                    {daySlots.length > 0 && (
                      <> · {formatHours(dailyMinutes)} of classes</>
                    )}
                  </p>
                </div>
                <span className="timetable__time-format">24-hour time</span>
              </div>
              {daySlots.length === 0 ? (
                <div className="timetable__empty">
                  <EmptyState
                    icon={<Coffee size={23} />}
                    title={
                      query.trim()
                        ? "No matching classes"
                        : `No classes on ${activeDay}`
                    }
                    description={
                      query.trim()
                        ? "Try a subject code, another room or a different day."
                        : "This day is clear for the selected timetable."
                    }
                    action={
                      hasFilters ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setQuery("");
                            setFilterDept("all");
                          }}
                        >
                          Clear filters
                        </Button>
                      ) : canEdit ? (
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Plus size={14} />}
                          onClick={openAdd}
                        >
                          Add a class
                        </Button>
                      ) : undefined
                    }
                  />
                </div>
              ) : (
                <ol className="timetable__agenda">
                  {daySlots.map((slot) => {
                    const status = slotStatus(slot, now);
                    const isNext =
                      status === "upcoming" && slot.startTime === nextStart;
                    return (
                      <li
                        key={slot.id}
                        className={`timetable__class ${status === "live" ? "timetable__class--live" : ""}`}
                      >
                        <div className="timetable__time">
                          <time>{slot.startTime}</time>
                          <span>{slot.endTime}</span>
                          <small>{formatHours(slotDuration(slot))}</small>
                        </div>
                        <article
                          className="timetable__class-body"
                          aria-label={`${slot.subject}, ${slot.startTime} to ${slot.endTime}`}
                        >
                          <div className="timetable__class-kicker">
                            <span
                              className={`timetable__type timetable__type--${slot.type}`}
                            >
                              {
                                TYPES.find((type) => type.value === slot.type)
                                  ?.label
                              }
                            </span>
                            <span>{slot.courseCode}</span>
                            {status === "live" ? (
                              <strong className="timetable__status">
                                In progress
                              </strong>
                            ) : isNext ? (
                              <strong className="timetable__status">
                                Up next
                              </strong>
                            ) : status === "finished" ? (
                              <span className="timetable__finished">
                                Finished
                              </span>
                            ) : null}
                          </div>
                          <h3>{slot.subject}</h3>
                          <div className="timetable__class-details">
                            <span>
                              <MapPin size={14} aria-hidden="true" />
                              {slot.room || "Room to be assigned"}
                            </span>
                            <span>
                              <User size={14} aria-hidden="true" />
                              {slot.faculty || "Faculty to be assigned"}
                            </span>
                          </div>
                          <p className="timetable__cohort">
                            {slot.course || slot.department} · Semester{" "}
                            {slot.semester}
                            {slot.section ? ` · Section ${slot.section}` : ""}
                          </p>
                        </article>
                        {canEdit && (
                          <div className="timetable__actions">
                            <button
                              type="button"
                              onClick={() => openEdit(slot)}
                              aria-label={`Edit ${slot.subject}`}
                              title="Edit class"
                            >
                              <Edit3 size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(slot)}
                              aria-label={`Delete ${slot.subject}`}
                              title="Delete class"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
            <footer className="timetable__foot">
              <span>{scopeLabel}</span>
              <span>
                {matchingSchedule.length} {query.trim() ? "matching " : ""}
                classes per week
              </span>
            </footer>
          </section>
        </>
      ) : (
        <>
          <Tabs
            ariaLabel="Academic calendar views"
            activeTab={calendarTab}
            onChange={(id) => {
              setCalendarTab(id as AcademicCalendarTab);
              setCalendarNavTick((tick) => tick + 1);
            }}
            tabs={[
              {
                id: "current",
                label: "Current session",
                icon: <CalendarDays size={14} />,
                badge: calendarCounts.current,
              },
              {
                id: "leaves",
                label: "Holidays & leave",
                icon: <Coffee size={14} />,
                badge: calendarCounts.leaves,
              },
              {
                id: "records",
                label: "Past records",
                icon: <History size={14} />,
                badge: calendarCounts.records,
              },
            ]}
          />
          <AcademicCalendarView
            onBackToSchedule={showSchedule}
            activeTab={calendarTab}
            onTabChange={setCalendarTab}
            tabNavTick={calendarNavTick}
            onCountsChange={setCalendarCounts}
          />
        </>
      )}

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editingId ? "Edit class" : "Add a class"}
        subtitle="Set the course, time and teaching arrangements."
        icon={<BookOpen size={19} />}
        variant="sheet"
        footer={
          <>
            {attemptedSave && formError && (
              <p className="timetable__error" role="alert">
                {formError}
              </p>
            )}
            <Button variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" form="timetable-class-form">
              {editingId ? "Save changes" : "Add class"}
            </Button>
          </>
        }
      >
        <form
          id="timetable-class-form"
          className="timetable__form"
          onSubmit={saveClass}
          noValidate
        >
          <div className="timetable__form-intro"><span>Weekly class</span><strong>{editingId ? 'Update teaching arrangements' : 'Build a class in three steps'}</strong><p>Choose the cohort, set the time, then confirm the room and faculty.</p></div>
          <fieldset>
            <legend><span>01</span><div>Course details<small>Choose a department, semester, and subject.</small></div></legend>
            <div className="timetable__form-grid">
              <Select label="Department" required
                  value={form.department}
                  onChange={(event) => {
                    const dept = departments.find(
                      (item) => item.name === event.target.value,
                    );
                    setForm({
                      ...form,
                      department: event.target.value,
                      course: dept?.course ?? "",
                      semester: 0,
                      subject: "",
                      courseCode: "",
                      faculty: "",
                      facultyId: "",
                    });
                  }}
                >
                  <option value="">Choose department</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.name}>
                      {dept.name}
                    </option>
                  ))}
                </Select>
              <Select label="Semester" required
                  value={form.semester || ""}
                  disabled={!selectedDept}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      semester: Number(event.target.value),
                      subject: "",
                      courseCode: "",
                      faculty: "",
                      facultyId: "",
                    })
                  }
                >
                  <option value="">Choose semester</option>
                  {selectedDept?.semesters.map((semester) => (
                    <option key={semester.semester} value={semester.semester}>
                      Semester {semester.semester}
                    </option>
                  ))}
                </Select>
              <div className="timetable__field--wide"><Select label="Subject" required
                  value={form.courseCode}
                  disabled={!form.semester}
                  onChange={(event) => {
                    const subject = availableSubjects.find(
                      (item) => item.code === event.target.value,
                    );
                    setForm({
                      ...form,
                      subject: subject?.name ?? "",
                      courseCode: subject?.code ?? "",
                      facultyId: subject?.facultyPersonId ?? "",
                      faculty: subject?.facultyName ?? "",
                    });
                  }}
                >
                  <option value="">Choose subject</option>
                  {availableSubjects.map((subject) => (
                    <option key={subject.id} value={subject.code}>
                      {subject.code} — {subject.name}
                    </option>
                  ))}
                </Select></div>
            </div>
          </fieldset>
          <fieldset>
            <legend><span>02</span><div>Day & time<small>Plan this class within teaching hours.</small></div></legend>
            <div className="timetable__form-grid">
              <Select label="Day"
                  value={form.day}
                  onChange={(event) =>
                    setForm({ ...form, day: event.target.value as DayOfWeek })
                  }
                >
                  {DAYS.map((day) => (
                    <option key={day}>{day}</option>
                  ))}
                </Select>
              <Select label="Class type"
                  value={form.type}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      type: event.target.value as ScheduleSlot["type"],
                    })
                  }
                >
                  {TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </Select>
              <Select
                label="Start time"
                required
                leftIcon={<Clock size={16} />}
                value={form.startTime}
                onChange={(event) => {
                  const startTime = event.target.value;
                  const start = timeToMinutes(startTime)!;
                  const previousStart = timeToMinutes(form.startTime);
                  const previousEnd = timeToMinutes(form.endTime);
                  const duration = previousStart !== null && previousEnd !== null && previousEnd > previousStart
                    ? previousEnd - previousStart
                    : 60;
                  setForm({
                    ...form,
                    startTime,
                    endTime: formatClassTime(Math.min(start + duration, TEACHING_END)),
                  });
                }}
              >
                {startTimeChoices.map((time) => <option key={time} value={time}>{time}</option>)}
              </Select>
              <Select
                label="End time"
                required
                leftIcon={<Clock size={16} />}
                value={form.endTime}
                onChange={(event) => setForm({ ...form, endTime: event.target.value })}
              >
                {endTimeChoices.map((time) => <option key={time} value={time}>{time}</option>)}
              </Select>
            </div>
            <div className="timetable__time-summary">
              <span>15-minute intervals · 08:00–18:00</span>
              <strong>{slotDuration(form) > 0 ? `${formatHours(slotDuration(form))} class` : 'Choose a valid time range'}</strong>
            </div>
          </fieldset>
          <fieldset>
            <legend><span>03</span><div>Room & faculty<small>Confirm the teaching assignment and location.</small></div></legend>
            <div className="timetable__form-grid">
              <Select label="Room" required
                  value={form.room}
                  onChange={(event) =>
                    setForm({ ...form, room: event.target.value })
                  }
                >
                  <option value="">Choose room</option>
                  {roomOptions.map((room) => (
                    <option key={room}>{room}</option>
                  ))}
                </Select>
              <div className="timetable__faculty-field"><Select label="Faculty member" required
                  value={form.facultyId}
                  disabled={Boolean(selectedSubject?.facultyPersonId)}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      facultyId: event.target.value,
                      faculty:
                        facultyOptions.find(
                          (faculty) => faculty.id === event.target.value,
                        )?.name ?? "",
                    })
                  }
                >
                  <option value="">Choose faculty</option>
                  {facultyOptions.filter((faculty) => !selectedSubject?.facultyPersonId || faculty.id === selectedSubject.facultyPersonId).map((faculty) => (
                    <option key={faculty.id} value={faculty.id}>
                      {faculty.name}
                    </option>
                  ))}
                </Select>
                {selectedSubject?.facultyPersonId ? <small>Assigned in Courses · {selectedDept?.name}, semester {form.semester}</small> : null}
              </div>
            </div>
          </fieldset>
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteScheduleSlot(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete this class?"
        itemName={deleteTarget?.subject}
        itemDetail={deleteTarget ? `${deleteTarget.day} / ${deleteTarget.startTime} - ${deleteTarget.endTime} / ${deleteTarget.room}` : undefined}
        description="This class will be removed from the weekly timetable. Other classes will stay as scheduled."
        confirmLabel="Delete class"
        tone="danger"
      />
    </div>
  );
};

export default SchedulePage;
