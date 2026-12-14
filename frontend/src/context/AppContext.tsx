import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import toast from 'react-hot-toast';
import type {
  AdmissionApplication,
  Assignment,
  AttendanceRosterStudent,
  AttendanceSession,
  AttendanceStartPayload,
  Booking,
  Department,
  DepartmentPayload,
  DepartmentSubject,
  ExamScheduleItem,
  Feedback,
  FeeRecord,
  Grievance,
  Internship,
  Notice,
  PageType,
  Room,
  RoomPayload,
  ScheduleSlot,
  Skill,
  StudentMarkRecord,
  SystemActivity,
  UserRole,
} from '../types';
import { api } from '../api';
import { useAuth } from './AuthContext';
import {
  buildDemoBootstrap,
  computeLetterGrade,
  DEMO_ACTIVITIES,
  DEMO_ADMISSIONS,
  DEMO_ASSIGNMENTS,
  DEMO_ROSTER_STUDENTS,
  DEMO_ATTENDANCE_SESSIONS,
  DEMO_EXAMS,
  DEMO_FEES,
  DEMO_MARKS,
} from '../data/umsInstitutionalData';

const OPS_STORAGE_KEY = 'ums-demo-academic-ops-v2';
const emptyOpsStore = (): AcademicOpsStore => ({ assignments: [], exams: [], marks: [], roster: [], fees: [], admissions: [], activities: [] });
const PAGE_STORAGE_KEY = 'smart-campus-current-page';

interface AcademicOpsStore {
  assignments: Assignment[];
  exams: ExamScheduleItem[];
  marks: StudentMarkRecord[];
  roster: AttendanceRosterStudent[];
  fees: FeeRecord[];
  admissions: AdmissionApplication[];
  activities: SystemActivity[];
}

const defaultOpsStore = (): AcademicOpsStore => ({
  assignments: DEMO_ASSIGNMENTS,
  exams: DEMO_EXAMS,
  marks: DEMO_MARKS,
  roster: DEMO_ROSTER_STUDENTS,
  fees: DEMO_FEES,
  admissions: DEMO_ADMISSIONS,
  activities: DEMO_ACTIVITIES,
});

const loadOpsStore = (): AcademicOpsStore => {
  try {
    const raw = sessionStorage.getItem(OPS_STORAGE_KEY);
    if (!raw) return defaultOpsStore();
    const parsed = JSON.parse(raw) as Partial<AcademicOpsStore>;
    return {
      assignments: parsed.assignments ?? DEMO_ASSIGNMENTS,
      exams: parsed.exams ?? DEMO_EXAMS,
      marks: parsed.marks ?? DEMO_MARKS,
      roster: parsed.roster ?? DEMO_ROSTER_STUDENTS,
      fees: parsed.fees ?? DEMO_FEES,
      admissions: parsed.admissions ?? DEMO_ADMISSIONS,
      activities: parsed.activities ?? DEMO_ACTIVITIES,
    };
  } catch {
    return defaultOpsStore();
  }
};

export interface NavTrailStep {
  label: string;
  onClick?: () => void;
}

interface AppState {
  currentPage: PageType;
  setCurrentPage: (page: PageType) => void;
  goBack: () => void;
  canGoBack: boolean;
  navTrail: NavTrailStep[];
  setNavTrail: React.Dispatch<React.SetStateAction<NavTrailStep[]>>;
  selectedDepartmentId: string | null;
  setSelectedDepartmentId: (id: string | null) => void;
  selectedCourseKey: string | null;
  setSelectedCourseKey: (key: string | null) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  dataLoading: boolean;
  dataError: string | null;

  notices: Notice[];
  addNotice: (notice: Omit<Notice, 'id' | 'date' | 'targetLabel'>) => void;
  deleteNotice: (id: string) => void;
  refreshNotices: () => Promise<void>;

  feedbacks: Feedback[];
  addFeedback: (feedback: Omit<Feedback, 'id' | 'date' | 'status'>) => void;

  userSkills: Skill[];
  internships: Internship[];
  addSkill: (skill: Omit<Skill, 'id'>) => void;
  removeSkill: (id: string) => void;

  rooms: Room[];
  addRoom: (room: RoomPayload) => Promise<Room>;
  updateRoom: (id: string, room: Partial<RoomPayload>) => Promise<Room>;
  bookings: Booking[];
  addBooking: (booking: Omit<Booking, 'id' | 'status'>) => Promise<Booking>;
  approveBooking: (id: string) => void;
  cancelBooking: (id: string) => void;

  grievances: Grievance[];
  addGrievance: (grievance: Omit<Grievance, 'id' | 'date' | 'status'>) => void;
  updateGrievance: (id: string, updates: Partial<Grievance>) => void;

  attendanceSession: AttendanceSession | null;
  demoAttendanceSessions: AttendanceSession[];
  startAttendanceSession: (payload: AttendanceStartPayload) => Promise<AttendanceSession>;
  stopAttendanceSession: (id?: string) => Promise<AttendanceSession | null>;
  refreshAttendanceSession: (id: string) => Promise<AttendanceSession>;
  markAttendance: (
    sessionId: string,
    qrCode: string,
  ) => Promise<{ success: boolean; attendee?: AttendanceSession['attendees'][number]; session?: AttendanceSession; message?: string }>;
  applyManualAttendance: (
    sessionId: string,
    records: Array<{ studentId: string; studentName?: string; present: boolean }>,
  ) => Promise<AttendanceSession>;

  schedule: ScheduleSlot[];
  addScheduleSlot: (slot: Omit<ScheduleSlot, 'id'>) => void;
  updateScheduleSlot: (id: string, slot: Partial<ScheduleSlot>) => void;
  deleteScheduleSlot: (id: string) => void;

  departments: Department[];
  addDepartment: (dept: DepartmentPayload) => Promise<void>;
  updateDepartment: (id: string, updates: Partial<DepartmentPayload>) => Promise<void>;
  deleteDepartment: (id: string) => Promise<void>;
  addSubjectToDept: (deptId: string, semester: number, subject: Omit<DepartmentSubject, 'id'>) => void;
  removeSubjectFromDept: (deptId: string, semester: number, subjectId: string) => void;

  // Institutional Academic Operations
  assignments: Assignment[];
  createAssignment: (payload: Omit<Assignment, 'id' | 'submissions' | 'status'>) => Promise<boolean>;
  submitAssignment: (assignmentId: string, note: string) => Promise<boolean>;
  gradeAssignment: (assignmentId: string, studentId: string, marks: number, feedback: string) => Promise<boolean>;

  exams: ExamScheduleItem[];
  addExamSchedule: (payload: Omit<ExamScheduleItem, 'id'>) => Promise<boolean>;
  updateExamStatus: (id: string, status: ExamScheduleItem['status']) => Promise<boolean>;

  marks: StudentMarkRecord[];
  academicRoster: AttendanceRosterStudent[];
  upsertStudentMark: (
    recordId: string,
    updates: { internalMarks: number; externalMarks: number; status?: 'published' | 'draft' },
  ) => Promise<boolean>;
  publishDepartmentMarks: (courseCode: string, department: string, semester: number) => Promise<boolean>;

  fees: FeeRecord[];
  recordFeePayment: (feeId: string, paymentReference: string) => Promise<boolean>;
  issueFeeRecord: (payload: Omit<FeeRecord, 'id' | 'paidAmount' | 'status' | 'receiptNo' | 'paidDate'>) => Promise<boolean>;

  admissions: AdmissionApplication[];
  updateAdmissionStatus: (id: string, status: AdmissionApplication['status'], notes?: string) => Promise<boolean>;

  activities: SystemActivity[];
  logActivity: (action: string, module: string, severity?: SystemActivity['severity']) => void;

  refreshAppData: () => Promise<void>;
}

const AppContext = createContext<AppState | undefined>(undefined);

const generateId = () => Math.random().toString(36).substring(2, 10);
const getToday = () => new Date().toISOString().split('T')[0] ?? '';

const replaceById = <T extends { id: string }>(items: T[], id: string, next: T): T[] =>
  items.map((item) => (item.id === id ? next : item));

const notifyNotificationsChanged = () => {
  window.dispatchEvent(new Event('smart-campus-notifications-updated'));
};

const validPages: PageType[] = [
  'dashboard',
  'notices',
  'feedback',
  'skills',
  'rooms',
  'grievances',
  'attendance',
  'academics',
  'fees',
  'admissions',
  'admin_upload',
  'schedule',
  'departments',
  'department_detail',
  'course_detail',
  'profile',
  'notifications',
];

const isPageType = (value: string | null | undefined): value is PageType =>
  Boolean(value && validPages.includes(value as PageType));

const getHashPage = (): PageType | null => {
  if (typeof window === 'undefined') return null;
  const value = window.location.hash.replace(/^#\/?/, '').trim();
  return isPageType(value) ? value : null;
};

const getStoredPage = (): PageType | null => {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(PAGE_STORAGE_KEY);
    return isPageType(value) ? value : null;
  } catch {
    return null;
  }
};

const persistPage = (page: PageType) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PAGE_STORAGE_KEY, page);
  } catch {
    // ignore
  }
};

const writePageRoute = (page: PageType, replace = false) => {
  if (typeof window === 'undefined') return;
  persistPage(page);
  const nextHash = `#/${page}`;
  if (window.location.hash === nextHash) return;
  if (replace) {
    window.history.replaceState(null, '', nextHash);
  } else {
    window.history.pushState(null, '', nextHash);
  }
};

const getInitialPage = (): PageType => getHashPage() ?? getStoredPage() ?? 'dashboard';

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { currentUser, isDemoSession } = useAuth();
  const [currentPage, setCurrentPageInternal] = useState<PageType>(() => getInitialPage());
  const [history, setHistory] = useState<PageType[]>([]);
  const [navTrail, setNavTrail] = useState<NavTrailStep[]>([]);

  const setCurrentPage = useCallback((page: PageType) => {
    setCurrentPageInternal((prev) => {
      writePageRoute(page, prev === page);
      if (prev !== page) {
        setHistory((h) => [...h, prev].slice(-25));
        setNavTrail([]);
      }
      return page;
    });
  }, []);

  const goBack = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const newHistory = [...h];
      const previousPage = newHistory.pop()!;
      writePageRoute(previousPage);
      setNavTrail([]);
      setCurrentPageInternal(previousPage);
      return newHistory;
    });
  }, []);

  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | null>(null);
  const [selectedCourseKey, setSelectedCourseKey] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ums-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('ums-sidebar-collapsed', String(sidebarCollapsed));
    } catch {
      // ignore
    }
  }, [sidebarCollapsed]);

  const [notices, setNotices] = useState<Notice[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [userSkills, setUserSkills] = useState<Skill[]>([]);
  const [internships, setInternships] = useState<Internship[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [attendanceSession, setAttendanceSession] = useState<AttendanceSession | null>(null);
  const [demoAttendanceSessions, setDemoAttendanceSessions] = useState<AttendanceSession[]>(isDemoSession ? DEMO_ATTENDANCE_SESSIONS : []);
  const [schedule, setSchedule] = useState<ScheduleSlot[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  const [opsStore, setOpsStore] = useState<AcademicOpsStore>(() => isDemoSession ? loadOpsStore() : emptyOpsStore());

  useEffect(() => {
    if (!isDemoSession) return;
    try {
      sessionStorage.setItem(OPS_STORAGE_KEY, JSON.stringify(opsStore));
    } catch {
      // ignore
    }
  }, [opsStore, isDemoSession]);

  const activePollInFlightRef = useRef(false);
  const activePollNextAtRef = useRef(0);
  const activePollFailuresRef = useRef(0);

  const logActivity = useCallback(
    (action: string, module: string, severity: SystemActivity['severity'] = 'info') => {
      const next: SystemActivity = {
        id: `act-${generateId()}`,
        actor: currentUser?.name ?? 'System',
        actorRole: (currentUser?.role ?? 'admin') as UserRole,
        action,
        module,
        timestamp: 'Just now',
        severity,
      };
      setOpsStore((prev) => ({
        ...prev,
        activities: [next, ...prev.activities].slice(0, 12),
      }));
    },
    [currentUser],
  );

  const applyBootstrapData = useCallback((data: ReturnType<typeof buildDemoBootstrap>) => {
    setNotices(data.notices);
    setFeedbacks(data.feedbacks);
    setUserSkills(data.userSkills);
    setInternships(data.internships ?? []);
    setRooms(data.rooms);
    setBookings(data.bookings);
    setGrievances(data.grievances);
    setAttendanceSession(data.attendanceSession);
    setSchedule(data.schedule);
    setDepartments(data.departments);
  }, []);

  const refreshAppData = useCallback(async () => {
    const role: UserRole = currentUser?.role ?? 'student';
    setDataLoading(true);
    setDataError(null);

    if (isDemoSession) {
      applyBootstrapData(buildDemoBootstrap(role));
      setDataLoading(false);
      return;
    }

    try {
      const [data, academic, fees, admissions] = await Promise.all([
        api.app.bootstrap(),
        api.academic.bootstrap(),
        api.fees.list(),
        role === 'admin' ? api.admissions.list() : Promise.resolve([]),
      ]);
      applyBootstrapData(data);
      setOpsStore((previous) => ({ ...previous, assignments: academic.assignments, exams: academic.exams, marks: academic.marks, roster: academic.roster, fees, admissions, activities: data.activities }));
    } catch {
      setDataError('We could not load your campus records. Check your connection and try again.');
    } finally {
      setDataLoading(false);
    }
  }, [applyBootstrapData, currentUser?.role, isDemoSession]);

  const recoverMutation = useCallback((error: unknown) => {
    toast.error(error instanceof Error ? error.message : 'The change could not be saved. Please try again.');
    void refreshAppData();
  }, [refreshAppData]);

  const refreshAcademicData = useCallback(async () => {
    if (isDemoSession) return;
    const academic = await api.academic.bootstrap();
    setOpsStore((previous) => ({ ...previous, assignments: academic.assignments, exams: academic.exams, marks: academic.marks, roster: academic.roster }));
  }, [isDemoSession]);

  const refreshFeeData = useCallback(async () => {
    if (isDemoSession) return;
    const fees = await api.fees.list();
    setOpsStore((previous) => ({ ...previous, fees }));
  }, [isDemoSession]);

  const refreshAdmissionData = useCallback(async () => {
    if (isDemoSession) return;
    const admissions = await api.admissions.list();
    setOpsStore((previous) => ({ ...previous, admissions }));
  }, [isDemoSession]);

  const commitAndRefresh = useCallback(async (
    operation: Promise<unknown>,
    refresh: () => Promise<void>,
    successMessage: string,
  ): Promise<boolean> => {
    try {
      await operation;
    } catch (error) {
      recoverMutation(error);
      return false;
    }
    try {
      await refresh();
      toast.success(successMessage);
    } catch {
      toast.success(`${successMessage} Refresh the page to see the latest records.`);
    }
    return true;
  }, [recoverMutation]);

  const refreshSchedule = useCallback(async () => {
    if (isDemoSession) return;
    const nextSchedule = await api.schedule.list();
    setSchedule(nextSchedule);
  }, [isDemoSession]);

  const refreshNotices = useCallback(async () => {
    if (isDemoSession) return;
    const nextNotices = await api.notices.list();
    setNotices(nextNotices);
  }, [isDemoSession]);

  useEffect(() => {
    writePageRoute(currentPage, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleRouteChange = () => {
      const routePage = getHashPage();
      if (!routePage) {
        writePageRoute('dashboard', true);
        setCurrentPageInternal('dashboard');
        return;
      }
      persistPage(routePage);
      setNavTrail([]);
      setCurrentPageInternal(routePage);
    };

    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);

    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  useEffect(() => {
    void refreshAppData();
  }, [refreshAppData]);

  useEffect(() => {
    if (isDemoSession) return;
    const refresh = () => {
      void refreshSchedule().catch(() => {});
    };
    const interval = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
    };
  }, [isDemoSession, refreshSchedule, recoverMutation]);

  useEffect(() => {
    if (isDemoSession) return;
    const refresh = () => {
      void refreshNotices().catch(() => {});
    };
    const interval = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    window.addEventListener('smart-campus-notifications-updated', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('smart-campus-notifications-updated', refresh);
    };
  }, [isDemoSession, refreshNotices]);

  useEffect(() => {
    if (isDemoSession) return;
    const refresh = () => {
      if (activePollInFlightRef.current || Date.now() < activePollNextAtRef.current) return;
      activePollInFlightRef.current = true;
      void api.attendance
        .getActive()
        .then((session) => {
          activePollFailuresRef.current = 0;
          activePollNextAtRef.current = 0;
          setAttendanceSession(session);
        })
        .catch(() => {
          activePollFailuresRef.current += 1;
          activePollNextAtRef.current = Date.now() + Math.min(30_000, activePollFailuresRef.current * 5_000);
        })
        .finally(() => {
          activePollInFlightRef.current = false;
        });
    };

    const interval = window.setInterval(refresh, 5000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
    };
  }, [isDemoSession]);

  const addNotice = useCallback(
    (notice: Omit<Notice, 'id' | 'date' | 'targetLabel'>) => {
      const tempId = `notice-${generateId()}`;
      const audienceParts = [
        notice.targetRole && notice.targetRole !== 'all' ? `${notice.targetRole}s` : 'All Campus',
        notice.targetDepartment || null,
        notice.targetSemester ? `Sem ${notice.targetSemester}` : null,
      ].filter(Boolean);

      const optimistic: Notice = {
        ...notice,
        id: tempId,
        date: getToday(),
        targetLabel: audienceParts.join(' • '),
      };

      setNotices((prev) => [optimistic, ...prev]);
      logActivity(`Published notice: "${notice.title}"`, 'Notice Board', 'info');

      if (isDemoSession) {
        toast.success('Notice published to target audience.');
        return;
      }

      void api.notices
        .create({ ...notice, author: notice.author })
        .then((created) => {
          setNotices((prev) => replaceById(prev, tempId, created));
          notifyNotificationsChanged();
          toast.success('Notice published.');
        })
        .catch((error) => {
          setNotices((prev) => prev.filter((item) => item.id !== tempId));
          toast.error(error instanceof Error ? error.message : 'Unable to publish notice');
        });
    },
    [isDemoSession, logActivity],
  );

  const deleteNotice = useCallback(
    (id: string) => {
      setNotices((prev) => prev.filter((notice) => notice.id !== id));
      logActivity('Removed an institutional notice', 'Notice Board', 'warning');
      if (isDemoSession) {
        toast.success('Notice deleted.');
        return;
      }
      void api.notices.remove(id).then(() => toast.success('Notice deleted.')).catch(recoverMutation);
    },
    [recoverMutation, isDemoSession, logActivity],
  );

  const addFeedback = useCallback(
    (feedback: Omit<Feedback, 'id' | 'date' | 'status'>) => {
      const tempId = `fb-${generateId()}`;
      const optimistic: Feedback = {
        ...feedback,
        id: tempId,
        date: getToday(),
        status: 'pending',
      };
      setFeedbacks((prev) => [optimistic, ...prev]);
      logActivity(`Submitted ${feedback.type} feedback`, 'Feedback', 'info');

      if (isDemoSession) {
        toast.success('Feedback recorded.');
        return;
      }

      void api.feedback.create(feedback).then((created) => {
        setFeedbacks((prev) => replaceById(prev, tempId, created));
        toast.success('Feedback submitted.');
      }).catch(recoverMutation);
    },
    [recoverMutation, isDemoSession, logActivity],
  );

  const addSkill = useCallback(
    (skill: Omit<Skill, 'id'>) => {
      const tempId = `sk-${generateId()}`;
      const optimistic: Skill = { ...skill, id: tempId };
      setUserSkills((prev) => [...prev, optimistic]);
      if (isDemoSession) {
        toast.success(`Added skill: ${skill.name}`);
        return;
      }
      void api.skills.create(skill).then((created) => {
        setUserSkills((prev) => replaceById(prev, tempId, created));
      }).catch(recoverMutation);
    },
    [recoverMutation, isDemoSession],
  );

  const removeSkill = useCallback(
    (id: string) => {
      setUserSkills((prev) => prev.filter((skill) => skill.id !== id));
      if (!isDemoSession) {
        void api.skills.remove(id).catch(recoverMutation);
      }
    },
    [recoverMutation, isDemoSession],
  );

  const addBooking = useCallback(
    async (booking: Omit<Booking, 'id' | 'status'>): Promise<Booking> => {
      const tempId = `bk-${generateId()}`;
      const optimistic: Booking = {
        ...booking,
        id: tempId,
        status: currentUser?.role === 'admin' ? 'confirmed' : 'pending',
      };
      setBookings((prev) => [optimistic, ...prev]);
      logActivity(`Requested booking for ${booking.roomName}`, 'Room Booking', 'info');

      if (isDemoSession) {
        toast.success('Room booking submitted.');
        return optimistic;
      }

      try {
        const created = await api.bookings.create(booking);
        setBookings((prev) => replaceById(prev, tempId, created));
        notifyNotificationsChanged();
        return created;
      } catch (error) {
        setBookings((prev) => prev.filter((item) => item.id !== tempId));
        throw error;
      }
    },
    [currentUser?.role, isDemoSession, logActivity],
  );

  const approveBooking = useCallback(
    (id: string) => {
      if (!isDemoSession) { toast.error('This reservation cannot be approved here. Please contact the campus office.'); return; }
      setBookings((prev) =>
        prev.map((booking) => (booking.id === id ? { ...booking, status: 'confirmed' as const } : booking)),
      );
      logActivity('Approved pending room reservation', 'Room Booking', 'success');
      toast.success('Room booking approved.');
    },
    [isDemoSession, logActivity],
  );

  const addRoom = useCallback(
    async (room: RoomPayload): Promise<Room> => {
      if (isDemoSession) {
        const created: Room = { ...room, id: `rm-${generateId()}` };
        setRooms((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
        toast.success(`Added room ${room.name}`);
        return created;
      }
      const created = await api.rooms.create(room);
      setRooms((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      return created;
    },
    [isDemoSession],
  );

  const updateRoom = useCallback(
    async (id: string, room: Partial<RoomPayload>): Promise<Room> => {
      if (isDemoSession) {
        let updatedRoom: Room | undefined;
        setRooms((prev) =>
          prev
            .map((r) => {
              if (r.id !== id) return r;
              updatedRoom = { ...r, ...room };
              return updatedRoom;
            })
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
        return updatedRoom!;
      }
      const updated = await api.rooms.update(id, room);
      setRooms((prev) => replaceById(prev, id, updated).sort((a, b) => a.name.localeCompare(b.name)));
      return updated;
    },
    [isDemoSession],
  );

  const cancelBooking = useCallback(
    (id: string) => {
      setBookings((prev) =>
        prev.map((booking) => (booking.id === id ? { ...booking, status: 'cancelled' as const } : booking)),
      );
      logActivity('Cancelled room booking', 'Room Booking', 'warning');
      if (isDemoSession) {
        toast.success('Booking cancelled.');
        return;
      }
      void api.bookings.cancel(id).then((updated) => {
        setBookings((prev) => replaceById(prev, id, updated));
      }).catch(recoverMutation);
    },
    [recoverMutation, isDemoSession, logActivity],
  );

  const addGrievance = useCallback(
    (grievance: Omit<Grievance, 'id' | 'date' | 'status'>) => {
      const tempId = `grv-${generateId()}`;
      const optimistic: Grievance = {
        ...grievance,
        id: tempId,
        date: getToday(),
        status: 'submitted',
      };
      setGrievances((prev) => [optimistic, ...prev]);
      logActivity(`Submitted grievance: "${grievance.subject}"`, 'Grievances', 'warning');

      if (isDemoSession) {
        toast.success('Grievance submitted.');
        return;
      }
      void api.grievances.create(grievance).then((created) => {
        setGrievances((prev) => replaceById(prev, tempId, created));
      }).catch(recoverMutation);
    },
    [recoverMutation, isDemoSession, logActivity],
  );

  const updateGrievance = useCallback(
    (id: string, updates: Partial<Grievance>) => {
      setGrievances((prev) => prev.map((grievance) => (grievance.id === id ? { ...grievance, ...updates } : grievance)));
      logActivity(`Updated grievance status to ${updates.status ?? 'escalated'}`, 'Grievances', 'success');
      if (isDemoSession) {
        toast.success('Grievance updated.');
        return;
      }
      void api.grievances.update(id, updates).then((updated) => {
        setGrievances((prev) => replaceById(prev, id, updated));
      }).catch(recoverMutation);
    },
    [recoverMutation, isDemoSession, logActivity],
  );

  const startAttendanceSession = useCallback(
    async (payload: AttendanceStartPayload): Promise<AttendanceSession> => {
      if (isDemoSession) {
        const qr = `UMS-${payload.courseCode ?? 'CLS'}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        const session: AttendanceSession = {
          id: `ATT-${generateId()}`,
          courseName: payload.courseName ?? 'Scheduled Class',
          courseCode: payload.courseCode ?? 'COURSE',
          faculty: payload.faculty ?? currentUser?.name ?? 'Faculty',
          facultyId: payload.facultyId ?? currentUser?.id,
          department: payload.department ?? currentUser?.department ?? 'Computer Science',
          semester: payload.semester ?? 4,
          course: payload.course ?? 'B.Tech CSE',
          mode: payload.mode ?? 'hybrid',
          date: getToday(),
          startTime: new Date().toTimeString().slice(0, 5),
          duration: 50,
          currentQR: qr,
          qrExpiresAt: new Date(Date.now() + (payload.qrIntervalSeconds ?? 20) * 1000).toISOString(),
          qrIntervalSeconds: payload.qrIntervalSeconds ?? 20,
          qrHistory: [qr],
          attendees: [],
          isActive: true,
          scheduleId: payload.scheduleId,
          room: payload.room ?? 'LH-A101',
        };
        setAttendanceSession(session);
        setDemoAttendanceSessions((prev) => [session, ...prev]);
        logActivity(`Started attendance session for ${session.courseCode}`, 'Attendance', 'info');
        return session;
      }

      const session = await api.attendance.start(payload);
      setAttendanceSession(session);
      return session;
    },
    [currentUser, isDemoSession, logActivity],
  );

  const stopAttendanceSession = useCallback(
    async (id?: string): Promise<AttendanceSession | null> => {
      const sessionId = id ?? attendanceSession?.id;
      if (!sessionId) return null;

      if (isDemoSession) {
        const closed: AttendanceSession | null = attendanceSession
          ? { ...attendanceSession, isActive: false, endedAt: new Date().toISOString() }
          : null;
        setAttendanceSession(null);
        if (closed) {
          setDemoAttendanceSessions((prev) => replaceById(prev, closed.id, closed));
        }
        logActivity('Ended active attendance session', 'Attendance', 'success');
        return closed;
      }

      const session = await api.attendance.stop(sessionId);
      setAttendanceSession(session.isActive ? session : null);
      return session;
    },
    [attendanceSession, isDemoSession, logActivity],
  );

  const refreshAttendanceSession = useCallback(
    async (id: string): Promise<AttendanceSession> => {
      if (isDemoSession && attendanceSession) {
        const qr = `UMS-${attendanceSession.courseCode}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        const next: AttendanceSession = {
          ...attendanceSession,
          currentQR: qr,
          qrExpiresAt: new Date(Date.now() + (attendanceSession.qrIntervalSeconds ?? 20) * 1000).toISOString(),
          qrHistory: [...(attendanceSession.qrHistory ?? []), qr],
        };
        setAttendanceSession(next);
        return next;
      }
      const session = await api.attendance.refresh(id);
      setAttendanceSession(session);
      return session;
    },
    [attendanceSession, isDemoSession],
  );

  const markAttendance = useCallback(
    async (
      sessionId: string,
      qrCode: string,
    ): Promise<{ success: boolean; attendee?: AttendanceSession['attendees'][number]; session?: AttendanceSession; message?: string }> => {
      if (isDemoSession && attendanceSession) {
        const attendee: AttendanceSession['attendees'][number] = {
          id: `att-${generateId()}`,
          sessionId,
          studentId: currentUser?.id ?? 'STU001',
          studentName: currentUser?.name ?? 'Student',
          timestamp: new Date().toTimeString().slice(0, 5),
          qrCode,
          verified: true,
          status: 'present',
          mode: 'qr',
          department: attendanceSession.department,
          semester: attendanceSession.semester,
          course: attendanceSession.course,
          subjectName: attendanceSession.courseName,
          courseCode: attendanceSession.courseCode,
          markedAt: new Date().toISOString(),
        };
        const updated = { ...attendanceSession, attendees: [...attendanceSession.attendees, attendee] };
        setAttendanceSession(updated);
        setDemoAttendanceSessions((prev) => replaceById(prev, updated.id, updated));
        return { success: true, attendee, session: updated, message: 'Attendance marked!' };
      }

      const result = await api.attendance.mark(sessionId, { qrCode });
      if (result.session) {
        setAttendanceSession(result.session);
      } else if (result.attendee) {
        setAttendanceSession((prev) => {
          if (!prev || prev.id !== sessionId) return prev;
          const attendees = prev.attendees.some((attendee) => attendee.id === result.attendee?.id)
            ? prev.attendees.map((attendee) => (attendee.id === result.attendee?.id ? result.attendee! : attendee))
            : [...prev.attendees, result.attendee!];
          return { ...prev, attendees };
        });
      }
      return result;
    },
    [attendanceSession, currentUser, isDemoSession],
  );

  const applyManualAttendance = useCallback(
    async (
      sessionId: string,
      records: Array<{ studentId: string; studentName?: string; present: boolean }>,
    ): Promise<AttendanceSession> => {
      if (isDemoSession && attendanceSession) {
        const nowTime = new Date().toTimeString().slice(0, 5);
        const nowIso = new Date().toISOString();
        const nextAttendees = [...attendanceSession.attendees];
        records.forEach((rec) => {
          const idx = nextAttendees.findIndex((a) => a.studentId === rec.studentId);
          const entry: AttendanceSession['attendees'][number] = {
            id: idx >= 0 ? nextAttendees[idx].id : `att-${generateId()}`,
            sessionId,
            studentId: rec.studentId,
            studentName: rec.studentName ?? rec.studentId,
            timestamp: nowTime,
            verified: true,
            status: rec.present ? 'present' : 'absent',
            mode: 'manual',
            department: attendanceSession.department,
            semester: attendanceSession.semester,
            course: attendanceSession.course,
            subjectName: attendanceSession.courseName,
            courseCode: attendanceSession.courseCode,
            markedAt: nowIso,
          };
          if (idx >= 0) nextAttendees[idx] = entry;
          else nextAttendees.push(entry);
        });
        const updated: AttendanceSession = { ...attendanceSession, attendees: nextAttendees };
        setAttendanceSession(updated);
        setDemoAttendanceSessions((prev) => replaceById(prev, updated.id, updated));
        logActivity(`Saved manual attendance (${records.filter((r) => r.present).length}/${records.length} present)`, 'Attendance', 'success');
        return updated;
      }

      const session = await api.attendance.manual(sessionId, { records });
      setAttendanceSession((prev) => (prev?.id === session.id ? session : prev));
      return session;
    },
    [attendanceSession, isDemoSession, logActivity],
  );

  const addScheduleSlot = useCallback(
    (slot: Omit<ScheduleSlot, 'id'>) => {
      const tempId = `sch-${generateId()}`;
      const optimistic: ScheduleSlot = { ...slot, id: tempId };
      setSchedule((prev) => [...prev, optimistic]);
      logActivity(`Added timetable slot for ${slot.courseCode}`, 'Schedule', 'info');

      if (isDemoSession) {
        toast.success('Class slot added.');
        return;
      }
      void api.schedule
        .create(slot)
        .then((created) => {
          setSchedule((prev) => replaceById(prev, tempId, created));
          notifyNotificationsChanged();
          toast.success('Class slot added.');
        })
        .catch((error) => {
          setSchedule((prev) => prev.filter((item) => item.id !== tempId));
          toast.error(error instanceof Error ? error.message : 'Unable to add schedule slot');
        });
    },
    [isDemoSession, logActivity],
  );

  const updateScheduleSlot = useCallback(
    (id: string, updates: Partial<ScheduleSlot>) => {
      setSchedule((prev) => prev.map((slot) => (slot.id === id ? { ...slot, ...updates } : slot)));
      if (isDemoSession) {
        toast.success('Schedule updated.');
        return;
      }
      void api.schedule
        .update(id, updates)
        .then((updated) => {
          setSchedule((prev) => replaceById(prev, id, updated));
          notifyNotificationsChanged();
          toast.success('Schedule updated.');
        })
        .catch((error) => {
          void refreshSchedule().catch(recoverMutation);
          toast.error(error instanceof Error ? error.message : 'Unable to update schedule slot');
        });
    },
    [isDemoSession, refreshSchedule, recoverMutation],
  );

  const deleteScheduleSlot = useCallback(
    (id: string) => {
      setSchedule((prev) => prev.filter((slot) => slot.id !== id));
      if (isDemoSession) {
        toast.success('Class slot removed.');
        return;
      }
      void api.schedule
        .remove(id)
        .then(() => {
          notifyNotificationsChanged();
          toast.success('Class slot removed.');
        })
        .catch((error) => {
          void refreshSchedule().catch(recoverMutation);
          toast.error(error instanceof Error ? error.message : 'Unable to delete schedule slot');
        });
    },
    [isDemoSession, refreshSchedule, recoverMutation],
  );

  const addDepartment = useCallback(
    async (dept: DepartmentPayload) => {
      if (isDemoSession) {
        const created: Department = {
          id: `DEPT-${generateId()}`,
          name: dept.name,
          code: dept.code,
          course: dept.course,
          overview: dept.overview,
          eligibility: dept.eligibility,
          totalSemesters: dept.totalSemesters,
          hod: dept.hod,
          semesters: (dept.semesters ?? []).map((sem) => ({
            semester: sem.semester,
            subjects: sem.subjects.map((sub) => ({ ...sub, id: sub.id ?? `sub-${generateId()}` })),
          })),
        };
        setDepartments((prev) => [...prev, created]);
        logActivity(`Created department ${dept.name}`, 'Departments', 'success');
        return;
      }
      const nextDepartments = await api.departments.create(dept);
      setDepartments(nextDepartments);
    },
    [isDemoSession, logActivity],
  );

  const updateDepartment = useCallback(
    async (id: string, updates: Partial<DepartmentPayload>) => {
      if (isDemoSession) {
        setDepartments((prev) =>
          prev.map((d) =>
            d.id === id
              ? {
                  ...d,
                  ...updates,
                  semesters: updates.semesters
                    ? updates.semesters.map((s) => ({
                        semester: s.semester,
                        subjects: s.subjects.map((sub) => ({ ...sub, id: sub.id ?? `sub-${generateId()}` })),
                      }))
                    : d.semesters,
                }
              : d,
          ),
        );
        return;
      }
      const nextDepartments = await api.departments.update(id, updates);
      setDepartments(nextDepartments);
    },
    [isDemoSession],
  );

  const deleteDepartment = useCallback(
    async (id: string) => {
      if (!isDemoSession) {
        await api.departments.remove(id);
      }
      setDepartments((prev) => prev.filter((department) => department.id !== id));
      logActivity('Deleted department record', 'Departments', 'warning');
    },
    [isDemoSession, logActivity],
  );

  const addSubjectToDept = useCallback(
    (deptId: string, semester: number, subject: Omit<DepartmentSubject, 'id'>) => {
      if (isDemoSession) {
        const nextSub: DepartmentSubject = { ...subject, id: `sub-${generateId()}` };
        setDepartments((prev) =>
          prev.map((d) => {
            if (d.id !== deptId) return d;
            const hasSem = d.semesters.some((s) => s.semester === semester);
            const semesters = hasSem
              ? d.semesters.map((s) => (s.semester === semester ? { ...s, subjects: [...s.subjects, nextSub] } : s))
              : [...d.semesters, { semester, subjects: [nextSub] }];
            return { ...d, semesters };
          }),
        );
        return;
      }
      void api.departments.addSubject(deptId, semester, subject).then((nextDepartments) => {
        setDepartments(nextDepartments);
      }).catch(recoverMutation);
    },
    [recoverMutation, isDemoSession],
  );

  const removeSubjectFromDept = useCallback(
    (deptId: string, _semester: number, subjectId: string) => {
      setDepartments((prev) =>
        prev.map((department) => {
          if (department.id !== deptId) return department;
          return {
            ...department,
            semesters: department.semesters
              .map((semester) => ({
                ...semester,
                subjects: semester.subjects.filter((subject) => subject.id !== subjectId),
              }))
              .filter((semester) => semester.subjects.length > 0),
          };
        }),
      );
      if (!isDemoSession) {
        void api.departments.removeSubject(deptId, subjectId).catch(recoverMutation);
      }
    },
    [recoverMutation, isDemoSession],
  );

  // ── Academic Operations Actions ─────────────────────────────────────────
  const createAssignment = useCallback(
    async (payload: Omit<Assignment, 'id' | 'submissions' | 'status'>): Promise<boolean> => {
      if (!isDemoSession) {
        return commitAndRefresh(api.academic.createAssignment(payload), refreshAcademicData, 'Assignment published.');
      }
      const created: Assignment = {
        ...payload,
        id: `ASG-${generateId()}`,
        status: 'active',
        submissions: [
          { studentId: 'STU001', studentName: 'Rahul Sharma', enrollmentNo: 'CS2024001', status: 'pending' },
          { studentId: 'STU002', studentName: 'Priya Patel', enrollmentNo: 'CS2024002', status: 'pending' },
          { studentId: 'STU005', studentName: 'Ankit Singh', enrollmentNo: 'CS2024003', status: 'pending' },
        ],
      };
      setOpsStore((prev) => ({ ...prev, assignments: [created, ...prev.assignments] }));
      logActivity(`Published assignment "${payload.title}" (${payload.courseCode})`, 'Assignments', 'info');
      toast.success('Assignment published to enrolled students.');
      return true;
    },
    [commitAndRefresh, isDemoSession, logActivity, refreshAcademicData],
  );

  const submitAssignment = useCallback(
    async (assignmentId: string, note: string): Promise<boolean> => {
      if (!isDemoSession) {
        return commitAndRefresh(api.academic.submitAssignment(assignmentId, note), refreshAcademicData, 'Assignment submitted successfully.');
      }
      const studentId = currentUser?.id ?? 'STU001';
      const studentName = currentUser?.name ?? 'Rahul Sharma';
      const enrollmentNo = currentUser?.enrollmentNo ?? 'CS2024001';
      const now = new Date().toISOString().slice(0, 16).replace('T', ' ');

      setOpsStore((prev) => ({
        ...prev,
        assignments: prev.assignments.map((asg) => {
          if (asg.id !== assignmentId) return asg;
          const exists = asg.submissions.some((s) => s.studentId === studentId);
          const nextSubs = exists
            ? asg.submissions.map((s) =>
                s.studentId === studentId
                  ? { ...s, status: 'submitted' as const, submittedAt: now, submissionNote: note }
                  : s,
              )
            : [
                ...asg.submissions,
                {
                  studentId,
                  studentName,
                  enrollmentNo,
                  status: 'submitted' as const,
                  submittedAt: now,
                  submissionNote: note,
                },
              ];
          return { ...asg, submissions: nextSubs };
        }),
      }));
      logActivity(`Submitted coursework for ${assignmentId}`, 'Assignments', 'success');
      toast.success('Assignment submitted successfully.');
      return true;
    },
    [commitAndRefresh, isDemoSession, currentUser, logActivity, refreshAcademicData],
  );

  const gradeAssignment = useCallback(
    async (assignmentId: string, studentId: string, marks: number, feedback: string): Promise<boolean> => {
      if (!isDemoSession) {
        return commitAndRefresh(api.academic.gradeAssignment(assignmentId, studentId, marks, feedback), refreshAcademicData, 'Grade and feedback saved.');
      }
      setOpsStore((prev) => ({
        ...prev,
        assignments: prev.assignments.map((asg) => {
          if (asg.id !== assignmentId) return asg;
          return {
            ...asg,
            submissions: asg.submissions.map((s) =>
              s.studentId === studentId
                ? { ...s, status: 'graded' as const, marksObtained: marks, feedback }
                : s,
            ),
          };
        }),
      }));
      logActivity(`Graded submission for ${studentId}`, 'Assignments', 'success');
      toast.success('Grade & feedback saved.');
      return true;
    },
    [commitAndRefresh, isDemoSession, logActivity, refreshAcademicData],
  );

  const addExamSchedule = useCallback(
    async (payload: Omit<ExamScheduleItem, 'id'>): Promise<boolean> => {
      if (!isDemoSession) {
        return commitAndRefresh(api.academic.createExam(payload), refreshAcademicData, 'Examination scheduled.');
      }
      const created: ExamScheduleItem = { ...payload, id: `EXM-${generateId()}` };
      setOpsStore((prev) => ({ ...prev, exams: [created, ...prev.exams] }));
      logActivity(`Scheduled ${payload.examType} for ${payload.courseCode}`, 'Examinations', 'info');
      toast.success('Examination schedule added.');
      return true;
    },
    [commitAndRefresh, isDemoSession, logActivity, refreshAcademicData],
  );

  const updateExamStatus = useCallback(
    async (id: string, status: ExamScheduleItem['status']): Promise<boolean> => {
      if (!isDemoSession) {
        return commitAndRefresh(api.academic.updateExamStatus(id, status), refreshAcademicData, 'Examination status updated.');
      }
      setOpsStore((prev) => ({
        ...prev,
        exams: prev.exams.map((ex) => (ex.id === id ? { ...ex, status } : ex)),
      }));
      logActivity(`Updated exam ${id} status to ${status}`, 'Examinations', 'info');
      toast.success('Examination status updated.');
      return true;
    },
    [commitAndRefresh, isDemoSession, logActivity, refreshAcademicData],
  );

  const upsertStudentMark = useCallback(
    async (
      recordId: string,
      updates: { internalMarks: number; externalMarks: number; status?: 'published' | 'draft' },
    ): Promise<boolean> => {
      if (!isDemoSession) {
        return commitAndRefresh(api.academic.updateMark(recordId, updates), refreshAcademicData, 'Student marks updated.');
      }
      const totalMarks = Math.min(100, Math.max(0, updates.internalMarks + updates.externalMarks));
      const { grade, gradePoints } = computeLetterGrade(totalMarks);

      setOpsStore((prev) => ({
        ...prev,
        marks: prev.marks.map((m) =>
          m.id === recordId
            ? {
                ...m,
                internalMarks: updates.internalMarks,
                externalMarks: updates.externalMarks,
                totalMarks,
                grade,
                gradePoints,
                status: updates.status ?? m.status,
              }
            : m,
        ),
      }));
      logActivity(`Updated marks record ${recordId} (${totalMarks}/100, Grade ${grade})`, 'Marks Entry', 'success');
      toast.success('Student marks updated.');
      return true;
    },
    [commitAndRefresh, isDemoSession, logActivity, refreshAcademicData],
  );

  const publishDepartmentMarks = useCallback(
    async (courseCode: string, department: string, semester: number): Promise<boolean> => {
      if (!isDemoSession) {
        return commitAndRefresh(api.academic.publishMarks(courseCode, department, semester), refreshAcademicData, `Results published for ${courseCode}.`);
      }
      setOpsStore((prev) => ({
        ...prev,
        marks: prev.marks.map((m) => (m.courseCode === courseCode && m.department === department && m.semester === semester ? { ...m, status: 'published' } : m)),
      }));
      logActivity(`Published examination results for ${courseCode}`, 'Examinations', 'success');
      toast.success(`Results published for ${courseCode}.`);
      return true;
    },
    [commitAndRefresh, isDemoSession, logActivity, refreshAcademicData],
  );

  const recordFeePayment = useCallback(
    async (feeId: string, paymentReference: string): Promise<boolean> => {
      if (!isDemoSession) {
        return commitAndRefresh(api.fees.settle(feeId, paymentReference), refreshFeeData, 'Verified payment recorded.');
      }
      const today = getToday();
      const receipt = `RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;
      setOpsStore((prev) => ({
        ...prev,
        fees: prev.fees.map((f) =>
          f.id === feeId
            ? {
                ...f,
                paidAmount: f.totalAmount,
                status: 'paid',
                paidDate: today,
                receiptNo: f.receiptNo ?? receipt,
                paymentReference,
              }
            : f,
        ),
      }));
      logActivity(`Recorded fee settlement for invoice ${feeId}`, 'Fee Collection', 'success');
      toast.success('Payment recorded and receipt generated.');
      return true;
    },
    [commitAndRefresh, isDemoSession, logActivity, refreshFeeData],
  );

  const issueFeeRecord = useCallback(
    async (payload: Omit<FeeRecord, 'id' | 'paidAmount' | 'status' | 'receiptNo' | 'paidDate'>): Promise<boolean> => {
      if (!isDemoSession) {
        return commitAndRefresh(api.fees.issue(payload), refreshFeeData, 'Fee invoice issued.');
      }
      const created: FeeRecord = {
        ...payload,
        id: `FEE-${generateId().toUpperCase()}`,
        paidAmount: 0,
        status: 'pending',
      };
      setOpsStore((prev) => ({ ...prev, fees: [created, ...prev.fees] }));
      logActivity(`Issued fee invoice for ${payload.studentName}`, 'Fee Collection', 'info');
      toast.success('Fee invoice issued.');
      return true;
    },
    [commitAndRefresh, isDemoSession, logActivity, refreshFeeData],
  );

  const updateAdmissionStatus = useCallback(
    async (id: string, status: AdmissionApplication['status'], notes?: string): Promise<boolean> => {
      if (!isDemoSession) {
        return commitAndRefresh(api.admissions.updateStatus(id, status, notes), refreshAdmissionData, `Application status updated to ${status}.`);
      }
      setOpsStore((prev) => ({
        ...prev,
        admissions: prev.admissions.map((app) =>
          app.id === id ? { ...app, status, notes: notes ?? app.notes } : app,
        ),
      }));
      logActivity(`Marked admission ${id} as ${status}`, 'Admissions', status === 'approved' ? 'success' : 'warning');
      toast.success(`Application status updated to ${status}.`);
      return true;
    },
    [commitAndRefresh, isDemoSession, logActivity, refreshAdmissionData],
  );

  return (
    <AppContext.Provider
      value={{
        currentPage,
        setCurrentPage,
        goBack,
        canGoBack: history.length > 0,
        navTrail,
        setNavTrail,
        selectedDepartmentId,
        setSelectedDepartmentId,
        selectedCourseKey,
        setSelectedCourseKey,
        sidebarOpen,
        setSidebarOpen,
        sidebarCollapsed,
        setSidebarCollapsed,
        dataLoading,
        dataError,
        notices,
        addNotice,
        deleteNotice,
        refreshNotices,
        feedbacks,
        addFeedback,
        userSkills,
        internships,
        addSkill,
        removeSkill,
        rooms,
        addRoom,
        updateRoom,
        bookings,
        addBooking,
        approveBooking,
        cancelBooking,
        grievances,
        addGrievance,
        updateGrievance,
        attendanceSession,
        demoAttendanceSessions,
        startAttendanceSession,
        stopAttendanceSession,
        refreshAttendanceSession,
        markAttendance,
        applyManualAttendance,
        schedule,
        addScheduleSlot,
        updateScheduleSlot,
        deleteScheduleSlot,
        departments,
        addDepartment,
        updateDepartment,
        deleteDepartment,
        addSubjectToDept,
        removeSubjectFromDept,
        assignments: opsStore.assignments,
        createAssignment,
        submitAssignment,
        gradeAssignment,
        exams: opsStore.exams,
        addExamSchedule,
        updateExamStatus,
        marks: opsStore.marks,
        academicRoster: opsStore.roster,
        upsertStudentMark,
        publishDepartmentMarks,
        fees: opsStore.fees,
        recordFeePayment,
        issueFeeRecord,
        admissions: opsStore.admissions,
        updateAdmissionStatus,
        activities: opsStore.activities,
        logActivity,
        refreshAppData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppState => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};

/** Synchronizes navbar breadcrumb steps with the active page/view state. */
export const useBreadcrumbs = (
  steps: NavTrailStep[],
  deps: React.DependencyList,
): void => {
  const { setNavTrail } = useApp();

  useEffect(() => {
    setNavTrail(steps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};
