import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import { Scanner } from '@yudiel/react-qr-scanner';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle,
  Clock,
  Download,
  History,
  ListChecks,
  MapPin,
  Play,
  QrCode,
  RefreshCw,
  ScanLine,
  Square,
  TrendingUp,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { api } from '../../api';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { DEMO_ROSTER_STUDENTS } from '../../data/umsInstitutionalData';
import type { AttendanceRosterStudent, AttendanceSession, DayOfWeek, ScheduleSlot } from '../../types';
import { Button, Modal, SearchInput, Select, ErrorState } from '../../components/ui';
import './Attendance.css';

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const QR_REFRESH_SECONDS = 10;
const QR_REFRESH_LEAD_SECONDS = 1;
const QR_REFRESH_RETRY_MS = 2_500;
const QR_COUNTDOWN_TICK_MS = 250;

const normalize = (value?: string | null): string => (value ?? '').trim().toLowerCase();

const todayName = (): DayOfWeek | null => {
  const index = new Date().getDay();
  return index >= 1 && index <= 6 ? DAYS[index - 1] : null;
};

const timeToMinutes = (time: string): number => {
  const [hours = '0', minutes = '0'] = time.split(':');
  return Number(hours) * 60 + Number(minutes);
};

const sortSlots = (slots: ScheduleSlot[]): ScheduleSlot[] =>
  [...slots].sort((a, b) => {
    const dayDiff = DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
    if (dayDiff !== 0) return dayDiff;
    return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
  });

const sessionDate = (session: AttendanceSession): string => {
  const parsed = new Date(session.date);
  if (Number.isNaN(parsed.getTime())) return session.date;
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const classLabel = (slot: ScheduleSlot): string =>
  `${slot.day} ${slot.startTime}-${slot.endTime} · ${slot.course} Sem ${slot.semester}`;

const academicYearFor = (dateValue: string): string => {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Academic year';
  const year = date.getFullYear();
  const start = date.getMonth() >= 6 ? year : year - 1;
  return `${start}-${start + 1}`;
};

const presentCount = (session: AttendanceSession): number =>
  session.attendees.filter((record) => record.status === 'present').length;

const attendancePercent = (present: number, total: number): number =>
  total > 0 ? Math.round((present / total) * 100) : 0;

const subjectFor = (session: AttendanceSession, record?: AttendanceSession['attendees'][number]): string =>
  record?.subjectName ?? session.courseName;

const scopeFor = (session: AttendanceSession, record?: AttendanceSession['attendees'][number]): string => {
  const academicYear = record?.academicYear ?? academicYearFor(session.date);
  const year = record?.year ?? (session.semester ? Math.ceil(session.semester / 2) : undefined);
  const department = record?.department ?? session.department;
  const course = record?.course ?? session.course;
  const semester = record?.semester ?? session.semester;
  return `${academicYear} · Year ${year ?? '-'} · ${department} · ${course ?? 'Course'} Sem ${semester ?? '-'}`;
};

const recordTime = (record?: AttendanceSession['attendees'][number]): string => {
  if (!record?.markedAt) return record?.timestamp ?? '-';
  const date = new Date(record.markedAt);
  if (Number.isNaN(date.getTime())) return record.timestamp;
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

const recordMatchesUser = (
  record: AttendanceSession['attendees'][number],
  userId?: string,
  enrollmentNo?: string,
): boolean => {
  const keys = [userId, enrollmentNo].map(normalize).filter(Boolean);
  return keys.includes(normalize(record.studentId));
};

const qrSecondsLeft = (session: AttendanceSession | null): number => {
  if (!session?.qrExpiresAt) return 0;
  return Math.max(0, Math.ceil((new Date(session.qrExpiresAt).getTime() - Date.now()) / 1000));
};

const csvCell = (val: unknown): string => {
  const text = String(val ?? '').replace(/"/g, '""');
  return `"${text}"`;
};

const downloadCsv = (filename: string, headers: string[], rows: Array<Array<unknown>>) => {
  const lines = [headers.map(csvCell).join(','), ...rows.map((row) => row.map(csvCell).join(','))];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

type AttendanceStatus = 'present' | 'absent' | 'pending';
type ManualAttendanceMark = 'present' | 'absent';
type ModeFilter = 'all' | 'qr' | 'manual';

interface HeroStatItem {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  tone?: 'default' | 'green' | 'teal' | 'amber' | 'red';
}

const AttendanceStatusBadge: React.FC<{ status: AttendanceStatus }> = ({ status }) => (
  <span className={`attendance-status attendance-status--${status}`}>
    {status === 'present' ? <CheckCircle size={12} /> : status === 'absent' ? <UserX size={12} /> : <Clock size={12} />}
    {status}
  </span>
);

const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}> = ({ icon, title, body, action }) => (
  <div className="attendance-empty">
    <div className="attendance-empty__icon">{icon}</div>
    <h3>{title}</h3>
    <p>{body}</p>
    {action ? <div style={{ marginTop: 8 }}>{action}</div> : null}
  </div>
);

const AttendanceShell: React.FC<{
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  stats: HeroStatItem[];
  children: React.ReactNode;
}> = ({ title, subtitle, actions, stats, children }) => (
  <div className="page attendance-page">
    <section className="att-hero">
      <div className="att-hero__top">
        <div className="att-hero__content">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {actions ? <div className="att-hero__actions">{actions}</div> : null}
      </div>

      <div className="att-hero__stats">
        {stats.map((item) => (
          <div className="att-stat" key={item.label}>
            <div
              className={`att-stat__icon ${item.tone && item.tone !== 'default' ? `att-stat__icon--${item.tone}` : ''}`}
              aria-hidden="true"
            >
              {item.icon}
            </div>
            <div className="att-stat__copy">
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
    {children}
  </div>
);

const RatioProgressCell: React.FC<{ present: number; total: number }> = ({ present, total }) => {
  const safeTotal = Math.max(total, present);
  const pct = attendancePercent(present, safeTotal);
  return (
    <div className="att-ratio-cell">
      <div className="att-ratio-cell__top">
        <span>
          {present} / {safeTotal}
        </span>
        <span className="att-ratio-cell__pct">{pct}%</span>
      </div>
      <div className="att-ratio-bar" aria-hidden="true">
        <div
          className={`att-ratio-bar__fill ${pct >= 75 ? 'is-good' : 'is-low'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

const SessionDetailModal: React.FC<{
  session: AttendanceSession;
  onClose: () => void;
}> = ({ session, onClose }) => {
  const [query, setQuery] = useState('');
  const present = presentCount(session);
  const total = session.attendees.length;
  const pct = attendancePercent(present, total);

  const visibleAttendees = useMemo(() => {
    const q = normalize(query);
    if (!q) return session.attendees;
    return session.attendees.filter((r) =>
      [r.studentName, r.studentId].some((v) => normalize(v).includes(q)),
    );
  }, [query, session.attendees]);

  const handleExportSession = () => {
    downloadCsv(
      `attendance-${session.courseCode || 'session'}-${session.date}.csv`,
      ['Student Name', 'Student ID', 'Status', 'Marked At', 'Mode', 'Faculty', 'Room'],
      session.attendees.map((a) => [
        a.studentName,
        a.studentId,
        a.status,
        recordTime(a),
        session.mode.toUpperCase(),
        a.facultyName ?? session.faculty,
        a.room ?? session.room ?? '-',
      ]),
    );
    toast.success('Session roster exported');
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={subjectFor(session, session.attendees[0])}
      subtitle={`${session.courseCode} · ${sessionDate(session)} · ${session.faculty}`}
      icon={<Users size={18} />}
      size="md"
      footer={
        <>
          <Button variant="outline" size="sm" leftIcon={<Download size={14} />} onClick={handleExportSession} disabled={total === 0}>
            Export CSV
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="att-modal-summary">
        <div>
          <strong style={{ fontSize: 13.5, color: 'var(--color-text-primary)' }}>
            {present} / {total} Present ({pct}%)
          </strong>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
            {scopeFor(session, session.attendees[0])}
          </div>
        </div>
        <span className={`attendance-pill ${session.mode === 'manual' ? 'attendance-pill--manual' : ''}`}>
          {session.mode.toUpperCase()}
        </span>
      </div>

      {total > 4 ? (
        <div style={{ marginBottom: 12 }}>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Filter roster by student name or ID..."
            ariaLabel="Filter session roster"
          />
        </div>
      ) : null}

      {visibleAttendees.length === 0 ? (
        <EmptyState
          icon={<Users size={26} />}
          title="No student records"
          body={total === 0 ? 'No students checked into this session.' : 'No students match your search filter.'}
        />
      ) : (
        <div className="att-modal-roster">
          {visibleAttendees.map((record) => (
            <div className="attendance-roster__row" key={record.id}>
              <div className="attendance-avatar">{record.studentName.slice(0, 1).toUpperCase()}</div>
              <div>
                <strong>{record.studentName}</strong>
                <span>
                  {record.studentId} · {recordTime(record)}
                </span>
              </div>
              <AttendanceStatusBadge status={record.status} />
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
};

// ── Admin Attendance View ────────────────────────────────────────────────────
const AdminAttendanceView: React.FC = () => {
  const { departments, demoAttendanceSessions } = useApp();
  const { isDemoSession } = useAuth();
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);
  const [loading, setLoading] = useState(true);

  useBreadcrumbs(
    (() => {
      const trimmed = query.trim();
      const steps: NavTrailStep[] = [
        { label: 'Attendance', onClick: () => setQuery('') },
        { label: 'Sessions Overview', onClick: trimmed ? () => setQuery('') : undefined },
      ];
      if (trimmed) steps.push({ label: `Filter: ${trimmed}` });
      return steps;
    })(),
    [query],
  );

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      if (isDemoSession) {
        setSessions(demoAttendanceSessions);
        return;
      }
      setSessions(await api.attendance.listSessions());
    } catch {
      setSessions(demoAttendanceSessions);
    } finally {
      setLoading(false);
    }
  }, [demoAttendanceSessions, isDemoSession]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const filteredSessions = useMemo(() => {
    const key = normalize(query);
    return sessions.filter((session) => {
      if (modeFilter !== 'all' && session.mode !== modeFilter) return false;
      if (!key) return true;
      return (
        [session.courseName, session.courseCode, session.department, session.course, session.faculty, session.room].some(
          (value) => normalize(value).includes(key),
        ) ||
        session.attendees.some((record) =>
          [record.studentId, record.studentName].some((value) => normalize(value).includes(key)),
        )
      );
    });
  }, [modeFilter, query, sessions]);

  const totalRecords = sessions.reduce((sum, session) => sum + session.attendees.length, 0);
  const totalPresent = sessions.reduce((sum, session) => sum + presentCount(session), 0);
  const overallRate = attendancePercent(totalPresent, totalRecords);

  const handleExportLedger = () => {
    downloadCsv(
      'institutional-attendance-ledger.csv',
      ['Subject', 'Code', 'Department', 'Program', 'Semester', 'Faculty', 'Room', 'Mode', 'Present', 'Total', 'Date'],
      filteredSessions.map((s) => [
        s.courseName,
        s.courseCode,
        s.department,
        s.course || '-',
        s.semester ?? '-',
        s.faculty,
        s.room || '-',
        s.mode.toUpperCase(),
        presentCount(s),
        Math.max(s.attendees.length, presentCount(s)),
        sessionDate(s),
      ]),
    );
    toast.success(`Exported ${filteredSessions.length} sessions`);
  };

  return (
    <AttendanceShell
      title="Institutional Attendance"
      subtitle="Audit live QR sessions, manual class logs, and department-wide attendance participation."
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download size={15} />}
            onClick={handleExportLedger}
            disabled={filteredSessions.length === 0}
          >
            Export CSV
          </Button>
          <Button variant="outline" size="sm" leftIcon={<RefreshCw size={15} />} onClick={loadSessions}>
            Refresh
          </Button>
        </>
      }
      stats={[
        { icon: <CalendarDays size={18} />, value: sessions.length, label: 'Total Sessions' },
        { icon: <Users size={18} />, value: totalRecords, label: 'Attendance Marks', tone: 'teal' },
        { icon: <TrendingUp size={18} />, value: `${overallRate}%`, label: 'Overall Presence Rate', tone: 'green' },
        { icon: <BookOpen size={18} />, value: departments.length, label: 'Departments', tone: 'amber' },
      ]}
    >
      <div className="attendance-panel">
        <div className="attendance-panel__head">
          <div className="attendance-panel__head-left">
            <h3>Attendance Ledger</h3>
            <span className="attendance-panel__head-sub">
              {filteredSessions.length} {filteredSessions.length === 1 ? 'session' : 'sessions'} · Click a row to inspect student roster
            </span>
          </div>

          <div className="attendance-panel__head-controls">
            <div className="att-filter-pills" role="group" aria-label="Filter by mode">
              {(['all', 'qr', 'manual'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`att-filter-pill ${modeFilter === m ? 'is-active' : ''}`}
                  onClick={() => setModeFilter(m)}
                >
                  {m === 'all' ? 'All Modes' : m.toUpperCase()}
                </button>
              ))}
            </div>

            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search student, class, faculty..."
              ariaLabel="Search attendance ledger"
              className="attendance-search-box"
            />
          </div>
        </div>

        {loading ? (
          <EmptyState icon={<RefreshCw size={28} />} title="Loading attendance" body="Fetching recorded sessions..." />
        ) : filteredSessions.length === 0 ? (
          <EmptyState
            icon={<History size={28} />}
            title="No records found"
            body="Attendance sessions appear here once faculty submit QR or manual logs."
          />
        ) : (
          <div className="attendance-table-wrap">
            <table className="attendance-table attendance-table--interactive">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Department Scope</th>
                  <th>Faculty</th>
                  <th>Mode</th>
                  <th>Participation</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredSessions.map((session) => (
                  <tr key={session.id} onClick={() => setSelectedSession(session)}>
                    <td>
                      <strong>{session.courseName}</strong>
                      <span className="att-cell-sub">
                        {session.courseCode} · {session.room || 'Room not set'}
                      </span>
                    </td>
                    <td>
                      <strong>{session.department}</strong>
                      <span className="att-cell-sub">
                        {session.course || 'Program'} · Sem {session.semester || '-'}
                      </span>
                    </td>
                    <td>{session.faculty}</td>
                    <td>
                      <span className={`attendance-pill ${session.mode === 'manual' ? 'attendance-pill--manual' : ''}`}>
                        {session.mode.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <RatioProgressCell present={presentCount(session)} total={session.attendees.length} />
                    </td>
                    <td>{sessionDate(session)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedSession ? (
        <SessionDetailModal session={selectedSession} onClose={() => setSelectedSession(null)} />
      ) : null}
    </AttendanceShell>
  );
};

// ── Teacher / Faculty Attendance View ────────────────────────────────────────
const TeacherAttendanceView: React.FC = () => {
  const { isDemoSession } = useAuth();
  const {
    attendanceSession,
    demoAttendanceSessions,
    startAttendanceSession,
    stopAttendanceSession,
    refreshAttendanceSession,
    applyManualAttendance,
    schedule,
  } = useApp();
  const [tab, setTab] = useState<'qr' | 'manual' | 'records'>('qr');
  const [slotScope, setSlotScope] = useState<'today' | 'all'>('today');
  const [recordModeFilter, setRecordModeFilter] = useState<ModeFilter>('all');
  const [inspectSession, setInspectSession] = useState<AttendanceSession | null>(null);

  useBreadcrumbs(
    (() => {
      const tabLabels: Record<'qr' | 'manual' | 'records', string> = {
        qr: 'QR Session',
        manual: 'Manual Roster',
        records: 'Session Records',
      };
      return [
        { label: 'Attendance', onClick: () => setTab('qr') },
        { label: tabLabels[tab] },
      ];
    })(),
    [tab],
  );

  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [roster, setRoster] = useState<AttendanceRosterStudent[]>([]);
  const [sessionRoster, setSessionRoster] = useState<AttendanceRosterStudent[]>([]);
  const [sessionRosterFilter, setSessionRosterFilter] = useState<'all' | 'unmarked'>('all');
  const [qrIntervalSeconds, setQrIntervalSeconds] = useState(10);
  const [reviewSessionId, setReviewSessionId] = useState('');
  const [rosterQuery, setRosterQuery] = useState('');
  const [manualMarks, setManualMarks] = useState<Record<string, ManualAttendanceMark | undefined>>({});
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(qrSecondsLeft(attendanceSession));
  const refreshInFlightRef = useRef(false);
  const lastRefreshAttemptRef = useRef(0);

  const teacherSlots = useMemo(() => sortSlots(schedule), [schedule]);
  const today = todayName();
  const todaySlots = useMemo(
    () => teacherSlots.filter((slot) => !today || slot.day === today),
    [teacherSlots, today],
  );
  const visibleQrSlots = slotScope === 'today' && todaySlots.length > 0 ? todaySlots : teacherSlots;
  const selectedSlot = teacherSlots.find((slot) => slot.id === selectedSlotId) ?? todaySlots[0] ?? teacherSlots[0] ?? null;
  const activeSession = attendanceSession?.isActive ? attendanceSession : null;
  const completedQrSessions = sessions.filter((session) => !session.isActive && session.mode !== 'manual' && session.scheduleId);
  const reviewSession = activeSession ? null : completedQrSessions.find((session) => session.id === reviewSessionId) ?? completedQrSessions[0] ?? null;
  const displayedQrSession = activeSession ?? reviewSession;

  const loadSessions = useCallback(async () => {
    if (isDemoSession) {
      setSessions(demoAttendanceSessions);
      return;
    }
    try {
      setSessions(await api.attendance.listSessions());
    } catch {
      setError('Attendance records could not be refreshed. Please try again.');
    }
  }, [demoAttendanceSessions, isDemoSession]);

  const loadRoster = useCallback(
    async (slotId: string) => {
      if (!slotId) {
        setRoster([]);
        setManualMarks({});
        return;
      }

      let nextRoster: AttendanceRosterStudent[];
      if (isDemoSession) {
        const slot = schedule.find((s) => s.id === slotId);
        nextRoster = DEMO_ROSTER_STUDENTS.filter((st) => !slot || st.department === slot.department);
      } else {
        try {
          nextRoster = await api.attendance.getRoster({ scheduleId: slotId });
        } catch (error) {
          setRoster([]);
          setManualMarks({});
          throw error;
        }
      }
      setRoster(nextRoster);
      setManualMarks((prev) => {
        const next: Record<string, ManualAttendanceMark | undefined> = {};
        nextRoster.forEach((student) => {
          next[student.id] = prev[student.id];
        });
        return next;
      });
    },
    [isDemoSession, schedule],
  );

  const refreshActiveQr = useCallback(async () => {
    const sessionId = activeSession?.id;
    if (!sessionId || refreshInFlightRef.current) return;

    refreshInFlightRef.current = true;
    lastRefreshAttemptRef.current = Date.now();

    try {
      const refreshed = await refreshAttendanceSession(sessionId);
      setSecondsLeft(qrSecondsLeft(refreshed));
    } catch (refreshError) {
      console.warn('Unable to refresh QR attendance token', refreshError);
    } finally {
      refreshInFlightRef.current = false;
    }
  }, [activeSession?.id, refreshAttendanceSession]);

  useEffect(() => {
    if (!selectedSlotId && (todaySlots[0] || teacherSlots[0])) {
      setSelectedSlotId((todaySlots[0] ?? teacherSlots[0]).id);
    }
  }, [selectedSlotId, teacherSlots, todaySlots]);

  useEffect(() => {
    void loadSessions().catch(() => {});
  }, [loadSessions]);

  useEffect(() => {
    if (selectedSlotId) {
      void loadRoster(selectedSlotId).catch((loadError) => {
        setRoster([]);
        setError(loadError instanceof Error ? loadError.message : 'Unable to load roster');
      });
    }
  }, [selectedSlotId, loadRoster]);

  useEffect(() => {
    const sessionId = displayedQrSession?.id;
    if (!sessionId) {
      setSessionRoster([]);
      return;
    }
    let cancelled = false;
    if (isDemoSession) {
      setSessionRoster(DEMO_ROSTER_STUDENTS.filter((student) => student.department === displayedQrSession.department));
      return;
    }
    setSessionRoster([]);
    void api.attendance.getRoster({ sessionId }).then((students) => {
      if (!cancelled) setSessionRoster(students);
    }).catch((loadError) => {
      if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Unable to load the class roster.');
    });
    return () => { cancelled = true; };
  }, [displayedQrSession?.id, displayedQrSession?.department, isDemoSession]);

  useEffect(() => {
    if (!activeSession?.isActive || activeSession.mode === 'manual') {
      setSecondsLeft(0);
      return undefined;
    }

    const tick = () => {
      const nextSeconds = qrSecondsLeft(activeSession);
      setSecondsLeft(nextSeconds);

      if (
        nextSeconds <= QR_REFRESH_LEAD_SECONDS &&
        Date.now() - lastRefreshAttemptRef.current >= QR_REFRESH_RETRY_MS
      ) {
        void refreshActiveQr();
      }
    };

    tick();
    const interval = window.setInterval(tick, QR_COUNTDOWN_TICK_MS);
    return () => window.clearInterval(interval);
  }, [activeSession, refreshActiveQr]);

  const startQrSession = async (slot: ScheduleSlot) => {
    setBusy(true);
    setError('');
    try {
      await startAttendanceSession({ scheduleId: slot.id, mode: 'qr', qrIntervalSeconds });
      await loadSessions();
      setTab('qr');
      toast.success(`Live QR started for ${slot.subject}`);
    } catch (startError) {
      const msg = startError instanceof Error ? startError.message : 'Unable to start attendance session';
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const endSession = async () => {
    if (!activeSession) return;
    setBusy(true);
    setError('');
    try {
      await stopAttendanceSession(activeSession.id);
      setReviewSessionId(activeSession.id);
      await loadSessions();
      toast.success('Attendance session closed');
    } catch (stopError) {
      const msg = stopError instanceof Error ? stopError.message : 'Unable to stop attendance session';
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const submitManualAttendance = async () => {
    if (!selectedSlot || roster.length === 0) return;
    const unmarked = roster.filter((student) => !manualMarks[student.id]);
    if (unmarked.length > 0) {
      const msg = `${unmarked.length} ${unmarked.length === 1 ? 'student is' : 'students are'} still unmarked.`;
      setError(msg);
      toast.error(msg);
      return;
    }

    setBusy(true);
    setError('');
    try {
      const session = await startAttendanceSession({ scheduleId: selectedSlot.id, mode: 'manual' });
      await applyManualAttendance(
        session.id,
        roster.map((student) => ({
          studentId: student.id,
          studentName: student.name,
          present: manualMarks[student.id] === 'present',
        })),
      );
      await stopAttendanceSession(session.id);
      await loadSessions();
      setTab('records');
      toast.success(`Attendance saved for ${selectedSlot.subject}`);
    } catch (manualError) {
      const msg = manualError instanceof Error ? manualError.message : 'Unable to submit manual attendance';
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const setAllManual = (mark: ManualAttendanceMark) => {
    const next: Record<string, ManualAttendanceMark> = {};
    roster.forEach((student) => {
      next[student.id] = mark;
    });
    setManualMarks(next);
  };

  const clearManualMarks = () => {
    const next: Record<string, undefined> = {};
    roster.forEach((student) => {
      next[student.id] = undefined;
    });
    setManualMarks(next);
  };

  const filteredRoster = useMemo(() => {
    const q = normalize(rosterQuery);
    if (!q) return roster;
    return roster.filter((st) => [st.name, st.id, st.email].some((v) => normalize(v).includes(q)));
  }, [roster, rosterQuery]);

  const filteredRecordSessions = useMemo(
    () => sessions.filter((s) => recordModeFilter === 'all' || s.mode === recordModeFilter),
    [recordModeFilter, sessions],
  );

  const manualValues = roster.map((student) => manualMarks[student.id]);
  const presentManualCount = manualValues.filter((mark) => mark === 'present').length;
  const absentManualCount = manualValues.filter((mark) => mark === 'absent').length;
  const unmarkedManualCount = Math.max(0, roster.length - (presentManualCount + absentManualCount));

  const activeRosterSize = sessionRoster.length || activeSession?.attendees.length || 0;
  const teacherPresent = activeSession ? presentCount(activeSession) : 0;
  const displayPresent = tab === 'manual' ? presentManualCount : teacherPresent;
  const displayRate =
    tab === 'manual'
      ? attendancePercent(presentManualCount, roster.length)
      : attendancePercent(teacherPresent, activeRosterSize);

  const qrTimerPct = Math.min(100, Math.max(0, Math.round((secondsLeft / (activeSession?.qrIntervalSeconds ?? QR_REFRESH_SECONDS)) * 100)));
  const presentQrRecords = displayedQrSession?.attendees.filter((record) => record.status === 'present') ?? [];
  const isRosterStudentPresent = (student: AttendanceRosterStudent) => presentQrRecords.some((record) =>
    normalize(record.studentId) === normalize(student.id) ||
    normalize(record.studentId) === normalize(student.enrollmentNo),
  );
  const visibleSessionRoster = sessionRoster.filter((student) => sessionRosterFilter === 'all' || !isRosterStudentPresent(student));
  const unmarkedSessionCount = sessionRoster.filter((student) => !isRosterStudentPresent(student)).length;
  const markCompletedPresent = async (student: AttendanceRosterStudent) => {
    if (!reviewSession) return;
    setBusy(true);
    setError('');
    try {
      const updated = await applyManualAttendance(reviewSession.id, [{ studentId: student.id, studentName: student.name, present: true }]);
      setSessions((previous) => previous.map((session) => session.id === updated.id ? updated : session));
      toast.success(`${student.name} marked present`);
    } catch (markError) {
      const message = markError instanceof Error ? markError.message : 'Unable to update attendance.';
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AttendanceShell
      title="Class Attendance"
      subtitle="Run live rotating QR sessions, mark manual class rosters, and review attendance logs."
      actions={
        <div className="att-switch" role="tablist" aria-label="Attendance workflow">
          <button
            className={tab === 'qr' ? 'is-active' : ''}
            onClick={() => setTab('qr')}
            role="tab"
            aria-selected={tab === 'qr'}
            type="button"
          >
            <QrCode size={14} /> QR Live
          </button>
          <button
            className={tab === 'manual' ? 'is-active' : ''}
            onClick={() => setTab('manual')}
            role="tab"
            aria-selected={tab === 'manual'}
            type="button"
          >
            <ListChecks size={14} /> Manual
          </button>
          <button
            className={tab === 'records' ? 'is-active' : ''}
            onClick={() => setTab('records')}
            role="tab"
            aria-selected={tab === 'records'}
            type="button"
          >
            <History size={14} /> Records
          </button>
        </div>
      }
      stats={[
        { icon: <CalendarDays size={18} />, value: teacherSlots.length, label: 'Assigned Classes' },
        { icon: <Users size={18} />, value: activeRosterSize, label: 'Class Roster', tone: 'teal' },
        { icon: <UserCheck size={18} />, value: displayPresent, label: tab === 'manual' ? 'Marked Present' : 'Present Live', tone: 'green' },
        { icon: <TrendingUp size={18} />, value: `${displayRate}%`, label: 'Session Rate', tone: 'amber' },
      ]}
    >
      {error ? (
        <div className="attendance-alert" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      ) : null}

      {tab === 'qr' ? (
        activeSession ? (
          <div className="attendance-live-grid">
            <div className="attendance-panel attendance-qr-panel">
              <div className="attendance-live-head">
                <div className="attendance-live-head__left">
                  <span className="attendance-live-dot" aria-hidden="true" />
                  <div>
                    <h3>{activeSession.courseName}</h3>
                    <p>
                      {activeSession.courseCode} · {activeSession.department} Sem {activeSession.semester || '-'} ·{' '}
                      {activeSession.room || 'Room not set'}
                    </p>
                  </div>
                </div>
                <span className="attendance-pill">LIVE QR</span>
              </div>

              <div className="attendance-qr-frame">
                {activeSession.currentQR ? <QRCodeSVG value={activeSession.currentQR} size={228} level="H" /> : <span>Syncing QR…</span>}
              </div>

              <div className="attendance-qr-timer">
                <div className="attendance-qr-meta">
                  <span>Rotates every {activeSession.qrIntervalSeconds ?? QR_REFRESH_SECONDS}s</span>
                  <strong>{secondsLeft}s</strong>
                </div>
                <div className="attendance-qr-progress" aria-hidden="true">
                  <div className="attendance-qr-progress__fill" style={{ width: `${qrTimerPct}%` }} />
                </div>
              </div>

              <div className="attendance-qr-actions">
                <Button variant="outline" size="md" leftIcon={<RefreshCw size={15} />} onClick={refreshActiveQr} disabled={busy}>
                  Refresh Token
                </Button>
                <Button variant="destructive" size="md" leftIcon={<Square size={15} />} onClick={endSession} disabled={busy}>
                  End Session
                </Button>
              </div>
            </div>

            <div className="attendance-panel attendance-live-summary"><h3>Class check-ins</h3><strong>{presentQrRecords.length} / {activeRosterSize} present</strong><p>Student scans update this count automatically. The session closes at the scheduled class end.</p></div>
          </div>
        ) : (
          <div className="attendance-panel">
            <div className="attendance-panel__head">
              <div className="attendance-panel__head-left">
                <h3>Start QR Attendance</h3>
                <span className="attendance-panel__head-sub">
                  Select a class and a QR rotation interval
                </span>
              </div>
              {todaySlots.length > 0 && teacherSlots.length > todaySlots.length ? (
                <div className="att-filter-pills" role="group" aria-label="Filter class schedule">
                  <button
                    type="button"
                    className={`att-filter-pill ${slotScope === 'today' ? 'is-active' : ''}`}
                    onClick={() => setSlotScope('today')}
                  >
                    Today ({todaySlots.length})
                  </button>
                  <button
                    type="button"
                    className={`att-filter-pill ${slotScope === 'all' ? 'is-active' : ''}`}
                    onClick={() => setSlotScope('all')}
                  >
                    All Classes ({teacherSlots.length})
                  </button>
                </div>
              ) : null}
            </div>

            <div className="attendance-interval-control">
              <label htmlFor="attendance-qr-interval">QR refresh interval</label>
              <Select id="attendance-qr-interval" size="sm" value={qrIntervalSeconds} onChange={(event) => setQrIntervalSeconds(Number(event.target.value))}>
                {[10, 15, 20, 30].map((seconds) => <option key={seconds} value={seconds}>Every {seconds} seconds</option>)}
              </Select>
              <span>Choose before starting. The interval stays fixed for this class session.</span>
            </div>

            {teacherSlots.length === 0 ? (
              <EmptyState
                icon={<CalendarDays size={28} />}
                title="No scheduled classes"
                body="Administration needs to add schedule slots before attendance can be started."
              />
            ) : (
              <div className="attendance-class-grid">
                {visibleQrSlots.map((slot) => (
                  <button
                    className="attendance-class-card"
                    key={slot.id}
                    onClick={() => startQrSession(slot)}
                    disabled={busy}
                    type="button"
                  >
                    <div className="attendance-class-card__top">
                      <span className="attendance-class-card__time">
                        <Clock size={13} /> {slot.day} · {slot.startTime}–{slot.endTime}
                      </span>
                      <span className="attendance-pill">{slot.courseCode}</span>
                    </div>
                    <div>
                      <strong>{slot.subject}</strong>
                      <small style={{ marginTop: 4 }}>
                        <MapPin size={12} /> {slot.room} · {slot.course} Sem {slot.semester}
                      </small>
                    </div>
                    <div className="attendance-class-card__foot">
                      <small>{slot.department}</small>
                      <span className="attendance-class-card__cta">
                        <Play size={12} /> Launch QR
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      ) : null}

      {tab === 'qr' && displayedQrSession ? (
        <section className="attendance-class-board" aria-label="Class attendance status">
          {!activeSession && completedQrSessions.length > 0 ? (
            <div className="attendance-review-picker">
              <div><h3>Review completed session</h3><p>Faculty may mark a missed student present after the session ends.</p></div>
              <Select size="sm" aria-label="Completed QR session" value={reviewSession?.id ?? ''} onChange={(event) => setReviewSessionId(event.target.value)}>
                {completedQrSessions.map((session) => <option key={session.id} value={session.id}>{session.courseName} · {session.date}</option>)}
              </Select>
            </div>
          ) : null}
          <div className="attendance-class-board__columns">
            <div className="attendance-panel">
              <div className="attendance-panel__head"><div className="attendance-panel__head-left"><h3>Class roster</h3><span className="attendance-panel__head-sub">{sessionRoster.length} enrolled · {unmarkedSessionCount} awaiting attendance</span></div></div>
              <div className="att-filter-pills" role="group" aria-label="Filter class roster">
                <button type="button" className={`att-filter-pill ${sessionRosterFilter === 'all' ? 'is-active' : ''}`} onClick={() => setSessionRosterFilter('all')}>All students</button>
                <button type="button" className={`att-filter-pill ${sessionRosterFilter === 'unmarked' ? 'is-active' : ''}`} onClick={() => setSessionRosterFilter('unmarked')}>Not marked ({unmarkedSessionCount})</button>
              </div>
              {visibleSessionRoster.length ? <div className="attendance-roster attendance-class-board__list">{visibleSessionRoster.map((student) => {
                const present = isRosterStudentPresent(student);
                return <div className="attendance-roster__row" key={student.id}>
                  <div className="attendance-avatar">{student.name.slice(0, 1).toUpperCase()}</div>
                  <div><strong>{student.name}</strong><span>{student.enrollmentNo || student.id}</span></div>
                  {present ? <span className="attendance-class-board__status">Present</span> : !activeSession ? <Button variant="outline" size="sm" onClick={() => void markCompletedPresent(student)} disabled={busy}>Mark present</Button> : <span className="attendance-class-board__pending">Awaiting scan</span>}
                </div>;
              })}</div> : <p className="attendance-class-board__empty">{sessionRosterFilter === 'unmarked' ? 'Everyone has been marked present.' : 'No students are registered in this class roster.'}</p>}
            </div>
            <div className="attendance-panel">
              <div className="attendance-panel__head"><div className="attendance-panel__head-left"><h3>Marked present</h3><span className="attendance-panel__head-sub">{presentQrRecords.length} of {sessionRoster.length || presentQrRecords.length} students</span></div><span className="attendance-pill">{activeSession ? 'LIVE' : 'ENDED'}</span></div>
              {presentQrRecords.length ? <div className="attendance-roster attendance-class-board__list">{presentQrRecords.map((record) => <div className="attendance-roster__row" key={record.id}><div className="attendance-avatar">{record.studentName.slice(0, 1).toUpperCase()}</div><div><strong>{record.studentName}</strong><span>{record.studentId} · {recordTime(record)} · {record.mode === 'manual' ? 'Faculty' : 'QR scan'}</span></div><CheckCircle size={18} className="attendance-icon-green" aria-label="Present" /></div>)}</div> : <p className="attendance-class-board__empty">{activeSession ? 'Waiting for the first QR scan.' : 'No students were marked present in this session.'}</p>}
            </div>
          </div>
        </section>
      ) : null}

      {tab === 'manual' ? (
        <div className="attendance-panel">
          <div className="attendance-panel__head">
            <div className="attendance-panel__head-left">
              <h3>Manual Roster Marking</h3>
              <span className="attendance-panel__head-sub">
                Loaded by class department and semester
              </span>
            </div>
            <div className="attendance-select">
              <Select
                size="sm"
                aria-label="Select class session"
                value={selectedSlot?.id ?? ''}
                onChange={(event) => {
                  setSelectedSlotId(event.target.value);
                  setRosterQuery('');
                }}
              >
                {teacherSlots.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {slot.subject} — {classLabel(slot)}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {!selectedSlot ? (
            <EmptyState
              icon={<CalendarDays size={28} />}
              title="No class selected"
              body="Select a scheduled class to load its enrolled student roster."
            />
          ) : roster.length === 0 ? (
            <EmptyState
              icon={<Users size={28} />}
              title="No students in roster"
              body="No enrolled students found for this department and semester."
            />
          ) : (
            <>
              <div className="attendance-manual-toolbar">
                <div className="attendance-manual-summary">
                  <span className="attendance-status attendance-status--present">{presentManualCount} Present</span>
                  <span className="attendance-status attendance-status--absent">{absentManualCount} Absent</span>
                  <span className="attendance-status attendance-status--pending">{unmarkedManualCount} Unmarked</span>
                </div>

                <div className="attendance-manual-toolbar__actions">
                  <SearchInput
                    value={rosterQuery}
                    onChange={setRosterQuery}
                    placeholder="Find student..."
                    ariaLabel="Search student in roster"
                    className="attendance-search-box"
                  />
                  <Button variant="outline" size="sm" onClick={() => setAllManual('present')}>
                    All Present
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setAllManual('absent')}>
                    All Absent
                  </Button>
                  <Button variant="ghost" size="sm" onClick={clearManualMarks}>
                    Clear
                  </Button>
                </div>
              </div>

              <div className="attendance-roster attendance-roster--manual">
                {filteredRoster.map((student) => {
                  const mark = manualMarks[student.id];
                  return (
                    <div
                      className={`attendance-roster__row ${!mark ? 'attendance-roster__row--unmarked' : ''}`}
                      key={student.id}
                    >
                      <div className="attendance-avatar">{student.name.slice(0, 1).toUpperCase()}</div>
                      <div>
                        <strong>{student.name}</strong>
                        <span>
                          {student.id} · {student.email}
                        </span>
                      </div>
                      <div className="attendance-manual-actions">
                        <div className="attendance-manual-pills" role="group" aria-label={`Mark attendance for ${student.name}`}>
                          <button
                            className={`attendance-mini-toggle ${mark === 'present' ? 'is-active' : ''}`}
                            onClick={() => setManualMarks((prev) => ({ ...prev, [student.id]: 'present' }))}
                            type="button"
                          >
                            <UserCheck size={13} /> Present
                          </button>
                          <button
                            className={`attendance-mini-toggle attendance-mini-toggle--absent ${mark === 'absent' ? 'is-active' : ''}`}
                            onClick={() => setManualMarks((prev) => ({ ...prev, [student.id]: 'absent' }))}
                            type="button"
                          >
                            <UserX size={13} /> Absent
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="attendance-panel__foot">
                <span>
                  {selectedSlot.subject} · {presentManualCount}/{roster.length} Present ·{' '}
                  {unmarkedManualCount === 0 ? 'Ready to submit' : `${unmarkedManualCount} unmarked remaining`}
                </span>
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<ListChecks size={16} />}
                  onClick={submitManualAttendance}
                  disabled={busy || unmarkedManualCount > 0}
                >
                  Submit Attendance
                </Button>
              </div>
            </>
          )}
        </div>
      ) : null}

      {tab === 'records' ? (
        <div className="attendance-panel">
          <div className="attendance-panel__head">
            <div className="attendance-panel__head-left">
              <h3>My Attendance Sessions</h3>
              <span className="attendance-panel__head-sub">
                {filteredRecordSessions.length} {filteredRecordSessions.length === 1 ? 'session' : 'sessions'} · Click any session to view student attendance
              </span>
            </div>
            <div className="attendance-panel__head-controls">
              <div className="att-filter-pills" role="group" aria-label="Filter sessions by mode">
                {(['all', 'qr', 'manual'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`att-filter-pill ${recordModeFilter === m ? 'is-active' : ''}`}
                    onClick={() => setRecordModeFilter(m)}
                  >
                    {m === 'all' ? 'All' : m.toUpperCase()}
                  </button>
                ))}
              </div>
              <Button variant="outline" size="sm" leftIcon={<RefreshCw size={14} />} onClick={loadSessions}>
                Refresh
              </Button>
            </div>
          </div>

          {filteredRecordSessions.length === 0 ? (
            <EmptyState
              icon={<History size={28} />}
              title="No session records"
              body="Submitted QR and manual class sessions will appear here."
            />
          ) : (
            <>
              <div className="attendance-record-grid">
                {filteredRecordSessions.slice(0, 6).map((session) => {
                  const sample = session.attendees[0];
                  const total = Math.max(session.attendees.length, roster.length || session.attendees.length);
                  return (
                    <button
                      type="button"
                      className="attendance-record-card"
                      key={session.id}
                      onClick={() => setInspectSession(session)}
                    >
                      <div className="attendance-record-card__top">
                        <span className={`attendance-pill ${session.mode === 'manual' ? 'attendance-pill--manual' : ''}`}>
                          {session.mode.toUpperCase()}
                        </span>
                        <AttendanceStatusBadge status={session.isActive ? 'pending' : 'present'} />
                      </div>
                      <h4>{subjectFor(session, sample)}</h4>
                      <p>{scopeFor(session, sample)}</p>
                      <div className="attendance-record-card__meta">
                        <span>
                          <CalendarDays size={12} /> {sessionDate(session)}
                        </span>
                        <span>
                          <Users size={12} /> {presentCount(session)} / {total || 0} present
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="attendance-table-wrap">
                <table className="attendance-table attendance-table--interactive">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Academic Scope</th>
                      <th>Faculty / Room</th>
                      <th>Mode</th>
                      <th>Attendance Rate</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecordSessions.map((session) => {
                      const sample = session.attendees[0];
                      return (
                        <tr key={session.id} onClick={() => setInspectSession(session)}>
                          <td>
                            <strong>{subjectFor(session, sample)}</strong>
                            <span className="att-cell-sub">{session.courseCode}</span>
                          </td>
                          <td>
                            <strong>{sample?.department ?? session.department}</strong>
                            <span className="att-cell-sub">{scopeFor(session, sample)}</span>
                          </td>
                          <td>
                            <strong>{sample?.facultyName ?? session.faculty}</strong>
                            <span className="att-cell-sub">{sample?.room ?? session.room ?? 'Room not set'}</span>
                          </td>
                          <td>
                            <span className={`attendance-pill ${session.mode === 'manual' ? 'attendance-pill--manual' : ''}`}>
                              {session.mode.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <RatioProgressCell present={presentCount(session)} total={session.attendees.length} />
                          </td>
                          <td>{sessionDate(session)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      ) : null}

      {inspectSession ? (
        <SessionDetailModal session={inspectSession} onClose={() => setInspectSession(null)} />
      ) : null}
    </AttendanceShell>
  );
};

// ── Student Attendance View ──────────────────────────────────────────────────
const AttendanceScoreRing: React.FC<{ percent: number; present: number; total: number }> = ({
  percent,
  present,
  total,
}) => {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;
  const color = percent >= 75 ? 'var(--color-success)' : 'var(--color-warning)';

  return (
    <div className="att-score-ring" aria-label={`Overall attendance ${percent}% (${present} of ${total})`}>
      <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <circle cx="46" cy="46" r={radius} fill="none" stroke="var(--color-surface-subtle)" strokeWidth="8" />
        <circle
          cx="46"
          cy="46"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="att-score-ring__center">
        <strong>{percent}%</strong>
        <span>
          {present}/{total}
        </span>
      </div>
    </div>
  );
};

type StudentSemesterSummary = {
  key: string;
  label: string;
  academicYears: string[];
  entries: StudentAttendanceEntry[];
  subjects: StudentSubjectSummary[];
  total: number;
  present: number;
  absent: number;
  percent: number;
};

type StudentSubjectSummary = {
  key: string;
  subjectName: string;
  courseCode: string;
  entries: StudentAttendanceEntry[];
  total: number;
  present: number;
  absent: number;
  percent: number;
};

type StudentAttendanceEntry = {
  session: AttendanceSession;
  record?: AttendanceSession['attendees'][number];
  status: AttendanceStatus;
  semester: number | null;
  semesterKey: string;
  semesterLabel: string;
  subjectKey: string;
  subjectName: string;
  courseCode: string;
  academicYear: string;
  department: string;
  course: string;
  dateValue: number;
};

const StudentAttendanceView: React.FC = () => {
  const { attendanceSession, demoAttendanceSessions, markAttendance } = useApp();
  const { currentUser, isDemoSession } = useAuth();
  const [tab, setTab] = useState<'scan' | 'records'>('scan');
  const [selectedSemesterKey, setSelectedSemesterKey] = useState('');
  const [selectedSubjectKey, setSelectedSubjectKey] = useState('');
  const [entryFilter, setEntryFilter] = useState<'all' | 'present' | 'absent'>('all');
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [recordsError, setRecordsError] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [justMarked, setJustMarked] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(qrSecondsLeft(attendanceSession));
  const scanInFlightRef = useRef(false);

  const activeSession = attendanceSession?.isActive && attendanceSession.mode !== 'manual' ? attendanceSession : null;

  const loadSessions = useCallback(async () => {
    if (isDemoSession) {
      setSessions(demoAttendanceSessions);
      return;
    }
    try {
      setSessions(await api.attendance.listSessions());
      setRecordsError(false);
    } catch {
      setRecordsError(true);
    }
  }, [demoAttendanceSessions, isDemoSession]);

  useEffect(() => {
    void loadSessions().catch(() => {});
    const interval = window.setInterval(() => {
      void loadSessions().catch(() => {});
    }, 10000);
    return () => window.clearInterval(interval);
  }, [loadSessions]);

  useEffect(() => {
    setSecondsLeft(qrSecondsLeft(activeSession));
    const countdown = window.setInterval(() => {
      setSecondsLeft(qrSecondsLeft(activeSession));
    }, QR_COUNTDOWN_TICK_MS);
    return () => window.clearInterval(countdown);
  }, [activeSession]);

  const userRecord = useCallback(
    (session: AttendanceSession) =>
      session.attendees.find((record) => recordMatchesUser(record, currentUser?.id, currentUser?.enrollmentNo)),
    [currentUser],
  );

  const activeRecord = activeSession ? userRecord(activeSession) : undefined;
  const markedInActiveSession = activeRecord?.status === 'present';

  const handleScan = async (qrValue: string) => {
    if (!activeSession || scanInFlightRef.current) return;
    scanInFlightRef.current = true;
    setScanning(false);
    setScanMessage(null);

    try {
      const result = await markAttendance(activeSession.id, qrValue);
      setJustMarked(true);
      setScanMessage({ type: 'success', text: result.message ?? 'Attendance marked successfully.' });
      toast.success('Attendance marked');
      void loadSessions().catch(() => undefined);
      window.setTimeout(() => setJustMarked(false), 2400);
    } catch (scanError) {
      const message = scanError instanceof Error ? scanError.message : 'QR scan failed.';
      const isAlready = message.toLowerCase().includes('already');
      setScanMessage({
        type: isAlready ? 'success' : 'error',
        text: isAlready ? 'Attendance already marked for this class.' : message,
      });
      if (!isAlready) toast.error(message);
    } finally {
      window.setTimeout(() => {
        scanInFlightRef.current = false;
      }, 900);
    }
  };

  const countedSessions = useMemo(
    () => sessions.filter((session) => !session.isActive || userRecord(session)),
    [sessions, userRecord],
  );
  const presentRecords = countedSessions.filter((session) => userRecord(session)?.status === 'present').length;
  const absentRecords = countedSessions.filter((session) => {
    const record = userRecord(session);
    return !session.isActive && (record?.status === 'absent' || !record);
  }).length;
  const percent = attendancePercent(presentRecords, countedSessions.length);

  const semesterSummaries = useMemo<StudentSemesterSummary[]>(() => {
    const entries = countedSessions.map<StudentAttendanceEntry>((session) => {
      const record = userRecord(session);
      const status: AttendanceStatus = session.isActive && !record ? 'pending' : record?.status ?? 'absent';
      const semester = record?.semester ?? session.semester ?? currentUser?.semester ?? null;
      const subjectName = subjectFor(session, record);
      const courseCode = record?.courseCode ?? session.courseCode;
      const academicYear = record?.academicYear ?? academicYearFor(session.date);
      const department = record?.department ?? session.department;
      const course = record?.course ?? session.course ?? 'Course';
      const parsedDate = new Date(session.date).getTime();

      return {
        session,
        record,
        status,
        semester,
        semesterKey: `semester-${semester ?? 'unknown'}`,
        semesterLabel: semester ? `Semester ${semester}` : 'Semester not set',
        subjectKey: `${courseCode || subjectName}-${subjectName}`.toLowerCase(),
        subjectName,
        courseCode,
        academicYear,
        department,
        course,
        dateValue: Number.isNaN(parsedDate) ? 0 : parsedDate,
      };
    });

    const semesterMap = new Map<string, StudentAttendanceEntry[]>();
    entries.forEach((entry) => {
      semesterMap.set(entry.semesterKey, [...(semesterMap.get(entry.semesterKey) ?? []), entry]);
    });

    return [...semesterMap.entries()]
      .map(([key, semesterEntries]) => {
        const subjectMap = new Map<string, StudentAttendanceEntry[]>();
        semesterEntries.forEach((entry) => {
          subjectMap.set(entry.subjectKey, [...(subjectMap.get(entry.subjectKey) ?? []), entry]);
        });

        const subjects = [...subjectMap.entries()]
          .map(([subjectKey, subjectEntries]) => {
            const sortedEntries = [...subjectEntries].sort((a, b) => b.dateValue - a.dateValue);
            const present = sortedEntries.filter((entry) => entry.status === 'present').length;
            const total = sortedEntries.length;
            return {
              key: subjectKey,
              subjectName: sortedEntries[0]?.subjectName ?? 'Subject',
              courseCode: sortedEntries[0]?.courseCode ?? '-',
              entries: sortedEntries,
              total,
              present,
              absent: sortedEntries.filter((entry) => entry.status === 'absent').length,
              percent: attendancePercent(present, total),
            };
          })
          .sort((a, b) => a.subjectName.localeCompare(b.subjectName));

        const sortedSemesterEntries = [...semesterEntries].sort((a, b) => b.dateValue - a.dateValue);
        const present = sortedSemesterEntries.filter((entry) => entry.status === 'present').length;
        const total = sortedSemesterEntries.length;
        const academicYears = [...new Set(sortedSemesterEntries.map((entry) => entry.academicYear))];

        return {
          key,
          label: sortedSemesterEntries[0]?.semesterLabel ?? 'Semester',
          academicYears,
          entries: sortedSemesterEntries,
          subjects,
          total,
          present,
          absent: sortedSemesterEntries.filter((entry) => entry.status === 'absent').length,
          percent: attendancePercent(present, total),
        };
      })
      .sort((a, b) => {
        const aSem = a.entries[0]?.semester ?? 0;
        const bSem = b.entries[0]?.semester ?? 0;
        return bSem - aSem;
      });
  }, [countedSessions, currentUser?.semester, userRecord]);

  const allSemesterSummaries = useMemo<StudentSemesterSummary[]>(() => {
    const map = new Map(semesterSummaries.map((s) => [s.key, s]));
    const currentSemNum = currentUser?.semester ?? 4;
    const maxSemNum = Math.max(
      currentSemNum,
      ...semesterSummaries.map((s) => s.entries[0]?.semester ?? 0),
    );
    for (let sem = maxSemNum; sem >= 1; sem -= 1) {
      const key = `semester-${sem}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          label: `Semester ${sem}`,
          academicYears: ['Academic Records'],
          entries: [],
          subjects: [],
          total: 0,
          present: 0,
          absent: 0,
          percent: 0,
        });
      }
    }
    return [...map.values()].sort((a, b) => {
      const aSem = Number(a.key.replace('semester-', '')) || 0;
      const bSem = Number(b.key.replace('semester-', '')) || 0;
      return bSem - aSem;
    });
  }, [currentUser?.semester, semesterSummaries]);

  const selectedSemester =
    allSemesterSummaries.find((semester) => semester.key === selectedSemesterKey) ??
    semesterSummaries[0] ??
    allSemesterSummaries[0];
  const selectedSubject =
    selectedSemester?.subjects.find((subject) => subject.key === selectedSubjectKey) ?? selectedSemester?.subjects[0];

  const filteredSubjectEntries = useMemo(() => {
    if (!selectedSubject) return [];
    if (entryFilter === 'all') return selectedSubject.entries;
    return selectedSubject.entries.filter((e) => e.status === entryFilter);
  }, [entryFilter, selectedSubject]);

  useBreadcrumbs(
    (() => {
      if (tab === 'scan') {
        return [{ label: 'Attendance', onClick: () => setTab('scan') }, { label: 'Scan QR' }];
      }
      const steps: NavTrailStep[] = [
        { label: 'Attendance', onClick: () => setTab('scan') },
        {
          label: 'Records',
          onClick: selectedSemester
            ? () => {
                setSelectedSemesterKey(semesterSummaries[0]?.key ?? '');
                setSelectedSubjectKey(semesterSummaries[0]?.subjects[0]?.key ?? '');
              }
            : undefined,
        },
      ];
      if (selectedSemester) {
        steps.push({
          label: selectedSemester.label,
          onClick: selectedSubject ? () => setSelectedSubjectKey(selectedSemester.subjects[0]?.key ?? '') : undefined,
        });
      }
      if (selectedSubject) {
        steps.push({
          label:
            selectedSubject.courseCode && selectedSubject.courseCode !== '-'
              ? `${selectedSubject.courseCode} · ${selectedSubject.subjectName}`
              : selectedSubject.subjectName,
        });
      }
      return steps;
    })(),
    [tab, semesterSummaries, selectedSemester, selectedSubject],
  );

  useEffect(() => {
    if (tab !== 'records') return;
    if (allSemesterSummaries.length === 0) {
      if (selectedSemesterKey) setSelectedSemesterKey('');
      if (selectedSubjectKey) setSelectedSubjectKey('');
      return;
    }

    if (!allSemesterSummaries.some((semester) => semester.key === selectedSemesterKey)) {
      const initialSemester = semesterSummaries[0] ?? allSemesterSummaries[0];
      setSelectedSemesterKey(initialSemester.key);
      setSelectedSubjectKey(initialSemester.subjects[0]?.key ?? '');
    }
  }, [allSemesterSummaries, semesterSummaries, selectedSemesterKey, selectedSubjectKey, tab]);

  useEffect(() => {
    if (tab !== 'records' || !selectedSemester) return;
    if (!selectedSemester.subjects.some((subject) => subject.key === selectedSubjectKey)) {
      setSelectedSubjectKey(selectedSemester.subjects[0]?.key ?? '');
    }
  }, [selectedSemester, selectedSubjectKey, tab]);

  if (recordsError) return <ErrorState title="Attendance records unavailable" description="We could not refresh your attendance. Your saved records have not changed." onRetry={() => void loadSessions()} />;

  return (
    <AttendanceShell
      title="My Attendance"
      subtitle="Scan live class QR codes or track your semester and subject attendance threshold."
      actions={
        <div className="att-switch" role="tablist" aria-label="Student attendance mode">
          <button
            className={tab === 'scan' ? 'is-active' : ''}
            onClick={() => setTab('scan')}
            role="tab"
            aria-selected={tab === 'scan'}
            type="button"
          >
            <ScanLine size={14} /> Scan QR
          </button>
          <button
            className={tab === 'records' ? 'is-active' : ''}
            onClick={() => setTab('records')}
            role="tab"
            aria-selected={tab === 'records'}
            type="button"
          >
            <History size={14} /> Records
          </button>
        </div>
      }
      stats={[
        { icon: <CalendarDays size={18} />, value: countedSessions.length, label: 'Classes Counted' },
        { icon: <UserCheck size={18} />, value: presentRecords, label: 'Present', tone: 'green' },
        { icon: <UserX size={18} />, value: absentRecords, label: 'Absent', tone: 'red' },
        { icon: <TrendingUp size={18} />, value: `${percent}%`, label: 'Overall Rate', tone: percent >= 75 ? 'teal' : 'amber' },
      ]}
    >
      {tab === 'scan' ? (
        <div className="attendance-panel attendance-student-scan">
          {activeSession ? (
            <>
              <div className="attendance-live-head">
                <div className="attendance-live-head__left">
                  <span className="attendance-live-dot" aria-hidden="true" />
                  <div>
                    <h3>{activeSession.courseName}</h3>
                    <p>
                      {activeSession.faculty} · {activeSession.room || 'Room not set'} · {activeSession.courseCode}
                    </p>
                  </div>
                </div>
                <span className="attendance-pill">LIVE</span>
              </div>

              {markedInActiveSession || justMarked ? (
                <div className={`attendance-confirmed ${justMarked ? 'attendance-confirmed--pop' : ''}`}>
                  <div className="attendance-confirmed__mark">
                    <CheckCircle size={40} />
                  </div>
                  <h3>Attendance Marked</h3>
                  <p>You are verified present for this class session.</p>
                  <div className="attendance-confirmed__scope">
                    <strong>{subjectFor(activeSession, activeRecord)}</strong>
                    <span>{scopeFor(activeSession, activeRecord)}</span>
                    <small>
                      {recordTime(activeRecord)} · {activeRecord?.room ?? activeSession.room ?? 'Room not set'}
                    </small>
                  </div>
                </div>
              ) : scanning ? (
                <div className="attendance-scanner">
                  <Scanner
                    onScan={(result) => {
                      const rawValue = result?.[0]?.rawValue;
                      if (rawValue) void handleScan(rawValue);
                    }}
                    onError={(scanErr) => {
                      setScanMessage({
                        type: 'error',
                        text: scanErr instanceof Error ? scanErr.message : 'Camera scan failed.',
                      });
                    }}
                    paused={scanInFlightRef.current}
                    scanDelay={100}
                    sound
                    formats={['qr_code']}
                  />
                  <Button variant="destructive" fullWidth onClick={() => setScanning(false)}>
                    Cancel Scan
                  </Button>
                </div>
              ) : (
                <div className="attendance-scan-box">
                  <div className="attendance-scan-box__target">
                    <QrCode size={56} />
                  </div>
                  <Button variant="primary" size="lg" leftIcon={<ScanLine size={18} />} onClick={() => setScanning(true)}>
                    Scan Board QR
                  </Button>
                  <span>Current token refreshes in {secondsLeft}s</span>
                </div>
              )}

              {scanMessage ? (
                <div className={`attendance-alert attendance-alert--${scanMessage.type}`} style={{ marginTop: 14 }}>
                  {scanMessage.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                  <span>{scanMessage.text}</span>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              icon={<QrCode size={28} />}
              title="No Active QR Session"
              body="When your faculty launches a live QR attendance session for your class, it will appear here automatically."
              action={
                <Button variant="outline" size="sm" leftIcon={<History size={14} />} onClick={() => setTab('records')}>
                  View Attendance History
                </Button>
              }
            />
          )}
        </div>
      ) : null}

      {tab === 'records' ? (
        <div className="attendance-panel">
          <div className="attendance-panel__head">
            <div className="attendance-panel__head-left">
              <h3>Attendance Records</h3>
              <span className="attendance-panel__head-sub">
                {currentUser?.department} · Sem {currentUser?.semester || '-'}
              </span>
            </div>
            <Button variant="outline" size="sm" leftIcon={<RefreshCw size={14} />} onClick={loadSessions}>
              Refresh
            </Button>
          </div>

          {selectedSemester ? (
            <div className="attendance-student-records">
              <div className="attendance-semester-overview">
                <div className="attendance-semester-overview__copy">
                  <span>{selectedSemester.academicYears.join(', ')}</span>
                  <h4>{selectedSemester.label} Summary</h4>
                  <p>
                    {selectedSemester.total > 0
                      ? `Attended ${selectedSemester.present} of ${selectedSemester.total} scheduled classes across ${selectedSemester.subjects.length} subjects.`
                      : `No attendance sessions logged for ${selectedSemester.label} yet.`}
                  </p>
                </div>

                <div className="attendance-semester-overview__aside">
                  <div className="attendance-semester-select">
                    <Select
                      size="sm"
                      aria-label="Select semester"
                      value={selectedSemester.key}
                      onChange={(event) => {
                        const nextKey = event.target.value;
                        const nextSem = allSemesterSummaries.find((s) => s.key === nextKey);
                        setSelectedSemesterKey(nextKey);
                        setSelectedSubjectKey(nextSem?.subjects[0]?.key ?? '');
                        setEntryFilter('all');
                      }}
                    >
                      {allSemesterSummaries.map((semester) => (
                        <option key={semester.key} value={semester.key}>
                          {semester.total > 0
                            ? `${semester.label} · ${semester.percent}% (${semester.present}/${semester.total})`
                            : `${semester.label} · No logs`}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <AttendanceScoreRing
                    percent={selectedSemester.percent}
                    present={selectedSemester.present}
                    total={selectedSemester.total}
                  />
                </div>
              </div>

              {selectedSemester.subjects.length === 0 ? (
                <EmptyState
                  icon={<History size={26} />}
                  title={`No ${selectedSemester.label} records`}
                  body="Select another semester from the dropdown above or attend a live class session."
                />
              ) : (
                <div className="attendance-subject-grid">
                  {selectedSemester.subjects.map((subject) => (
                    <button
                      className={`attendance-subject-card ${subject.key === selectedSubject?.key ? 'is-active' : ''}`}
                      key={subject.key}
                      onClick={() => {
                        setSelectedSubjectKey(subject.key);
                        setEntryFilter('all');
                      }}
                      type="button"
                    >
                      <div className="attendance-subject-card__top">
                        <span className="attendance-subject-card__icon">
                          <BookOpen size={17} />
                        </span>
                        <span className="attendance-subject-card__pct">{subject.percent}%</span>
                      </div>

                      <div className="attendance-subject-card__body">
                        <strong>{subject.subjectName}</strong>
                        <small>
                          {subject.courseCode} · {subject.present}/{subject.total} attended
                        </small>
                      </div>

                      <div className="att-ratio-bar" aria-hidden="true">
                        <div
                          className={`att-ratio-bar__fill ${subject.percent >= 75 ? 'is-good' : 'is-low'}`}
                          style={{ width: `${subject.percent}%` }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {selectedSubject ? (
                <div className="attendance-subject-detail">
                  <div className="attendance-subject-detail__head">
                    <div>
                      <span>{selectedSemester.label}</span>
                      <h4>{selectedSubject.subjectName}</h4>
                      <p>
                        {selectedSubject.courseCode} · {selectedSubject.present}/{selectedSubject.total} present ·{' '}
                        {selectedSubject.percent}%
                      </p>
                    </div>

                    <div className="att-filter-pills" role="group" aria-label="Filter class status">
                      {(['all', 'present', 'absent'] as const).map((statusFilter) => (
                        <button
                          key={statusFilter}
                          type="button"
                          className={`att-filter-pill ${entryFilter === statusFilter ? 'is-active' : ''}`}
                          onClick={() => setEntryFilter(statusFilter)}
                        >
                          {statusFilter === 'all'
                            ? `All (${selectedSubject.entries.length})`
                            : statusFilter === 'present'
                              ? `Present (${selectedSubject.present})`
                              : `Absent (${selectedSubject.absent})`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredSubjectEntries.length === 0 ? (
                    <EmptyState
                      icon={<History size={24} />}
                      title={`No ${entryFilter} classes`}
                      body="Switch the status filter above to see all classes logged for this subject."
                    />
                  ) : (
                    <div className="attendance-table-wrap">
                      <table className="attendance-table attendance-subject-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Time</th>
                            <th>Faculty / Room</th>
                            <th>Mode</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredSubjectEntries.map((entry) => (
                            <tr key={entry.session.id}>
                              <td>
                                <strong>{sessionDate(entry.session)}</strong>
                                <span className="att-cell-sub">{entry.academicYear}</span>
                              </td>
                              <td>{recordTime(entry.record) || entry.session.startTime}</td>
                              <td>
                                <strong>{entry.record?.facultyName ?? entry.session.faculty}</strong>
                                <span className="att-cell-sub">{entry.record?.room ?? entry.session.room ?? 'Room not set'}</span>
                              </td>
                              <td>
                                <span
                                  className={`attendance-pill ${(entry.record?.mode ?? entry.session.mode) === 'manual' ? 'attendance-pill--manual' : ''}`}
                                >
                                  {(entry.record?.mode ?? entry.session.mode).toUpperCase()}
                                </span>
                              </td>
                              <td>
                                <AttendanceStatusBadge status={entry.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          ) : (
            <EmptyState
              icon={<History size={28} />}
              title="No attendance history"
              body="Records appear automatically after faculty submit QR or manual attendance."
            />
          )}
        </div>
      ) : null}
    </AttendanceShell>
  );
};

const AttendancePage: React.FC = () => {
  const { currentUser } = useAuth();

  if (!currentUser) return null;
  if (currentUser.role === 'admin') return <AdminAttendanceView />;
  if (currentUser.role === 'teacher') return <TeacherAttendanceView />;
  return <StudentAttendanceView />;
};

export default AttendancePage;
