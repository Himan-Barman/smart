import '../styles/academicCalendar.css';
import { ErrorState, LoadingState } from '../components/ui';
import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Archive,
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Edit3,
  Eye,
  FlaskConical,
  History,
  Info,
  Megaphone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { api, type CalendarResponse } from '../api';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  OFFICIAL_GOVERNMENT_HOLIDAYS,
  WEST_BENGAL_HOLIDAYS_2026,
  classifyLeaveSource,
  isGovernmentLeave,
} from '../data/governmentHolidays';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  DatePicker,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
  type BadgeVariant,
} from '../components/ui';

type EventType = 'academic' | 'exam' | 'holiday' | 'event' | 'registration';
type CalendarFilterType = 'all' | EventType;
type LeavePreset =
  | 'Govt Holiday'
  | 'Institutional Leave'
  | 'Academic Break'
  | 'Special Leave';

interface CalEvent {
  id: string;
  title: string;
  startDate: string;
  endDate?: string;
  type: EventType;
  description?: string;
}

interface SemesterData {
  id?: string;
  num: number;
  label: string;
  startDate: string;
  endDate: string;
  events: CalEvent[];
}

interface AcademicYear {
  id: string;
  year: string;
  currentYear: boolean;
  semesters: SemesterData[];
}

const mapCalendarResponse = (response: CalendarResponse): AcademicYear[] =>
  response.map((year) => ({
    id: year.id,
    year: year.year,
    currentYear: year.currentYear,
    semesters: year.semesters.map((semester) => ({
      id: semester.id,
      num: semester.num,
      label: semester.label,
      startDate: semester.startDate,
      endDate: semester.endDate,
      events: semester.events.map((event) => ({
        id: event.id,
        title: event.title,
        startDate: event.startDate,
        endDate: event.endDate,
        type: event.type,
        description: event.description,
      })),
    })),
  }));

const TYPE_CONFIG: Record<
  EventType,
  {
    label: string;
    shortLabel: string;
    color: string;
    bg: string;
    border: string;
    badgeVariant: BadgeVariant;
    Icon: React.FC<{ size?: number }>;
  }
> = {
  academic: {
    label: 'Academic',
    shortLabel: 'Academic',
    color: 'var(--color-primary)',
    bg: 'var(--color-primary-light)',
    border: 'var(--color-primary-subtle)',
    badgeVariant: 'info',
    Icon: BookOpen,
  },
  exam: {
    label: 'Examination',
    shortLabel: 'Exams',
    color: 'var(--color-danger)',
    bg: 'var(--color-danger-bg)',
    border: 'var(--color-danger-border)',
    badgeVariant: 'danger',
    Icon: FlaskConical,
  },
  holiday: {
    label: 'Leaves & Holidays',
    shortLabel: 'Holiday / Leave',
    color: 'var(--color-success)',
    bg: 'var(--color-success-bg)',
    border: 'var(--color-success-border)',
    badgeVariant: 'success',
    Icon: Coffee,
  },
  event: {
    label: 'Campus Event',
    shortLabel: 'Events',
    color: 'var(--color-amber-text)',
    bg: 'var(--color-amber-light)',
    border: 'var(--color-warning-border)',
    badgeVariant: 'warning',
    Icon: Megaphone,
  },
  registration: {
    label: 'Registration',
    shortLabel: 'Registration',
    color: 'var(--color-teal)',
    bg: 'var(--color-teal-light)',
    border: 'var(--color-success-border)',
    badgeVariant: 'teal',
    Icon: Award,
  },
};

const BASE_INITIAL_DATA: AcademicYear[] = [
  {
    id: 'ay-2026',
    year: '2026-2027',
    currentYear: true,
    semesters: [
      {
        num: 1,
        label: 'Odd Semester (Jul – Nov 2026)',
        startDate: '2026-07-21',
        endDate: '2026-11-30',
        events: [
          {
            id: 'e1',
            title: 'Semester Begins',
            startDate: '2026-07-21',
            type: 'academic',
            description: 'All departments commence classes',
          },
          {
            id: 'e2',
            title: 'Last Date for Admission',
            startDate: '2026-08-05',
            type: 'registration',
            description: 'Final date for new student enrollment',
          },
          {
            id: 'e3',
            title: 'Mid-Sem Exams',
            startDate: '2026-09-15',
            endDate: '2026-09-25',
            type: 'exam',
            description: 'Internal assessment for all semesters',
          },
          {
            id: 'e4',
            title: 'Independence Day',
            startDate: '2026-08-15',
            type: 'holiday',
            description: 'West Bengal Government public holiday, List-I',
          },
          {
            id: 'e5',
            title: 'Tech Symposium',
            startDate: '2026-10-10',
            endDate: '2026-10-12',
            type: 'event',
            description: 'Annual inter-college technical event',
          },
          {
            id: 'e6',
            title: 'End-Sem Exams',
            startDate: '2026-11-10',
            endDate: '2026-11-30',
            type: 'exam',
            description: 'Final exams for Odd Semester',
          },
        ],
      },
      {
        num: 2,
        label: 'Even Semester (Jan – May 2027)',
        startDate: '2027-01-03',
        endDate: '2027-05-31',
        events: [
          {
            id: 'e7',
            title: 'Semester Begins',
            startDate: '2027-01-03',
            type: 'academic',
            description: 'Even semester commences',
          },
          {
            id: 'e8',
            title: 'Republic Day',
            startDate: '2027-01-26',
            type: 'holiday',
            description: 'National Public Holiday under N.I. Act (List-I)',
          },
          {
            id: 'e9',
            title: 'Mid-Sem Exams',
            startDate: '2027-03-03',
            endDate: '2027-03-12',
            type: 'exam',
            description: 'Internal assessment',
          },
          {
            id: 'e10',
            title: 'Cultural Fest',
            startDate: '2027-02-20',
            endDate: '2027-02-22',
            type: 'event',
            description: 'Annual cultural event',
          },
          {
            id: 'e11',
            title: 'End-Sem Exams',
            startDate: '2027-04-28',
            endDate: '2027-05-20',
            type: 'exam',
            description: 'Final exams for Even Semester',
          },
          {
            id: 'e12',
            title: 'Summer Break',
            startDate: '2027-05-21',
            endDate: '2027-05-31',
            type: 'holiday',
            description: 'Academic Break · Annual summer recess',
          },
        ],
      },
    ],
  },
  {
    id: 'ay-2025',
    year: '2025-2026',
    currentYear: false,
    semesters: [
      {
        num: 1,
        label: 'Odd Semester (Jul – Nov 2025)',
        startDate: '2025-07-22',
        endDate: '2025-11-28',
        events: [
          { id: 'p1', title: 'Semester Began', startDate: '2025-07-22', type: 'academic' },
          { id: 'p2', title: 'Mid-Sem Exams', startDate: '2025-09-16', endDate: '2025-09-26', type: 'exam' },
          {
            id: 'p3',
            title: 'Independence Day',
            startDate: '2025-08-15',
            type: 'holiday',
            description: 'National Public Holiday under N.I. Act (List-I)',
          },
          { id: 'p4', title: 'Tech Symposium', startDate: '2025-10-08', endDate: '2025-10-10', type: 'event' },
          { id: 'p5', title: 'End-Sem Exams', startDate: '2025-11-08', endDate: '2025-11-28', type: 'exam' },
        ],
      },
      {
        num: 2,
        label: 'Even Semester (Jan – May 2026)',
        startDate: '2026-01-05',
        endDate: '2026-05-30',
        events: [
          { id: 'p6', title: 'Semester Began', startDate: '2026-01-05', type: 'academic' },
          { id: 'p7', title: 'Mid-Sem Exams', startDate: '2026-03-02', endDate: '2026-03-11', type: 'exam' },
          { id: 'p8', title: 'End-Sem Exams', startDate: '2026-04-27', endDate: '2026-05-18', type: 'exam' },
        ],
      },
    ],
  },
];

// ── Date & Merge Utilities ───────────────────────────────────────────────────
const parseYmd = (ymd: string): Date => {
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return new Date(ymd);
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
};

const toYmd = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const fmtDate = (d: string) => {
  if (!d) return '';
  return parseYmd(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const fmtLongDate = (d: string) => {
  if (!d) return '';
  return parseYmd(d).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const fmtShortDayMonth = (d: string) => {
  const date = parseYmd(d);
  return {
    day: date.getDate(),
    month: date.toLocaleDateString('en-IN', { month: 'short' }),
    weekday: date.toLocaleDateString('en-IN', { weekday: 'short' }),
  };
};

const countInclusiveDays = (start: string, end?: string): number => {
  if (!end || end === start) return 1;
  const diffMs = parseYmd(end).getTime() - parseYmd(start).getTime();
  return Math.max(1, Math.round(diffMs / 86400000) + 1);
};

const eventOverlapsDate = (ev: CalEvent, dateStr: string): boolean => {
  if (!ev.endDate || ev.endDate === ev.startDate) return ev.startDate === dateStr;
  return dateStr >= ev.startDate && dateStr <= ev.endDate;
};

const eventOverlapsMonth = (ev: CalEvent, year: number, monthIndex: number): boolean => {
  const monthStart = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const monthEnd = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  const evEnd = ev.endDate || ev.startDate;
  return ev.startDate <= monthEnd && evEnd >= monthStart;
};

const getDaysArray = (year: number, month: number) => {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const days: Array<number | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);
  return days;
};

const getMonthsInRange = (startDate: string, endDate: string) => {
  if (!startDate || !endDate) return [new Date()];
  const start = parseYmd(startDate);
  const end = parseYmd(endDate);
  const months: Date[] = [];
  const curr = new Date(start.getFullYear(), start.getMonth(), 1);
  const last = new Date(end.getFullYear(), end.getMonth(), 1);

  while (curr <= last) {
    months.push(new Date(curr));
    curr.setMonth(curr.getMonth() + 1);
  }
  return months.length > 0 ? months : [new Date()];
};

const normalizeText = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

const mergeOfficialHolidaysIntoYears = (
  years: AcademicYear[],
): { years: AcademicYear[]; added: number; existing: number; outside: number } => {
  const cloned: AcademicYear[] = years.map((y) => ({
    ...y,
    semesters: y.semesters.map((s) => ({ ...s, events: [...s.events] })),
  }));

  let added = 0;
  let existing = 0;
  let outside = 0;

  for (const holiday of OFFICIAL_GOVERNMENT_HOLIDAYS) {
    let targetSem: SemesterData | undefined;
    for (const year of cloned) {
      targetSem = year.semesters.find(
        (sem) => Boolean(sem.startDate && sem.endDate) && holiday.date >= sem.startDate && holiday.date <= sem.endDate,
      );
      if (targetSem) break;
    }

    if (!targetSem) {
      outside += 1;
      continue;
    }

    const dup = targetSem.events.find(
      (ev) =>
        ev.type === 'holiday' &&
        ev.startDate === holiday.date &&
        (normalizeText(ev.title) === normalizeText(holiday.title) ||
          normalizeText(ev.title).includes(normalizeText(holiday.title.split('/')[0]))),
    );

    if (dup) {
      existing += 1;
      continue;
    }

    targetSem.events.push({
      id: holiday.id,
      title: holiday.title,
      startDate: holiday.date,
      type: 'holiday',
      description: holiday.description,
    });
    added += 1;
  }

  return { years: cloned, added, existing, outside };
};

const INITIAL_DATA: AcademicYear[] = mergeOfficialHolidaysIntoYears(BASE_INITIAL_DATA).years;

const formatSemMonthLabel = (semNum: number, startDate: string, endDate: string) => {
  const baseName = semNum === 1 ? 'Odd Semester' : 'Even Semester';
  if (!startDate || !endDate) return baseName;
  const s = parseYmd(startDate);
  const e = parseYmd(endDate);
  const sm = s.toLocaleDateString('en-IN', { month: 'short' });
  const em = e.toLocaleDateString('en-IN', { month: 'short' });
  const yearLabel = s.getFullYear() === e.getFullYear() ? `${e.getFullYear()}` : `${s.getFullYear()}–${e.getFullYear()}`;
  return `${baseName} (${sm} – ${em} ${yearLabel})`;
};

// ── Day Summary Modal ────────────────────────────────────────────────────────
const DaySummaryModal: React.FC<{
  dateStr: string;
  events: CalEvent[];
  onClose: () => void;
  isAdmin: boolean;
  onAddEvent: (dateStr: string, defaultType?: EventType) => void;
  onInspectOrEditEvent: (ev: CalEvent) => void;
}> = ({ dateStr, events, onClose, isAdmin, onAddEvent, onInspectOrEditEvent }) => {
  const d = parseYmd(dateStr);
  const isSunday = d.getDay() === 0;

  return (
    <Modal
      open
      onClose={onClose}
      title={`${d.getDate()} ${d.toLocaleString('en-IN', { month: 'long' })}`}
      subtitle={`${fmtLongDate(dateStr)}${isSunday ? ' · Weekly Holiday (Sunday)' : ''}`}
      icon={<CalendarDays size={18} />}
      size="sm"
      footer={
        isAdmin ? (
          <>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="outline"
              leftIcon={<Coffee size={14} />}
              onClick={() => {
                onClose();
                onAddEvent(dateStr, 'holiday');
              }}
            >
              Add Leave
            </Button>
            <Button
              variant="primary"
              leftIcon={<Plus size={15} />}
              onClick={() => {
                onClose();
                onAddEvent(dateStr, 'academic');
              }}
            >
              Add Event
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      <div className="acal-modal-stack">
        {events.length === 0 ? (
          <EmptyState
            icon={<Info size={20} />}
            title={isSunday ? 'Sunday · Campus Closed' : 'Regular Instructional Day'}
            description={
              isSunday
                ? 'No examinations or special institutional notices logged on this Sunday.'
                : 'No academic events or holidays scheduled on this date.'
            }
          />
        ) : (
          events.map((ev) => {
            const cfg = TYPE_CONFIG[ev.type];
            const Icon = cfg.Icon;
            const leaveTag = ev.type === 'holiday' ? classifyLeaveSource(ev.title, ev.description) : null;
            return (
              <button
                key={ev.id}
                type="button"
                className="acal-day-event"
                style={{
                  background: cfg.bg,
                  borderColor: cfg.border,
                }}
                onClick={() => {
                  onClose();
                  onInspectOrEditEvent(ev);
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: cfg.color }}>{ev.title}</span>
                  <StatusBadge variant={cfg.badgeVariant} label={leaveTag ?? cfg.shortLabel} icon={<Icon size={12} />} />
                </div>
                {ev.description ? (
                  <p style={{ fontSize: 12.5, color: 'var(--color-text-secondary)', margin: '6px 0 0', lineHeight: 1.45 }}>
                    {ev.description}
                  </p>
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </Modal>
  );
};

// ── Read-Only Event / Leave Inspection Modal (Faculty & Students) ────────────
const EventDetailModal: React.FC<{
  event: Partial<CalEvent>;
  semesterLabel?: string;
  onClose: () => void;
}> = ({ event, semesterLabel, onClose }) => {
  const type = event.type || 'academic';
  const cfg = TYPE_CONFIG[type];
  const Icon = cfg.Icon;
  const days = event.startDate ? countInclusiveDays(event.startDate, event.endDate) : 1;
  const leaveSource =
    type === 'holiday' && event.title ? classifyLeaveSource(event.title, event.description) : null;

  return (
    <Modal
      open
      onClose={onClose}
      title={event.title || 'Calendar Entry'}
      subtitle={semesterLabel ? `${semesterLabel} · View Only` : 'Official Academic Calendar Entry · View Only'}
      icon={<Icon size={18} />}
      size="sm"
      footer={
        <Button variant="primary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="acal-detail-modal">
        <div className="acal-detail-modal__badges">
          <StatusBadge variant={cfg.badgeVariant} label={cfg.label} icon={<Icon size={12} />} />
          {leaveSource ? <StatusBadge variant="neutral" label={leaveSource} /> : null}
          <StatusBadge variant="info" label="View Only" icon={<Eye size={12} />} />
        </div>

        <div className="acal-detail-modal__grid">
          <div className="acal-detail-modal__field">
            <span>{event.endDate && event.endDate !== event.startDate ? 'Start Date' : 'Date'}</span>
            <strong>{event.startDate ? fmtLongDate(event.startDate) : '—'}</strong>
          </div>
          <div className="acal-detail-modal__field">
            <span>{event.endDate && event.endDate !== event.startDate ? 'End Date & Duration' : 'Duration'}</span>
            <strong>
              {event.endDate && event.endDate !== event.startDate
                ? `${fmtDate(event.endDate)} (${days} days)`
                : `${days} Day`}
            </strong>
          </div>
        </div>

        <div className="acal-detail-modal__desc">
          {event.description
            ? event.description
            : type === 'holiday'
              ? 'Official notified holiday / leave in the institutional academic calendar.'
              : 'Scheduled institutional milestone in the academic calendar.'}
        </div>
      </div>
    </Modal>
  );
};

// ── Admin Event & Leave Editor Modal ─────────────────────────────────────────
const LEAVE_PRESETS: Array<{ label: LeavePreset; desc: string }> = [
  { label: 'Govt Holiday', desc: 'West Bengal Government holiday' },
  { label: 'Institutional Leave', desc: 'Institutional Leave · Approved campus holiday' },
  { label: 'Academic Break', desc: 'Academic Break · Scheduled recess period' },
  { label: 'Special Leave', desc: 'Special Leave · Administrative campus closure' },
];

interface SemesterTargetOption {
  yearId: string;
  semNum: number;
  label: string;
  sem: SemesterData;
}

const EventEditorModal: React.FC<{
  event?: Partial<CalEvent>;
  initialDate?: string;
  initialType?: EventType;
  semester?: SemesterData;
  availableSemesters?: SemesterTargetOption[];
  selectedTarget?: { yearId: string; semNum: number };
  onSave: (targetYearId: string, targetSemNum: number, ev: Omit<CalEvent, 'id'>) => void;
  onClose: () => void;
  onDelete?: () => void | Promise<void>;
}> = ({
  event,
  initialDate,
  initialType,
  semester,
  availableSemesters,
  selectedTarget,
  onSave,
  onClose,
  onDelete,
}) => {
  const [targetKey, setTargetKey] = useState<string>(() => {
    if (selectedTarget) return `${selectedTarget.yearId}::${selectedTarget.semNum}`;
    const first = availableSemesters?.[0];
    return first ? `${first.yearId}::${first.semNum}` : '';
  });

  const activeTarget = useMemo(() => {
    if (availableSemesters && availableSemesters.length > 0) {
      const found = availableSemesters.find((opt) => `${opt.yearId}::${opt.semNum}` === targetKey);
      return found ?? availableSemesters[0];
    }
    return undefined;
  }, [availableSemesters, targetKey]);

  const effectiveSem = activeTarget?.sem ?? semester;

  const [form, setForm] = useState<Omit<CalEvent, 'id'>>({
    title: event?.title || '',
    startDate: event?.startDate || initialDate || effectiveSem?.startDate || '',
    endDate: event?.endDate || '',
    type: event?.type || initialType || 'academic',
    description: event?.description || '',
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const upd = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const handleTargetChange = (nextKey: string) => {
    setTargetKey(nextKey);
    const next = availableSemesters?.find((opt) => `${opt.yearId}::${opt.semNum}` === nextKey);
    if (next && (!form.startDate || form.startDate < next.sem.startDate || form.startDate > next.sem.endDate)) {
      setForm((prev) => ({
        ...prev,
        startDate: next.sem.startDate,
        endDate: '',
      }));
    }
  };

  const validationError = useMemo(() => {
    if (!form.title.trim()) return 'Enter a title for this calendar event or leave.';
    if (!form.startDate) return 'Select a start date.';
    const effectiveEnd = form.endDate || form.startDate;
    if (effectiveEnd < form.startDate) return 'End date cannot be earlier than start date.';
    if (effectiveSem?.startDate && effectiveSem?.endDate) {
      if (form.startDate < effectiveSem.startDate || effectiveEnd > effectiveSem.endDate) {
        return `Dates must stay inside ${effectiveSem.label}: ${fmtDate(effectiveSem.startDate)} – ${fmtDate(effectiveSem.endDate)}.`;
      }
    }
    return '';
  }, [form, effectiveSem]);

  const applyLeavePreset = (preset: LeavePreset, defaultDesc: string) => {
    setForm((prev) => ({
      ...prev,
      type: 'holiday',
      description: prev.description?.trim() ? prev.description : defaultDesc,
      title: prev.title.trim() ? prev.title : preset === 'Academic Break' ? 'Semester Break' : prev.title,
    }));
  };

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={event?.id ? `Edit ${form.type === 'holiday' ? 'Leave / Holiday' : 'Event'}` : form.type === 'holiday' ? 'Schedule Leave / Holiday' : 'New Academic Event'}
        subtitle={effectiveSem ? `${effectiveSem.label} (${fmtDate(effectiveSem.startDate)} – ${fmtDate(effectiveSem.endDate)})` : 'Configure calendar dates and official leave details'}
        icon={form.type === 'holiday' ? <Coffee size={18} /> : <CalendarDays size={18} />}
        footer={
          <>
            {onDelete ? (
              <Button
                variant="destructive"
                leftIcon={<Trash2 size={15} />}
                onClick={() => setConfirmDelete(true)}
                style={{ marginRight: 'auto' }}
              >
                Delete
              </Button>
            ) : null}
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              leftIcon={<Check size={15} />}
              onClick={() => {
                if (validationError) {
                  toast.error(validationError);
                  return;
                }
                const targetYearId = activeTarget?.yearId ?? selectedTarget?.yearId;
                const targetSemNum = activeTarget?.semNum ?? selectedTarget?.semNum;
                if (!targetYearId || !targetSemNum) {
                  toast.error('Select a target semester.');
                  return;
                }
                onSave(targetYearId, targetSemNum, {
                  ...form,
                  title: form.title.trim(),
                  endDate: form.endDate || undefined,
                  description: form.description?.trim() || undefined,
                });
              }}
              disabled={Boolean(validationError)}
            >
              {event?.id ? 'Save Changes' : form.type === 'holiday' ? 'Save Leave' : 'Add Event'}
            </Button>
          </>
        }
      >
        <div className="ui-form-stack">
          {!event?.id && availableSemesters && availableSemesters.length > 1 ? (
            <Select
              label="Target Semester"
              value={targetKey}
              onChange={(e) => handleTargetChange(e.target.value)}
            >
              {availableSemesters.map((opt) => (
                <option key={`${opt.yearId}::${opt.semNum}`} value={`${opt.yearId}::${opt.semNum}`}>
                  {opt.label}
                </option>
              ))}
            </Select>
          ) : null}

          <div className="ui-field">
            <span className="ui-field__label">Category</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(Object.keys(TYPE_CONFIG) as EventType[]).map((t) => {
                const cfg = TYPE_CONFIG[t];
                const active = form.type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => upd('type', t)}
                    className={`acal-filter-chip ${active ? 'is-active' : ''}`}
                    style={
                      active
                        ? { background: cfg.bg, borderColor: cfg.color, color: cfg.color }
                        : undefined
                    }
                  >
                    {cfg.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {form.type === 'holiday' ? (
            <div className="ui-field">
              <span className="ui-field__label">Leave Classification</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {LEAVE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="acal-filter-chip"
                    onClick={() => applyLeavePreset(preset.label, preset.desc)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <Input
            label={form.type === 'holiday' ? 'Leave / Holiday Name' : 'Event Title'}
            value={form.title}
            onChange={(e) => upd('title', e.target.value)}
            placeholder={
              form.type === 'holiday'
                ? 'e.g. Foundation Day Holiday / Special Recess'
                : 'e.g. Mid-Semester Examinations'
            }
          />

          <div className="acal-form-two">
            <DatePicker
              label="Start Date"
              value={form.startDate}
              min={effectiveSem?.startDate}
              max={effectiveSem?.endDate}
              onChange={(e) => upd('startDate', e.target.value)}
            />
            <DatePicker
              label="End Date"
              hint="Optional (single-day leave if empty)"
              value={form.endDate || ''}
              min={form.startDate || effectiveSem?.startDate}
              max={effectiveSem?.endDate}
              onChange={(e) => upd('endDate', e.target.value)}
            />
          </div>

          <Textarea
            label="Official Note / Description"
            hint="Optional"
            value={form.description || ''}
            onChange={(e) => upd('description', e.target.value)}
            placeholder={
              form.type === 'holiday'
                ? 'Notification reference, List-I / List-II status, or closure details...'
                : 'Short description of this academic milestone...'
            }
            rows={3}
          />

          {validationError && form.title ? (
            <p className="ui-field__error" role="alert">
              {validationError}
            </p>
          ) : null}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await onDelete?.();
          setConfirmDelete(false);
        }}
        tone="danger"
        title="Delete this calendar entry?"
        itemName={form.title || 'Untitled entry'}
        description="This entry will be removed from the academic calendar for everyone."
        confirmLabel="Delete Entry"
      />
    </>
  );
};

// ── Admin Session Modal (Create / Edit Academic Year & Semesters) ────────────
const SessionModal: React.FC<{
  year?: AcademicYear;
  onSave: (payload: {
    label: string;
    isCurrent: boolean;
    oddStart: string;
    oddEnd: string;
    evenStart: string;
    evenEnd: string;
  }) => void;
  onClose: () => void;
}> = ({ year, onSave, onClose }) => {
  const oddSem = year?.semesters.find((s) => s.num === 1);
  const evenSem = year?.semesters.find((s) => s.num === 2);

  const [label, setLabel] = useState(year?.year || '2027-2028');
  const [isCurrent, setIsCurrent] = useState(year?.currentYear ?? true);
  const [oddStart, setOddStart] = useState(oddSem?.startDate || '2027-07-19');
  const [oddEnd, setOddEnd] = useState(oddSem?.endDate || '2027-11-30');
  const [evenStart, setEvenStart] = useState(evenSem?.startDate || '2028-01-03');
  const [evenEnd, setEvenEnd] = useState(evenSem?.endDate || '2028-05-31');

  const error = useMemo(() => {
    if (label.trim().length < 4) return 'Academic year label must be at least 4 characters (e.g., 2027-2028).';
    if (!oddStart || !oddEnd || !evenStart || !evenEnd) return 'All semester start and end dates are required.';
    if (oddStart > oddEnd) return 'Odd semester end date must be after its start date.';
    if (evenStart > evenEnd) return 'Even semester end date must be after its start date.';
    return '';
  }, [label, oddStart, oddEnd, evenStart, evenEnd]);

  return (
    <Modal
      open
      onClose={onClose}
      title={year ? `Edit Academic Session · ${year.year}` : 'New Academic Session'}
      subtitle="Configure academic year label and semester date boundaries"
      icon={<CalendarPlus size={18} />}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            leftIcon={<Check size={15} />}
            disabled={Boolean(error)}
            onClick={() => {
              if (error) {
                toast.error(error);
                return;
              }
              onSave({
                label: label.trim(),
                isCurrent,
                oddStart,
                oddEnd,
                evenStart,
                evenEnd,
              });
            }}
          >
            {year ? 'Update Session' : 'Create Session'}
          </Button>
        </>
      }
    >
      <div className="ui-form-stack">
        <Input
          label="Academic Year Label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. 2027-2028"
        />

        <div className="acal-form-two">
          <DatePicker label="Odd Semester Start" value={oddStart} onChange={(e) => setOddStart(e.target.value)} />
          <DatePicker label="Odd Semester End" value={oddEnd} onChange={(e) => setOddEnd(e.target.value)} />
        </div>

        <div className="acal-form-two">
          <DatePicker label="Even Semester Start" value={evenStart} onChange={(e) => setEvenStart(e.target.value)} />
          <DatePicker label="Even Semester End" value={evenEnd} onChange={(e) => setEvenEnd(e.target.value)} />
        </div>

        <label className="acal-check-row">
          <input
            type="checkbox"
            checked={isCurrent}
            onChange={(e) => setIsCurrent(e.target.checked)}
          />
          <span>Set as Active Current Academic Session</span>
        </label>

        {error ? (
          <p className="ui-field__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
};

// ── Semester Calendar Workbench ──────────────────────────────────────────────
const SemesterCalendarDetail: React.FC<{
  year: AcademicYear;
  sem: SemesterData;
  onBack: () => void;
  isAdmin: boolean;
  onAddEvent: (dateStr?: string, defaultType?: EventType) => void;
  onOpenEvent: (ev: CalEvent) => void;
}> = ({ year, sem, onBack, isAdmin, onAddEvent, onOpenEvent }) => {
  const months = useMemo(() => getMonthsInRange(sem.startDate, sem.endDate), [sem.startDate, sem.endDate]);
  const [monthIndex, setMonthIndex] = useState(() => {
    const now = new Date();
    const idx = months.findIndex((m) => m.getMonth() === now.getMonth() && m.getFullYear() === now.getFullYear());
    return idx >= 0 ? idx : 0;
  });

  useEffect(() => {
    if (monthIndex >= months.length) setMonthIndex(0);
  }, [monthIndex, months.length]);

  const [categoryFilter, setCategoryFilter] = useState<CalendarFilterType>('all');
  const [agendaScope, setAgendaScope] = useState<'month' | 'semester'>('month');
  const [dayDetailsDate, setDayDetailsDate] = useState<string | null>(null);

  const today = new Date();
  const todayStr = toYmd(today);
  const todayMonthIdx = months.findIndex(
    (m) => m.getMonth() === today.getMonth() && m.getFullYear() === today.getFullYear(),
  );

  const monthDate = months[monthIndex] ?? months[0];
  const yearNum = monthDate.getFullYear();
  const monthNum = monthDate.getMonth();
  const days = getDaysArray(yearNum, monthNum);
  const monthName = monthDate.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const filteredEvents = useMemo(() => {
    const list =
      categoryFilter === 'all' ? sem.events : sem.events.filter((ev) => ev.type === categoryFilter);
    return [...list].sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [categoryFilter, sem.events]);

  const agendaEvents = useMemo(() => {
    if (agendaScope === 'semester') return filteredEvents;
    return filteredEvents.filter((ev) => eventOverlapsMonth(ev, yearNum, monthNum));
  }, [agendaScope, filteredEvents, monthNum, yearNum]);

  const countsByType = useMemo(() => {
    const counts: Record<EventType, number> = {
      academic: 0,
      exam: 0,
      holiday: 0,
      event: 0,
      registration: 0,
    };
    sem.events.forEach((ev) => {
      counts[ev.type] += 1;
    });
    return counts;
  }, [sem.events]);

  const prevMonth = () => setMonthIndex((prev) => Math.max(0, prev - 1));
  const nextMonth = () => setMonthIndex((prev) => Math.min(months.length - 1, prev + 1));

  return (
    <div className="acal-wrap">
      <div className="acal-detail-head">
        <div className="acal-detail-head__left">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft size={15} />} onClick={onBack}>
            Back
          </Button>
          <div className="acal-detail-head__titles">
            <h2>{sem.label}</h2>
            <p>
              Academic Year {year.year} · {fmtDate(sem.startDate)} – {fmtDate(sem.endDate)} · {sem.events.length} entries
            </p>
          </div>
        </div>

        <div className="acal-detail-head__actions">
          <span className={`acal-access-pill ${isAdmin ? 'acal-access-pill--admin' : ''}`}>
            {isAdmin ? <ShieldCheck size={13} /> : <Eye size={13} />}
            <span>{isAdmin ? 'Admin Edit Mode' : 'View Only'}</span>
          </span>
          {isAdmin ? (
            <>
              <Button variant="outline" size="sm" leftIcon={<Coffee size={14} />} onClick={() => onAddEvent(undefined, 'holiday')}>
                Add Leave
              </Button>
              <Button variant="primary" size="sm" leftIcon={<Plus size={15} />} onClick={() => onAddEvent(undefined, 'academic')}>
                Add Event
              </Button>
            </>
          ) : null}
        </div>
      </div>

      <div className="acal-workbench">
        <Card>
          <CardHeader
            title={monthName}
            subtitle={`Month ${monthIndex + 1} of ${months.length} · ${sem.events.filter((ev) => eventOverlapsMonth(ev, yearNum, monthNum)).length} items this month`}
            icon={<CalendarDays size={17} color="var(--color-primary)" />}
            action={
              <div className="acal-cal-nav">
                {todayMonthIdx >= 0 ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setMonthIndex(todayMonthIdx)}
                    disabled={monthIndex === todayMonthIdx}
                  >
                    Today
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<ChevronLeft size={15} />}
                  aria-label="Previous month"
                  onClick={prevMonth}
                  disabled={monthIndex === 0}
                />
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<ChevronRight size={15} />}
                  aria-label="Next month"
                  onClick={nextMonth}
                  disabled={monthIndex === months.length - 1}
                />
              </div>
            }
          />
          <CardBody flush>
            <div className="acal-cal-month-strip" role="tablist" aria-label="Semester months">
              {months.map((m, idx) => {
                const count = sem.events.filter((ev) =>
                  eventOverlapsMonth(ev, m.getFullYear(), m.getMonth()),
                ).length;
                const active = idx === monthIndex;
                return (
                  <button
                    key={`${m.getFullYear()}-${m.getMonth()}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`acal-month-pill ${active ? 'is-active' : ''}`}
                    onClick={() => setMonthIndex(idx)}
                  >
                    <span>{m.toLocaleDateString('en-IN', { month: 'short' })}</span>
                    {count > 0 ? <span className="acal-month-pill__count">{count}</span> : null}
                  </button>
                );
              })}
            </div>

            <div className="acal-cal-filter-bar" role="group" aria-label="Filter calendar categories">
              <button
                type="button"
                className={`acal-filter-chip ${categoryFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => setCategoryFilter('all')}
              >
                All ({sem.events.length})
              </button>
              {(Object.keys(TYPE_CONFIG) as EventType[]).map((type) => {
                const cfg = TYPE_CONFIG[type];
                const active = categoryFilter === type;
                return (
                  <button
                    key={type}
                    type="button"
                    className={`acal-filter-chip ${active ? 'is-active' : ''}`}
                    style={active ? { background: cfg.bg, borderColor: cfg.border, color: cfg.color } : undefined}
                    onClick={() => setCategoryFilter(active ? 'all' : type)}
                  >
                    <span className="acal-preview-row__dot" style={{ background: cfg.color }} aria-hidden="true" />
                    <span>
                      {cfg.shortLabel} ({countsByType[type]})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="acal-cal-grid-scroll">
              <div className="acal-cal-grid">
                {dayNames.map((d) => (
                  <div
                    key={d}
                    className={`acal-cal-weekday ${d === 'Sun' ? 'acal-cal-weekday--sun' : ''}`}
                  >
                    {d}
                  </div>
                ))}

                {days.map((d, i) => {
                  if (!d) return <div key={`empty-${i}`} className="acal-cal-cell acal-cal-cell--off" />;

                  const cellDateStr = `${yearNum}-${String(monthNum + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                  const isToday = cellDateStr === todayStr;
                  const isSunday = i % 7 === 0;
                  const dayEvents = filteredEvents.filter((ev) => eventOverlapsDate(ev, cellDateStr));
                  const hasHoliday = sem.events.some((ev) => ev.type === 'holiday' && eventOverlapsDate(ev, cellDateStr));

                  const visibleEvents = dayEvents.slice(0, 3);
                  const hiddenCount = dayEvents.length - visibleEvents.length;

                  return (
                    <button
                      key={cellDateStr}
                      type="button"
                      className={[
                        'acal-cal-cell',
                        isSunday ? 'acal-cal-cell--sun' : '',
                        hasHoliday ? 'acal-cal-cell--holiday' : '',
                        isToday ? 'acal-cal-cell--today' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => setDayDetailsDate(cellDateStr)}
                    >
                      <div className="acal-cal-cell__num-row">
                        {isAdmin ? (
                          <span className="acal-cal-cell__add" aria-hidden="true">
                            <Plus size={11} />
                          </span>
                        ) : null}
                        <span className="acal-cal-cell__num">{d}</span>
                      </div>

                      <div className="acal-cal-events">
                        {visibleEvents.map((ev) => {
                          const cfg = TYPE_CONFIG[ev.type];
                          const isStart = ev.startDate === cellDateStr;
                          const spans = Boolean(ev.endDate && ev.endDate !== ev.startDate);
                          return (
                            <div
                              key={ev.id}
                              className="acal-cal-pill"
                              style={{
                                background: cfg.bg,
                                color: cfg.color,
                                borderColor: cfg.border,
                              }}
                              title={ev.title}
                            >
                              {!spans || isStart || d === 1 ? ev.title : `· ${ev.title}`}
                            </div>
                          );
                        })}
                        {hiddenCount > 0 ? (
                          <div className="acal-cal-pill acal-cal-pill--more">+{hiddenCount} more</div>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={agendaScope === 'month' ? `${monthDate.toLocaleString('en-IN', { month: 'long' })} Schedule` : 'Semester Timeline'}
            subtitle={`${agendaEvents.length} ${agendaEvents.length === 1 ? 'item' : 'items'} shown`}
            icon={<Clock size={17} color="var(--color-teal)" />}
            action={
              <div className="acal-mini-switch" role="tablist" aria-label="Agenda scope">
                <button
                  type="button"
                  role="tab"
                  aria-selected={agendaScope === 'month'}
                  className={agendaScope === 'month' ? 'is-active' : ''}
                  onClick={() => setAgendaScope('month')}
                >
                  Month
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={agendaScope === 'semester'}
                  className={agendaScope === 'semester' ? 'is-active' : ''}
                  onClick={() => setAgendaScope('semester')}
                >
                  All
                </button>
              </div>
            }
          />
          <CardBody flush>
            {agendaEvents.length === 0 ? (
              <div style={{ padding: 20 }}>
                <EmptyState
                  icon={<CalendarDays size={18} />}
                  title={agendaScope === 'month' ? 'No entries this month' : 'No matching entries'}
                  description={
                    agendaScope === 'month'
                      ? 'Try switching to "All" or another category filter.'
                      : 'Events and leaves added for this semester will appear here.'
                  }
                />
              </div>
            ) : (
              <div className="acal-agenda-list">
                {agendaEvents.map((ev) => {
                  const cfg = TYPE_CONFIG[ev.type];
                  const Icon = cfg.Icon;
                  const short = fmtShortDayMonth(ev.startDate);
                  const isHoliday = ev.type === 'holiday';
                  const leaveTag = isHoliday ? classifyLeaveSource(ev.title, ev.description) : null;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      className="acal-agenda-row"
                      onClick={() => onOpenEvent(ev)}
                    >
                      <div className="acal-agenda-row__left">
                        <div
                          className={`acal-agenda-date ${isHoliday ? 'acal-agenda-date--holiday' : ''}`}
                          aria-hidden="true"
                        >
                          <strong>{short.day}</strong>
                          <span>{short.month}</span>
                        </div>
                        <div className="acal-agenda-info">
                          <strong>{ev.title}</strong>
                          <small>
                            {short.weekday} · {fmtDate(ev.startDate)}
                            {ev.endDate && ev.endDate !== ev.startDate ? ` – ${fmtDate(ev.endDate)}` : ''}
                            {leaveTag ? ` · ${leaveTag}` : ''}
                          </small>
                        </div>
                      </div>
                      <StatusBadge variant={cfg.badgeVariant} label={cfg.shortLabel} icon={<Icon size={12} />} />
                    </button>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {dayDetailsDate ? (
        <DaySummaryModal
          dateStr={dayDetailsDate}
          events={sem.events.filter((ev) => eventOverlapsDate(ev, dayDetailsDate))}
          onClose={() => setDayDetailsDate(null)}
          isAdmin={isAdmin}
          onAddEvent={onAddEvent}
          onInspectOrEditEvent={onOpenEvent}
        />
      ) : null}
    </div>
  );
};

// ── Unified Official Govt & Campus Leaves Directory Tab ──────────────────────
interface UnifiedLeaveRow {
  key: string;
  id?: string;
  title: string;
  startDate: string;
  endDate?: string;
  description?: string;
  sourceLabel: ReturnType<typeof classifyLeaveSource>;
  semester?: SemesterData;
  year?: AcademicYear;
  syncedEvent?: CalEvent;
  coverageLabel: string;
  coverageVariant: BadgeVariant;
}

const GovtLeavesDirectory: React.FC<{
  years: AcademicYear[];
  isAdmin: boolean;
  syncingHolidays: boolean;
  onSyncGovtHolidays: () => void;
  onAddCustomLeave: (yearId: string, semNum: number) => void;
  onOpenEvent: (yearId: string, semNum: number, ev: CalEvent) => void;
  onInspectCatalogHoliday: (entry: UnifiedLeaveRow) => void;
}> = ({
  years,
  isAdmin,
  syncingHolidays,
  onSyncGovtHolidays,
  onAddCustomLeave,
  onOpenEvent,
  onInspectCatalogHoliday,
}) => {
  const [yearFilter, setYearFilter] = useState<'all' | '2026' | '2025' | '2027'>('2026');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'list1' | 'list2' | 'campus'>('all');
  const [query, setQuery] = useState('');

  const findSemesterForDate = (dateStr: string) => {
    for (const year of years) {
      const sem = year.semesters.find(
        (s) => Boolean(s.startDate && s.endDate) && dateStr >= s.startDate && dateStr <= s.endDate,
      );
      if (sem) return { year, sem };
    }
    return null;
  };

  const rows = useMemo<UnifiedLeaveRow[]>(() => {
    const map = new Map<string, UnifiedLeaveRow>();

    // 1) All logged holiday/leave events currently in academic sessions
    for (const year of years) {
      for (const sem of year.semesters) {
        for (const ev of sem.events) {
          if (ev.type !== 'holiday') continue;
          const key = `${ev.startDate}::${normalizeText(ev.title.split('/')[0])}`;
          map.set(key, {
            key,
            id: ev.id,
            title: ev.title,
            startDate: ev.startDate,
            endDate: ev.endDate,
            description: ev.description,
            sourceLabel: classifyLeaveSource(ev.title, ev.description),
            semester: sem,
            year,
            syncedEvent: ev,
            coverageLabel: `${sem.num === 1 ? 'Odd Sem' : 'Even Sem'} (${year.year})`,
            coverageVariant: 'success',
          });
        }
      }
    }

    // 2) Official Govt Leave catalog entries (2026 48 WB Govt Holidays + 2025/2027 national leaves)
    for (const entry of OFFICIAL_GOVERNMENT_HOLIDAYS) {
      const key = `${entry.date}::${normalizeText(entry.title.split('/')[0])}`;
      if (map.has(key)) continue;

      const match = findSemesterForDate(entry.date);
      map.set(key, {
        key,
        id: entry.id,
        title: entry.title,
        startDate: entry.date,
        description: entry.description,
        sourceLabel: classifyLeaveSource(entry.title, entry.description),
        semester: match?.sem,
        year: match?.year,
        coverageLabel: match ? 'Pending Admin Sync' : 'Inter-Semester Break',
        coverageVariant: match ? 'warning' : 'neutral',
      });
    }

    return Array.from(map.values()).sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [years]);

  const pendingSyncCount = useMemo(
    () => rows.filter((r) => r.coverageLabel === 'Pending Admin Sync').length,
    [rows],
  );

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (yearFilter !== 'all' && !row.startDate.startsWith(`${yearFilter}-`)) return false;
      if (scopeFilter === 'list1' && row.sourceLabel !== 'Govt Holiday (List-I)' && row.sourceLabel !== 'National Holiday') {
        return false;
      }
      if (scopeFilter === 'list2' && row.sourceLabel !== 'Govt Holiday (List-II)') return false;
      if (scopeFilter === 'campus' && isGovernmentLeave(row.title, row.description)) return false;
      if (q) {
        const hay = `${row.title} ${row.description || ''} ${row.sourceLabel} ${fmtDate(row.startDate)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, rows, scopeFilter, yearFilter]);

  const groupedByMonth = useMemo(() => {
    const groups = new Map<string, { label: string; items: UnifiedLeaveRow[] }>();
    for (const item of filteredRows) {
      const d = parseYmd(item.startDate);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      const group = groups.get(monthKey);
      if (group) group.items.push(item);
      else groups.set(monthKey, { label, items: [item] });
    }
    return Array.from(groups.entries());
  }, [filteredRows]);

  const defaultAdminTarget = useMemo(() => {
    const current = years.find((y) => y.currentYear) ?? years[0];
    const sem = current?.semesters[0];
    return current && sem ? { yearId: current.id, semNum: sem.num } : null;
  }, [years]);

  return (
    <section className="acal-section">
      <div className="acal-section__head">
        <div className="acal-section__title-row">
          <Building2 size={17} color="var(--color-success)" aria-hidden="true" />
          <h2>Government &amp; Official Leaves Directory</h2>
          <StatusBadge variant="success" label={`${WEST_BENGAL_HOLIDAYS_2026.length} Official 2026 Govt Holidays`} />
        </div>
        {isAdmin ? (
          <div className="acal-section__actions">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw size={14} />}
              onClick={onSyncGovtHolidays}
              disabled={syncingHolidays}
            >
              {syncingHolidays ? 'Syncing...' : pendingSyncCount > 0 ? `Sync ${pendingSyncCount} Pending` : 'Sync Govt Leaves'}
            </Button>
            {defaultAdminTarget ? (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus size={14} />}
                onClick={() => onAddCustomLeave(defaultAdminTarget.yearId, defaultAdminTarget.semNum)}
              >
                Add Leave / Holiday
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="acal-leave-toolbar">
        <div className="acal-leave-filters">
          {(
            [
              { id: '2026', label: '2026 Govt List' },
              { id: 'all', label: 'All Years' },
              { id: '2025', label: '2025' },
              { id: '2027', label: '2027' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`acal-filter-chip ${yearFilter === item.id ? 'is-active' : ''}`}
              onClick={() => setYearFilter(item.id)}
            >
              {item.label}
            </button>
          ))}

          {(
            [
              { id: 'all', label: 'All Leaves' },
              { id: 'list1', label: 'Govt List-I / National' },
              { id: 'list2', label: 'Govt List-II' },
              { id: 'campus', label: 'Campus & Breaks' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`acal-filter-chip ${scopeFilter === item.id ? 'is-active' : ''}`}
              onClick={() => setScopeFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search holiday or month..."
          ariaLabel="Search government and institutional leaves"
          className="acal-leave-search"
        />
      </div>

      {groupedByMonth.length === 0 ? (
        <EmptyState
          icon={<Coffee size={20} />}
          title="No leaves match your filters"
          description="Try clearing the search term or switching year / list filters."
        />
      ) : (
        <div className="acal-leave-groups">
          {groupedByMonth.map(([monthKey, group]) => (
            <Card key={monthKey}>
              <CardHeader
                title={group.label}
                subtitle={`${group.items.length} ${group.items.length === 1 ? 'holiday' : 'holidays'}`}
                icon={<CalendarDays size={16} color="var(--color-success)" />}
              />
              <CardBody flush>
                <div className="acal-leave-list">
                  {group.items.map((item) => {
                    const short = fmtShortDayMonth(item.startDate);
                    const isGov = isGovernmentLeave(item.title, item.description);
                    return (
                      <div key={item.key} className="acal-leave-row">
                        <div className="acal-leave-row__left">
                          <div className="acal-agenda-date acal-agenda-date--holiday" aria-hidden="true">
                            <strong>{short.day}</strong>
                            <span>{short.month}</span>
                          </div>
                          <div className="acal-leave-row__copy">
                            <strong>{item.title}</strong>
                            <span>
                              {short.weekday}, {fmtDate(item.startDate)}
                              {item.endDate && item.endDate !== item.startDate ? ` – ${fmtDate(item.endDate)}` : ''}
                              {item.description ? ` · ${item.description}` : ''}
                            </span>
                          </div>
                        </div>

                        <div className="acal-leave-row__meta">
                          <StatusBadge
                            variant={isGov ? 'success' : 'teal'}
                            label={item.sourceLabel}
                          />
                          <StatusBadge variant={item.coverageVariant} label={item.coverageLabel} />
                          {item.syncedEvent && item.year && item.semester ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onOpenEvent(item.year!.id, item.semester!.num, item.syncedEvent!)}
                            >
                              {isAdmin ? 'Edit' : 'View'}
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onInspectCatalogHoliday(item)}
                            >
                              View
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
};

// ── Main Academic Calendar View ──────────────────────────────────────────────
export type AcademicCalendarTab = 'current' | 'leaves' | 'records';

export interface AcademicCalendarTabCounts {
  current: number;
  leaves: number;
  records: number;
}

interface AcademicCalendarViewProps {
  onBackToSchedule?: () => void;
  activeTab?: AcademicCalendarTab;
  onTabChange?: (tab: AcademicCalendarTab) => void;
  tabNavTick?: number;
  onCountsChange?: (counts: AcademicCalendarTabCounts) => void;
}

const AcademicCalendarView: React.FC<AcademicCalendarViewProps> = ({
  onBackToSchedule,
  activeTab: controlledTab,
  onTabChange,
  tabNavTick = 0,
  onCountsChange,
}) => {
  const { setCurrentPage } = useApp();
  const { currentUser, isDemoSession } = useAuth();
  const isAdmin = currentUser?.role === 'admin';

  const [data, setData] = useState<AcademicYear[]>(isDemoSession ? INITIAL_DATA : []);
  const [internalTab, setInternalTab] = useState<AcademicCalendarTab>('current');
  const isControlledTab = controlledTab !== undefined;
  const activeTab = isControlledTab ? controlledTab : internalTab;
  const setActiveTab = (next: AcademicCalendarTab) => {
    if (onTabChange) onTabChange(next);
    else setInternalTab(next);
  };

  const [calendarError, setCalendarError] = useState(false);
  const [calendarLoading, setCalendarLoading] = useState(!isDemoSession);
  const [reloadTick, setReloadTick] = useState(0);

  const [syncingHolidays, setSyncingHolidays] = useState(false);

  const [eventModal, setEventModal] = useState<{
    yearId?: string;
    semNum?: number;
    event?: Partial<CalEvent>;
    initialDate?: string;
    initialType?: EventType;
    readOnlyCatalog?: boolean;
    semesterLabel?: string;
  } | null>(null);

  const [sessionModal, setSessionModal] = useState<{ mode: 'create' | 'edit'; year?: AcademicYear } | null>(null);
  const [deleteSessionTarget, setDeleteSessionTarget] = useState<AcademicYear | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<{ yearId: string; semNum: number } | null>(null);

  useBreadcrumbs(
    (() => {
      const tabLabel =
        activeTab === 'current'
          ? 'Current Session'
          : activeTab === 'leaves'
            ? 'Govt & Leave List'
            : 'Past Records';
      const steps: NavTrailStep[] = [
        {
          label: 'Timetable',
          onClick: () => {
            setSelectedSemester(null);
            if (onBackToSchedule) onBackToSchedule();
            else setCurrentPage('schedule');
          },
        },
        {
          label: 'Academic Calendar',
          onClick: () => {
            setSelectedSemester(null);
            setActiveTab('current');
          },
        },
        {
          label: tabLabel,
          onClick: selectedSemester ? () => setSelectedSemester(null) : undefined,
        },
      ];
      if (selectedSemester) {
        const activeYear = data.find((y) => y.id === selectedSemester.yearId);
        const activeSem = activeYear?.semesters.find((s) => s.num === selectedSemester.semNum);
        if (activeYear && activeSem) {
          steps.push({ label: `${activeYear.year} · ${activeSem.label}` });
        }
      }
      return steps;
    })(),
    [activeTab, selectedSemester, data, onBackToSchedule, setCurrentPage],
  );

  useEffect(() => {
    const loadCalendar = async () => {
      if (isDemoSession) return;
      setCalendarLoading(true);
      setCalendarError(false);
      try {
        const response = await api.calendar.list();
        setData(mapCalendarResponse(response));
      } catch {
        setCalendarError(true);
      } finally {
        setCalendarLoading(false);
      }
    };

    void loadCalendar();
  }, [isDemoSession, reloadTick]);

  const hasBackendIds = !isDemoSession;

  const currentSession = data.find((y) => y.currentYear);
  const pastSessions = data.filter((y) => !y.currentYear).sort((a, b) => b.year.localeCompare(a.year));

  useEffect(() => {
    if (tabNavTick > 0) {
      setSelectedSemester(null);
    }
  }, [tabNavTick]);

  useEffect(() => {
    onCountsChange?.({
      current: currentSession?.semesters.length ?? 0,
      leaves: WEST_BENGAL_HOLIDAYS_2026.length,
      records: pastSessions.length,
    });
  }, [currentSession, pastSessions.length, onCountsChange]);

  const currentTotalEvents = useMemo(
    () => currentSession?.semesters.reduce((sum, s) => sum + s.events.length, 0) ?? 0,
    [currentSession],
  );

  const currentHolidayCount = useMemo(
    () =>
      currentSession?.semesters.reduce(
        (sum, s) => sum + s.events.filter((e) => e.type === 'holiday').length,
        0,
      ) ?? 0,
    [currentSession],
  );

  const handleSaveSession = async (payload: {
    label: string;
    isCurrent: boolean;
    oddStart: string;
    oddEnd: string;
    evenStart: string;
    evenEnd: string;
  }) => {
    if (!isAdmin) return;
    const isEdit = sessionModal?.mode === 'edit' && sessionModal.year;

    if (hasBackendIds) {
      try {
        if (isEdit && sessionModal.year) {
          const response = await api.calendar.updateYear(sessionModal.year.id, {
            label: payload.label,
            isCurrent: payload.isCurrent,
            semesters: [
              { semNum: 1, startDate: payload.oddStart, endDate: payload.oddEnd },
              { semNum: 2, startDate: payload.evenStart, endDate: payload.evenEnd },
            ],
          });
          setData(mapCalendarResponse(response));
          toast.success(`Updated academic session ${payload.label}`);
        } else {
          const response = await api.calendar.createYear({
            label: payload.label,
            isCurrent: payload.isCurrent,
            semesters: [
              { semNum: 1, startDate: payload.oddStart, endDate: payload.oddEnd },
              { semNum: 2, startDate: payload.evenStart, endDate: payload.evenEnd },
            ],
          });
          setData(mapCalendarResponse(response));
          setActiveTab('current');
          toast.success(`Added academic session ${payload.label}`);
        }
        window.dispatchEvent(new Event('smart-campus-notifications-updated'));
        setSessionModal(null);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Unable to save academic session');
      }
      return;
    }

    setData((prev) => {
      const normalizedPrev = payload.isCurrent ? prev.map((y) => ({ ...y, currentYear: false })) : prev;
      if (isEdit && sessionModal.year) {
        return normalizedPrev.map((y) =>
          y.id !== sessionModal.year!.id
            ? y
            : {
                ...y,
                year: payload.label,
                currentYear: payload.isCurrent,
                semesters: y.semesters.map((sem) =>
                  sem.num === 1
                    ? {
                        ...sem,
                        label: formatSemMonthLabel(1, payload.oddStart, payload.oddEnd),
                        startDate: payload.oddStart,
                        endDate: payload.oddEnd,
                      }
                    : {
                        ...sem,
                        label: formatSemMonthLabel(2, payload.evenStart, payload.evenEnd),
                        startDate: payload.evenStart,
                        endDate: payload.evenEnd,
                      },
                ),
              },
        );
      }

      const newYear: AcademicYear = {
        id: `ay-${Date.now()}`,
        year: payload.label,
        currentYear: payload.isCurrent,
        semesters: [
          {
            num: 1,
            label: formatSemMonthLabel(1, payload.oddStart, payload.oddEnd),
            startDate: payload.oddStart,
            endDate: payload.oddEnd,
            events: [{ id: `ev-${Date.now()}-1`, title: 'Semester Begins', startDate: payload.oddStart, type: 'academic' }],
          },
          {
            num: 2,
            label: formatSemMonthLabel(2, payload.evenStart, payload.evenEnd),
            startDate: payload.evenStart,
            endDate: payload.evenEnd,
            events: [{ id: `ev-${Date.now()}-2`, title: 'Semester Begins', startDate: payload.evenStart, type: 'academic' }],
          },
        ],
      };
      return [newYear, ...normalizedPrev];
    });
    if (!isEdit) setActiveTab('current');
    setSessionModal(null);
    toast.success(isEdit ? `Updated session ${payload.label}` : `Created session ${payload.label}`);
  };

  const confirmDeleteSession = async () => {
    if (!deleteSessionTarget || !isAdmin) return;
    const target = deleteSessionTarget;

    if (hasBackendIds) {
      try {
        await api.calendar.deleteYear(target.id);
        const response = await api.calendar.list();
        setData(mapCalendarResponse(response));
        window.dispatchEvent(new Event('smart-campus-notifications-updated'));
        toast.success(`Deleted academic session ${target.year}`);
        setDeleteSessionTarget(null);
      } catch (error) {
        throw error;
      }
      return;
    }

    setData((prev) => prev.filter((y) => y.id !== target.id));
    toast.success(`Deleted academic session ${target.year}`);
    setDeleteSessionTarget(null);
  };

  const handleSyncGovernmentHolidays = async () => {
    if (!isAdmin) return;
    setSyncingHolidays(true);

    if (hasBackendIds) {
      try {
        const response = await api.calendar.syncGovernmentHolidays();
        setData(mapCalendarResponse(response.calendar));
        window.dispatchEvent(new Event('smart-campus-notifications-updated'));
        toast.success(
          `Government holidays synced: ${response.created} added, ${response.existing} already present, ${response.skipped} in vacation breaks.`,
        );
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Unable to sync government holidays');
      } finally {
        setSyncingHolidays(false);
      }
      return;
    }

    const merged = mergeOfficialHolidaysIntoYears(data);
    setData(merged.years);
    setSyncingHolidays(false);
    toast.success(
      `Government holidays synced: ${merged.added} added, ${merged.existing} already present, ${merged.outside} in vacation breaks.`,
    );
  };

  const saveEvent = async (
    yearId: string,
    semNum: number,
    eventId: string | undefined,
    evData: Omit<CalEvent, 'id'>,
  ) => {
    if (!isAdmin) return;
    const targetYear = data.find((year) => year.id === yearId);
    const targetSem = targetYear?.semesters.find((semester) => semester.num === semNum);
    const semesterId = targetSem?.id;

    if (!eventId && targetSem) {
      const eventsOnDate = targetSem.events.filter((e) => e.startDate === evData.startDate).length;
      if (eventsOnDate >= 5) {
        toast.error('Maximum of 5 events are allowed on a single date.');
        return;
      }
    }

    if (semesterId) {
      try {
        const response = eventId
          ? await api.calendar.updateEvent(eventId, {
              semesterId,
              title: evData.title,
              startDate: evData.startDate,
              endDate: evData.endDate,
              type: evData.type,
              description: evData.description,
            })
          : await api.calendar.createEvent({
              semesterId,
              title: evData.title,
              startDate: evData.startDate,
              endDate: evData.endDate,
              type: evData.type,
              description: evData.description,
            });
        setData(mapCalendarResponse(response));
        window.dispatchEvent(new Event('smart-campus-notifications-updated'));
        toast.success(eventId ? 'Calendar entry updated' : 'Calendar entry added');
        setEventModal(null);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Unable to save calendar entry');
      }
      return;
    }

    setData((prev) =>
      prev.map((y) =>
        y.id !== yearId
          ? y
          : {
              ...y,
              semesters: y.semesters.map((s) => {
                if (s.num !== semNum) return s;
                if (eventId) {
                  return { ...s, events: s.events.map((e) => (e.id === eventId ? { ...e, ...evData } : e)) };
                }
                return { ...s, events: [...s.events, { id: `ev-${Date.now()}`, ...evData }] };
              }),
            },
      ),
    );
    toast.success(eventId ? 'Calendar entry updated' : 'Calendar entry added');
    setEventModal(null);
  };

  const deleteEvent = async (yearId: string, semNum: number, eventId: string) => {
    if (!isAdmin) return;
    const targetYear = data.find((year) => year.id === yearId);
    const targetSem = targetYear?.semesters.find((semester) => semester.num === semNum);

    if (targetSem?.id) {
      try {
        await api.calendar.deleteEvent(eventId);
        const response = await api.calendar.list();
        setData(mapCalendarResponse(response));
        window.dispatchEvent(new Event('smart-campus-notifications-updated'));
        toast.success('Calendar entry deleted');
        setEventModal(null);
      } catch (error) {
        throw error;
      }
      return;
    }

    setData((prev) =>
      prev.map((y) =>
        y.id !== yearId
          ? y
          : {
              ...y,
              semesters: y.semesters.map((s) =>
                s.num !== semNum ? s : { ...s, events: s.events.filter((e) => e.id !== eventId) },
              ),
            },
      ),
    );
    toast.success('Calendar entry deleted');
    setEventModal(null);
  };

  const renderSemesterCard = (sem: SemesterData, yearId: string, isPast: boolean) => {
    const examCount = sem.events.filter((e) => e.type === 'exam').length;
    const holidayCount = sem.events.filter((e) => e.type === 'holiday').length;
    const academicCount = sem.events.length - examCount - holidayCount;
    const previewEvents = [...sem.events]
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 3);

    return (
      <button
        key={sem.num}
        type="button"
        className={`acal-sem-card ${isPast ? 'acal-sem-card--past' : ''}`}
        onClick={() => setSelectedSemester({ yearId, semNum: sem.num })}
      >
        <div className="acal-sem-card__head">
          <div className="acal-sem-card__lead">
            <span className="acal-sem-card__icon" aria-hidden="true">
              <BookOpen size={18} />
            </span>
            <div>
              <h3 className="acal-sem-card__title">{sem.label}</h3>
              {sem.startDate && sem.endDate ? (
                <span className="acal-sem-card__range">
                  <Clock size={12} aria-hidden="true" />
                  {fmtDate(sem.startDate)} – {fmtDate(sem.endDate)}
                </span>
              ) : null}
            </div>
          </div>
          <StatusBadge
            variant={isPast ? 'neutral' : 'info'}
            label={`${sem.events.length} ${sem.events.length === 1 ? 'Entry' : 'Entries'}`}
          />
        </div>

        <div className="acal-sem-card__preview">
          <div className="acal-sem-card__counts">
            {examCount > 0 ? (
              <span
                className="acal-mini-pill"
                style={{ background: TYPE_CONFIG.exam.bg, color: TYPE_CONFIG.exam.color }}
              >
                {examCount} {examCount === 1 ? 'Exam' : 'Exams'}
              </span>
            ) : null}
            {holidayCount > 0 ? (
              <span
                className="acal-mini-pill"
                style={{ background: TYPE_CONFIG.holiday.bg, color: TYPE_CONFIG.holiday.color }}
              >
                {holidayCount} {holidayCount === 1 ? 'Leave / Holiday' : 'Leaves & Holidays'}
              </span>
            ) : null}
            {academicCount > 0 ? (
              <span
                className="acal-mini-pill"
                style={{ background: TYPE_CONFIG.academic.bg, color: TYPE_CONFIG.academic.color }}
              >
                {academicCount} Academic &amp; Events
              </span>
            ) : null}
          </div>

          {previewEvents.length > 0 ? (
            <div className="acal-preview-list">
              {previewEvents.map((ev) => {
                const cfg = TYPE_CONFIG[ev.type];
                return (
                  <div key={ev.id} className="acal-preview-row">
                    <span className="acal-preview-row__title">
                      <span className="acal-preview-row__dot" style={{ background: cfg.color }} aria-hidden="true" />
                      <span>{ev.title}</span>
                    </span>
                    <span className="acal-preview-row__date">{fmtDate(ev.startDate)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No milestones logged yet</span>
          )}
        </div>

        <div className="acal-sem-card__foot">
          <span className="acal-sem-card__meta">Semester {sem.num} Calendar</span>
          <span className="acal-sem-card__cta">
            View Calendar <ChevronRight size={14} aria-hidden="true" />
          </span>
        </div>
      </button>
    );
  };

  const activeDetailYear = selectedSemester ? data.find((y) => y.id === selectedSemester.yearId) : undefined;
  const activeDetailSem =
    activeDetailYear && selectedSemester
      ? activeDetailYear.semesters.find((s) => s.num === selectedSemester.semNum)
      : undefined;

  const modalSemester = useMemo(() => {
    if (!eventModal?.yearId || !eventModal?.semNum) return undefined;
    return data
      .find((y) => y.id === eventModal.yearId)
      ?.semesters.find((s) => s.num === eventModal.semNum);
  }, [data, eventModal]);

  const allSemesterTargets = useMemo<SemesterTargetOption[]>(() => {
    const ordered = [...data].sort((a, b) => Number(b.currentYear) - Number(a.currentYear) || b.year.localeCompare(a.year));
    const list: SemesterTargetOption[] = [];
    for (const yr of ordered) {
      for (const sem of yr.semesters) {
        list.push({
          yearId: yr.id,
          semNum: sem.num,
          label: `${yr.year} · ${sem.label}`,
          sem,
        });
      }
    }
    return list;
  }, [data]);

  const modalSemesterLabel = useMemo(() => {
    if (eventModal?.semesterLabel) return eventModal.semesterLabel;
    if (!eventModal?.yearId || !modalSemester) return undefined;
    const yr = data.find((y) => y.id === eventModal.yearId);
    return yr ? `${modalSemester.label} · ${yr.year}` : modalSemester.label;
  }, [data, eventModal, modalSemester]);

  if (calendarLoading) return <LoadingState />;
  if (calendarError) return <ErrorState title="Calendar unavailable" description="We could not load your academic calendar." onRetry={() => setReloadTick(tick => tick + 1)} />;

  return (
    <div className="acal-wrap">
      {activeDetailYear && activeDetailSem ? (
        <SemesterCalendarDetail
          year={activeDetailYear}
          sem={activeDetailSem}
          onBack={() => setSelectedSemester(null)}
          isAdmin={isAdmin}
          onAddEvent={(dateStr, defaultType) =>
            setEventModal({
              yearId: activeDetailYear.id,
              semNum: activeDetailSem.num,
              initialDate: dateStr,
              initialType: defaultType,
            })
          }
          onOpenEvent={(ev) =>
            setEventModal({
              yearId: activeDetailYear.id,
              semNum: activeDetailSem.num,
              event: ev,
            })
          }
        />
      ) : (
        <>
          <div className="acal-overview-metrics">
            <div className="acal-metric-card">
              <div className="acal-metric-card__icon" aria-hidden="true">
                <CalendarDays size={18} />
              </div>
              <div className="acal-metric-card__copy">
                <strong>{currentSession ? currentSession.year : 'Not Configured'}</strong>
                <span>Active Academic Session</span>
              </div>
            </div>

            <div className="acal-metric-card">
              <div className="acal-metric-card__icon acal-metric-card__icon--teal" aria-hidden="true">
                <CheckCircle2 size={18} />
              </div>
              <div className="acal-metric-card__copy">
                <strong>{currentTotalEvents}</strong>
                <span>Active Session Milestones</span>
              </div>
            </div>

            <div className="acal-metric-card">
              <div className="acal-metric-card__icon acal-metric-card__icon--sage" aria-hidden="true">
                <Coffee size={18} />
              </div>
              <div className="acal-metric-card__copy">
                <strong>{currentHolidayCount > 0 ? currentHolidayCount : WEST_BENGAL_HOLIDAYS_2026.length}</strong>
                <span>Govt &amp; Campus Leaves</span>
              </div>
            </div>

            <div className="acal-metric-card">
              <div className="acal-metric-card__icon acal-metric-card__icon--amber" aria-hidden="true">
                {isAdmin ? <ShieldCheck size={18} /> : <Eye size={18} />}
              </div>
              <div className="acal-metric-card__copy">
                <strong>{isAdmin ? 'Admin Controls' : 'View Only'}</strong>
                <span>{isAdmin ? 'Manage Sessions & Leaves' : 'Set by Administration'}</span>
              </div>
            </div>
          </div>

          {!isControlledTab || isAdmin ? (
            <div className="acal-toolbar">
              {!isControlledTab ? (
                <Tabs
                  ariaLabel="Academic calendar views"
                  activeTab={activeTab}
                  onChange={(id) => setActiveTab(id as AcademicCalendarTab)}
                  tabs={[
                    {
                      id: 'current',
                      label: 'Current Session',
                      icon: <CalendarDays size={14} />,
                      badge: currentSession?.semesters.length ?? 0,
                    },
                    {
                      id: 'leaves',
                      label: 'Govt & Leave List',
                      icon: <Coffee size={14} />,
                      badge: WEST_BENGAL_HOLIDAYS_2026.length,
                    },
                    {
                      id: 'records',
                      label: 'Past Records',
                      icon: <History size={14} />,
                      badge: pastSessions.length,
                    },
                  ]}
                />
              ) : (
                <span className="acal-access-pill acal-access-pill--admin">
                  <ShieldCheck size={13} />
                  <span>Session &amp; Leave Administration</span>
                </span>
              )}

              {isAdmin ? (
                <div className="acal-toolbar__actions">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw size={14} />}
                    onClick={handleSyncGovernmentHolidays}
                    disabled={syncingHolidays}
                  >
                    {syncingHolidays ? 'Syncing...' : 'Sync Govt Holidays'}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<CalendarPlus size={14} />}
                    onClick={() => setSessionModal({ mode: 'create' })}
                  >
                    Add Session
                  </Button>
                </div>
              ) : (
                <span className="acal-access-pill">
                  <Eye size={13} />
                  <span>Read-Only Calendar · Official Institutional Schedule</span>
                </span>
              )}
            </div>
          ) : null}

          {activeTab === 'current' ? (
            <section className="acal-section">
              <div className="acal-section__head">
                <div className="acal-section__title-row">
                  <h2>{currentSession ? `Academic Year ${currentSession.year}` : 'No Active Session'}</h2>
                  {currentSession ? <StatusBadge variant="success" label="Active Session" /> : null}
                </div>
                {currentSession && isAdmin ? (
                  <div className="acal-section__actions">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Edit3 size={13} />}
                      onClick={() => setSessionModal({ mode: 'edit', year: currentSession })}
                    >
                      Edit Session
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      leftIcon={<Trash2 size={13} />}
                      onClick={() => setDeleteSessionTarget(currentSession)}
                    >
                      Delete
                    </Button>
                  </div>
                ) : null}
              </div>

              {currentSession ? (
                <div className="acal-sem-grid">
                  {currentSession.semesters.map((sem) => renderSemesterCard(sem, currentSession.id, false))}
                </div>
              ) : (
                <EmptyState
                  icon={<CalendarDays size={20} />}
                  title="No Current Session"
                  description="There is no active academic session configured right now."
                />
              )}
            </section>
          ) : null}

          {activeTab === 'leaves' ? (
            <GovtLeavesDirectory
              years={data}
              isAdmin={isAdmin}
              syncingHolidays={syncingHolidays}
              onSyncGovtHolidays={handleSyncGovernmentHolidays}
              onAddCustomLeave={(yearId, semNum) =>
                setEventModal({ yearId, semNum, initialType: 'holiday' })
              }
              onOpenEvent={(yearId, semNum, ev) =>
                setEventModal({ yearId, semNum, event: ev })
              }
              onInspectCatalogHoliday={(item) =>
                setEventModal({
                  readOnlyCatalog: true,
                  semesterLabel:
                    item.year && item.semester
                      ? `${item.semester.label} · ${item.year.year}`
                      : 'Official West Bengal Govt Holiday Notification (2026)',
                  event: {
                    title: item.title,
                    startDate: item.startDate,
                    endDate: item.endDate,
                    type: 'holiday',
                    description: item.description,
                  },
                })
              }
            />
          ) : null}

          {activeTab === 'records' ? (
            <section className="acal-section">
              <div className="acal-section__head">
                <div className="acal-section__title-row">
                  <Archive size={16} color="var(--color-text-secondary)" aria-hidden="true" />
                  <h2>Archived Academic Records</h2>
                </div>
              </div>

              {pastSessions.length === 0 ? (
                <EmptyState
                  icon={<History size={20} />}
                  title="No Archived Records"
                  description="Past academic sessions will appear here automatically once they conclude."
                />
              ) : (
                pastSessions.map((session) => (
                  <div key={session.id} className="acal-section">
                    <div className="acal-section__head">
                      <div className="acal-section__title-row">
                        <History size={15} color="var(--color-text-muted)" aria-hidden="true" />
                        <h2>Academic Year {session.year}</h2>
                      </div>
                      {isAdmin ? (
                        <div className="acal-section__actions">
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<Edit3 size={13} />}
                            onClick={() => setSessionModal({ mode: 'edit', year: session })}
                          >
                            Edit Session
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            leftIcon={<Trash2 size={13} />}
                            onClick={() => setDeleteSessionTarget(session)}
                          >
                            Delete
                          </Button>
                        </div>
                      ) : null}
                    </div>
                    <div className="acal-sem-grid">
                      {session.semesters.map((sem) => renderSemesterCard(sem, session.id, true))}
                    </div>
                  </div>
                ))
              )}
            </section>
          ) : null}
        </>
      )}

      {eventModal ? (
        isAdmin && !eventModal.readOnlyCatalog && eventModal.yearId && eventModal.semNum ? (
          <EventEditorModal
            event={eventModal.event}
            initialDate={eventModal.initialDate}
            initialType={eventModal.initialType}
            semester={modalSemester}
            availableSemesters={activeTab === 'leaves' ? allSemesterTargets : undefined}
            selectedTarget={{ yearId: eventModal.yearId, semNum: eventModal.semNum }}
            onSave={(targetYearId, targetSemNum, ev) =>
              saveEvent(targetYearId, targetSemNum, eventModal.event?.id, ev)
            }
            onClose={() => setEventModal(null)}
            onDelete={
              eventModal.event?.id
                ? () => deleteEvent(eventModal.yearId!, eventModal.semNum!, eventModal.event!.id!)
                : undefined
            }
          />
        ) : (
          <EventDetailModal
            event={eventModal.event ?? { startDate: eventModal.initialDate, type: eventModal.initialType }}
            semesterLabel={modalSemesterLabel}
            onClose={() => setEventModal(null)}
          />
        )
      ) : null}

      {sessionModal && isAdmin ? (
        <SessionModal
          year={sessionModal.mode === 'edit' ? sessionModal.year : undefined}
          onSave={handleSaveSession}
          onClose={() => setSessionModal(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteSessionTarget)}
        onClose={() => setDeleteSessionTarget(null)}
        onConfirm={confirmDeleteSession}
        tone="danger"
        title="Delete this academic session?"
        itemName={deleteSessionTarget ? `Academic Year ${deleteSessionTarget.year}` : undefined}
        description={
          deleteSessionTarget
            ? `Permanently delete Academic Year ${deleteSessionTarget.year} along with all semesters, exams, and holiday records inside it?`
            : ''
        }
        confirmLabel="Delete Session"
      />
    </div>
  );
};

export default AcademicCalendarView;
