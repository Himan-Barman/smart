import { HttpError } from '../../lib/errors.js';
import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { findActiveAttendanceSessionForUser, getAttendanceUser, publicStudentId } from '../../lib/attendance-access.js';
import { departmentsMatch } from '../../lib/department-matching.js';
import { findVisibleBookingsForUser } from '../../lib/booking-targeting.js';
import { withDbReadRetry } from '../../lib/db-read-retry.js';
import { getManagedUserData, type ManagedUserData } from '../../lib/managed-users.js';
import { findVisibleNoticesForUser } from '../../lib/notice-targeting.js';
import { prisma } from '../../lib/prisma.js';
import { findScheduleForUser } from '../../lib/schedule-access.js';
import { serializer } from '../../lib/serializers.js';
import { requireAuth } from '../../middleware/auth.js';

export const appDataRouter = Router();

appDataRouter.use(requireAuth);

const emptyManagedUserData = (): ManagedUserData => ({
  managedPersons: [],
  users: [],
});

const safeBootstrapQuery = async <T>(
  label: string,
  query: () => Promise<T>,
  _fallback: T,
): Promise<T> => {
  try {
    return await withDbReadRetry(`bootstrap ${label}`, query);
  } catch (error) {
    console.error(`Bootstrap ${label} query failed`, error);
    throw new HttpError(503, 'Campus records are temporarily unavailable. Please try again.');
  }
};

const serializeBootstrapList = <T, U>(
  label: string,
  items: T[],
  serialize: (item: T) => U,
): U[] =>
  items.flatMap((item) => {
    try {
      return [serialize(item)];
    } catch (error) {
      console.error(`Bootstrap ${label} serialization failed`, error);
      return [];
    }
  });

const serializeBootstrapValue = <T, U>(
  label: string,
  item: T | null,
  serialize: (item: T) => U,
): U | null => {
  if (!item) return null;

  try {
    return serialize(item);
  } catch (error) {
    console.error(`Bootstrap ${label} serialization failed`, error);
    return null;
  }
};

appDataRouter.get(
  '/bootstrap',
  asyncHandler(async (req, res) => {
    const userId = req.auth!.userId;
    const role = req.auth!.role;

    const notices = await safeBootstrapQuery(
      'notices',
      () => findVisibleNoticesForUser(userId),
      [],
    );
    const feedbacks = await safeBootstrapQuery(
      'feedbacks',
      () => prisma.feedback.findMany({ where: role === 'admin' ? undefined : { userId }, orderBy: { date: 'desc' } }),
      [],
    );
    const skills = await safeBootstrapQuery(
      'skills',
      () => prisma.skill.findMany({ where: { userId }, orderBy: { name: 'asc' } }),
      [],
    );
    const internships = await safeBootstrapQuery(
      'internships',
      () => prisma.internship.findMany({ orderBy: { deadline: 'asc' } }),
      [],
    );
    const rooms = await safeBootstrapQuery(
      'rooms',
      () => (role === 'student' ? Promise.resolve([]) : prisma.room.findMany({ orderBy: { name: 'asc' } })),
      [],
    );
    const bookings = await safeBootstrapQuery(
      'bookings',
      () => findVisibleBookingsForUser(userId),
      [],
    );
    const grievances = await safeBootstrapQuery(
      'grievances',
      () => prisma.grievance.findMany({
        where:
          role === 'student'
            ? { submitterId: userId }
            : role === 'teacher'
              ? { OR: [{ assignedTo: 'TEACHER' }, { submitterId: userId }] }
              : undefined,
        orderBy: { date: 'desc' },
      }),
      [],
    );
    const attendanceViewer = role === 'student' ? await getAttendanceUser(userId) : null;
    const activeSession = await safeBootstrapQuery(
      'active attendance session',
      async () => {
        return findActiveAttendanceSessionForUser(userId, role);
      },
      null,
    );
    const schedule = await safeBootstrapQuery(
      'schedule',
      () => findScheduleForUser(userId, role),
      [],
    );
    const departments = await safeBootstrapQuery(
      'departments',
      () => prisma.department.findMany({
        include: { semesters: { include: { subjects: { include: { facultyPerson: { select: { name: true } } } } } } },
        orderBy: { name: 'asc' },
      }),
      [],
    );
    const notifications = await safeBootstrapQuery(
      'notifications',
      () => prisma.notification.findMany({ where: { userId }, orderBy: { date: 'desc' } }),
      [],
    );
    const managedUserData = await safeBootstrapQuery<ManagedUserData>(
      'managed users',
      async () => (role === 'admin' ? getManagedUserData() : emptyManagedUserData()),
      emptyManagedUserData(),
    );
    const auditEvents = role === 'admin'
      ? await safeBootstrapQuery('audit events', () => prisma.auditEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }), [])
      : [];

    res.json({
      notices: serializeBootstrapList('notices', notices, (notice) => serializer.notice(notice)),
      feedbacks: serializeBootstrapList('feedbacks', feedbacks, (feedback) => serializer.feedback(feedback)),
      userSkills: serializeBootstrapList('skills', skills, (skill) => serializer.skill(skill)),
      internships: serializeBootstrapList('internships', internships, (internship) => serializer.internship(internship)),
      rooms: serializeBootstrapList('rooms', rooms, (room) => serializer.room(room)),
      bookings: serializeBootstrapList('bookings', bookings, (booking) => serializer.booking(booking)),
      grievances: serializeBootstrapList('grievances', grievances.filter((grievance) => role !== 'teacher' || grievance.submitterId === userId || departmentsMatch(departments, grievance.department, req.auth!.department)), (grievance) => serializer.grievance(grievance)),
      attendanceSession: serializeBootstrapValue(
        'active attendance session',
        activeSession,
        (session) => serializer.attendanceSession(session, session.attendees, {
          role,
          userId,
          studentId: attendanceViewer ? publicStudentId(attendanceViewer) : undefined,
        }),
      ),
      schedule: serializeBootstrapList('schedule', schedule, (slot) => serializer.schedule(slot)),
      departments: serializeBootstrapList('departments', departments, (department) => serializer.department(department)),
      notifications: serializeBootstrapList('notifications', notifications, (notification) => serializer.notification(notification)),
      registeredPersons: managedUserData.managedPersons,
      registeredUsers: managedUserData.users.map((user) => serializer.user(user)),
      activities: auditEvents.map((event) => ({
        id: event.id,
        actor: event.actorName,
        actorRole: event.actorRole.toLowerCase(),
        action: event.action,
        module: event.module,
        timestamp: event.createdAt.toISOString(),
        severity: event.severity.toLowerCase(),
      })),
    });
  }),
);
