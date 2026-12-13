import type { AttendanceRecord, AttendanceSession, Prisma, ScheduleSlot } from '@prisma/client';
import { departmentAliasesFor, departmentsMatch, normalizeDepartmentKey } from './department-matching.js';
import { mapper } from './mappers.js';
import { prisma } from './prisma.js';

export const QR_TTL_MS = 10_000;
export const QR_INTERVAL_OPTIONS = [10, 15, 20, 30] as const;

export const attendanceSessionScheduledEnd = async (
  session: Pick<AttendanceSession, 'scheduleId' | 'date'>,
): Promise<Date | null> => {
  if (!session.scheduleId) return null;
  const schedule = await prisma.scheduleSlot.findUnique({ where: { id: session.scheduleId }, select: { endTime: true } });
  if (!schedule) return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(schedule.endTime);
  if (!match) return null;
  const endMinutes = Number(match[1]) * 60 + Number(match[2]);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(session.date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const endAt = Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day),
    Math.floor(endMinutes / 60), endMinutes % 60) - 330 * 60_000;
  return new Date(endAt);
};

export const attendanceSessionScheduledEndPassed = async (
  session: Pick<AttendanceSession, 'scheduleId' | 'date'>,
): Promise<boolean> => {
  const endAt = await attendanceSessionScheduledEnd(session);
  return endAt !== null && Date.now() >= endAt.getTime();
};

export const closeEndedAttendanceSessions = async (): Promise<void> => {
  const sessions = await prisma.attendanceSession.findMany({
    where: { isActive: true, scheduleId: { not: null } },
    select: { id: true, scheduleId: true, date: true, createdAt: true },
  });
  for (const session of sessions) {
    const end = await attendanceSessionScheduledEnd(session);
    if (!end || end.getTime() > Date.now()) continue;
    const endedAt = new Date(Math.max(end.getTime(), session.createdAt.getTime()));
    await prisma.attendanceSession.updateMany({
      where: { id: session.id, isActive: true },
      data: { isActive: false, endedAt, duration: Math.max(0, Math.round((endedAt.getTime() - session.createdAt.getTime()) / 60_000)) },
    });
  }
};

export const attendanceUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  department: true,
  enrollmentNo: true,
  employeeId: true,
  semester: true,
  course: true,
} as const;

export type AttendanceUser = Prisma.UserGetPayload<{ select: typeof attendanceUserSelect }>;
export type AttendanceSessionWithRecords = AttendanceSession & { attendees: AttendanceRecord[] };

const sessionWithAttendees = {
  attendees: true,
} satisfies Prisma.AttendanceSessionInclude;

export const publicStudentId = (user: Pick<AttendanceUser, 'id' | 'enrollmentNo'>): string =>
  user.enrollmentNo || user.id;

export const roleOf = (user: Pick<AttendanceUser, 'role'>): 'admin' | 'teacher' | 'student' =>
  mapper.roleToClient(user.role);

export const getAttendanceUser = (userId: string): Promise<AttendanceUser | null> =>
  prisma.user.findUnique({ where: { id: userId }, select: attendanceUserSelect });

const getDepartments = () => prisma.department.findMany({ select: { name: true, code: true, course: true } });

const teacherIds = (user: Pick<AttendanceUser, 'id' | 'employeeId'>): string[] =>
  [user.id, user.employeeId].filter((value): value is string => Boolean(value)).map(normalizeDepartmentKey);

export const studentMatchesSession = async (
  user: AttendanceUser,
  session: Pick<AttendanceSession, 'department' | 'semester'>,
): Promise<boolean> => {
  if (roleOf(user) !== 'student' || !user.semester || !session.semester) return false;
  const departments = await getDepartments();
  return departmentsMatch(departments, user.department, session.department) && user.semester === session.semester;
};

export const scheduleCanBeManagedBy = (
  user: AttendanceUser,
  schedule: Pick<ScheduleSlot, 'facultyId' | 'department'>,
): boolean => {
  const role = roleOf(user);
  if (role === 'admin') return true;
  if (role !== 'teacher') return false;
  return teacherIds(user).includes(normalizeDepartmentKey(schedule.facultyId));
};

export const sessionCanBeManagedBy = async (
  user: AttendanceUser,
  session: Pick<AttendanceSession, 'startedById' | 'facultyId'>,
): Promise<boolean> => {
  const role = roleOf(user);
  if (role === 'admin') return true;
  if (role !== 'teacher') return false;
  if (session.startedById === user.id) return true;
  if (session.facultyId && teacherIds(user).includes(normalizeDepartmentKey(session.facultyId))) return true;
  return false;
};

export const findActiveAttendanceSessionForUser = async (
  userId: string,
  authRole: 'admin' | 'teacher' | 'student',
): Promise<AttendanceSessionWithRecords | null> => {
  const user = await getAttendanceUser(userId);
  if (!user) return null;

  const role = roleOf(user) || authRole;
  const where: Prisma.AttendanceSessionWhereInput = { isActive: true };
  if (role === 'teacher') {
    where.OR = [{ startedById: user.id }, { facultyId: { in: [user.id, user.employeeId].filter((id): id is string => Boolean(id)) } }];
  } else if (role === 'student') {
    if (!user.semester) return null;
    const departments = await getDepartments();
    where.department = { in: departmentAliasesFor(departments, user.department), mode: 'insensitive' };
    where.semester = user.semester;
  }
  const sessions = await prisma.attendanceSession.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: sessionWithAttendees,
  });

  if (role === 'admin') return sessions[0] ?? null;

  for (const session of sessions) {
    if (role === 'teacher' && await sessionCanBeManagedBy(user, session)) return session;
    if (role === 'student' && await studentMatchesSession(user, session)) return session;
  }

  return null;
};

export const findAttendanceSessionsForUser = async (
  userId: string,
  authRole: 'admin' | 'teacher' | 'student',
  take = 80,
): Promise<AttendanceSessionWithRecords[]> => {
  const user = await getAttendanceUser(userId);
  if (!user) return [];

  const role = roleOf(user) || authRole;
  const where: Prisma.AttendanceSessionWhereInput = {};
  if (role === 'teacher') {
    where.OR = [{ startedById: user.id }, { facultyId: { in: [user.id, user.employeeId].filter((id): id is string => Boolean(id)) } }];
  } else if (role === 'student') {
    const departments = await getDepartments();
    where.OR = [
      { attendees: { some: { userId: user.id } } },
      { attendees: { some: { studentId: publicStudentId(user) } } },
      ...(user.semester ? [{ department: { in: departmentAliasesFor(departments, user.department), mode: 'insensitive' as const }, semester: user.semester }] : []),
    ];
  }
  const sessions = await prisma.attendanceSession.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: sessionWithAttendees,
    take,
  });

  if (role === 'admin') return sessions;

  const visible: AttendanceSessionWithRecords[] = [];
  for (const session of sessions) {
    if (role === 'teacher' && await sessionCanBeManagedBy(user, session)) {
      visible.push(session);
    } else if (role === 'student') {
      const hasRecord = session.attendees.some((record) =>
        record.userId === user.id || normalizeDepartmentKey(record.studentId) === normalizeDepartmentKey(publicStudentId(user)),
      );
      if (hasRecord || await studentMatchesSession(user, session)) {
        visible.push(session);
      }
    }
  }

  return visible;
};
