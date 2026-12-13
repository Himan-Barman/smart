import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/async-handler.js';
import { HttpError } from '../../lib/errors.js';
import { mapper } from '../../lib/mappers.js';
import { prisma } from '../../lib/prisma.js';
import { serializer } from '../../lib/serializers.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

export const departmentRouter = Router();

departmentRouter.use(requireAuth);

const getDepartmentList = async () => {
  const departments = await prisma.department.findMany({
    include: {
      semesters: {
        include: {
          subjects: { include: { facultyPerson: { select: { name: true } } } },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  return departments.map((department) => serializer.department(department));
};

departmentRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await getDepartmentList());
  }),
);

const departmentSubjectSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  code: z.string().min(1),
  credits: z.number().int().min(1).max(10),
  type: z.enum(['core', 'elective', 'lab', 'project']),
  facultyPersonId: z.string().trim().min(1).nullable().optional(),
});

const departmentSemesterSchema = z.object({
  semester: z.number().int().min(1),
  subjects: z.array(departmentSubjectSchema).default([]),
});

const departmentSchema = z.object({
  name: z.string().trim().min(1),
  code: z.string().trim().min(1),
  course: z.string().trim().min(1),
  overview: z.string().trim().max(600).optional(),
  eligibility: z.string().trim().max(500).optional(),
  totalSemesters: z.number().int().min(1).max(16),
  hod: z.string().trim().min(1),
  semesters: z.array(departmentSemesterSchema).optional(),
});

type DepartmentPayload = z.infer<typeof departmentSchema>;
const departmentUpdateSchema = departmentSchema.partial();
type DepartmentUpdatePayload = z.infer<typeof departmentUpdateSchema>;

const normalizeDepartmentPayload = (payload: DepartmentPayload): DepartmentPayload => ({
  ...payload,
  name: payload.name.trim(),
  code: payload.code.trim().toUpperCase(),
  course: payload.course.trim(),
  hod: payload.hod.trim(),
  semesters: payload.semesters?.map((semester) => ({
    semester: semester.semester,
    subjects: semester.subjects.map((subject) => ({
      ...subject,
      name: subject.name.trim(),
      code: subject.code.trim().toUpperCase(),
    })).filter((subject) => subject.name && subject.code),
  })),
});

const normalizeDepartmentUpdate = (payload: DepartmentUpdatePayload): DepartmentUpdatePayload => ({
  ...payload,
  ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
  ...(payload.code !== undefined ? { code: payload.code.trim().toUpperCase() } : {}),
  ...(payload.course !== undefined ? { course: payload.course.trim() } : {}),
  ...(payload.hod !== undefined ? { hod: payload.hod.trim() } : {}),
  ...(payload.semesters !== undefined ? {
    semesters: payload.semesters.map((semester) => ({
      semester: semester.semester,
      subjects: semester.subjects.map((subject) => ({
        ...subject,
        name: subject.name.trim(),
        code: subject.code.trim().toUpperCase(),
      })).filter((subject) => subject.name && subject.code),
    })),
  } : {}),
});

const assertDepartmentStructure = (payload: Pick<DepartmentPayload, 'totalSemesters' | 'semesters'>): void => {
  if (!payload.semesters) return;

  const seenSemesters = new Set<number>();
  for (const semester of payload.semesters) {
    if (semester.semester > payload.totalSemesters) {
      throw new HttpError(400, `Semester ${semester.semester} exceeds total semesters.`);
    }
    if (seenSemesters.has(semester.semester)) {
      throw new HttpError(400, `Semester ${semester.semester} is duplicated.`);
    }
    seenSemesters.add(semester.semester);

    const seenCodes = new Set<string>();
    for (const subject of semester.subjects) {
      const code = subject.code.trim().toUpperCase();
      if (seenCodes.has(code)) {
        throw new HttpError(400, `Subject code ${code} is duplicated in semester ${semester.semester}.`);
      }
      seenCodes.add(code);
    }
  }
};

const assertAssignableFaculty = async (semesters: DepartmentPayload['semesters']): Promise<void> => {
  const ids = [...new Set(semesters?.flatMap((semester) => semester.subjects.map((subject) => subject.facultyPersonId).filter((id): id is string => Boolean(id))) ?? [])];
  if (ids.length === 0) return;
  const faculty = await prisma.registeredPerson.findMany({ where: { id: { in: ids }, role: { in: ['TEACHER', 'teacher'] } }, select: { id: true } });
  if (faculty.length !== ids.length) throw new HttpError(400, 'Choose faculty members from the registered faculty directory.');
};

const semesterCreateData = (semesters: DepartmentPayload['semesters']) => (
  semesters?.map((semester) => ({
    semester: semester.semester,
    subjects: {
      create: semester.subjects.map((subject) => ({
        name: subject.name,
        code: subject.code,
        credits: subject.credits,
        type: mapper.subjectTypeFromClient(subject.type),
        facultyPersonId: subject.facultyPersonId ?? null,
      })),
    },
  })) ?? []
);

departmentRouter.post(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const payload = normalizeDepartmentPayload(departmentSchema.parse(req.body));
    assertDepartmentStructure(payload);
    await assertAssignableFaculty(payload.semesters);

    const existing = await prisma.department.findUnique({ where: { code: payload.code } });
    if (existing) {
      throw new HttpError(409, 'Department with this code already exists');
    }

    await prisma.department.create({
      data: {
        id: `DEPT-${Date.now().toString(36).toUpperCase()}`,
        name: payload.name,
        code: payload.code,
        course: payload.course,
        overview: payload.overview ?? '',
        eligibility: payload.eligibility ?? '',
        totalSemesters: payload.totalSemesters,
        hod: payload.hod,
        semesters: {
          create: semesterCreateData(payload.semesters),
        },
      },
    });

    res.status(201).json(await getDepartmentList());
  }),
);

departmentRouter.patch(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    const payload = normalizeDepartmentUpdate(departmentUpdateSchema.parse(req.body));

    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, 'Department not found');
    }

    if (payload.code && payload.code !== existing.code) {
      const duplicate = await prisma.department.findUnique({ where: { code: payload.code } });
      if (duplicate) {
        throw new HttpError(409, 'Department with this code already exists');
      }
    }

    const nextTotalSemesters = payload.totalSemesters ?? existing.totalSemesters;
    assertDepartmentStructure({
      totalSemesters: nextTotalSemesters,
      semesters: payload.semesters,
    });
    await assertAssignableFaculty(payload.semesters);

    if (payload.totalSemesters && payload.totalSemesters < existing.totalSemesters) {
      const [userBeyondLimit, scheduleBeyondLimit] = await Promise.all([
        prisma.registeredPerson.count({
          where: { department: existing.name, semester: { gt: payload.totalSemesters } },
        }),
        prisma.scheduleSlot.count({
          where: { department: existing.name, semester: { gt: payload.totalSemesters } },
        }),
      ]);
      if (userBeyondLimit + scheduleBeyondLimit > 0) {
        throw new HttpError(409, 'Cannot reduce semesters while users or schedules exist above the new limit.');
      }
    }

    const scheduleUpdates: Array<{ id: string; facultyId: string; faculty: string }> = [];
    if (payload.semesters !== undefined) {
      const subjects = new Map<string, { facultyPersonId?: string | null }>(payload.semesters.flatMap((semester) =>
        semester.subjects.map((subject) => [`${semester.semester}:${subject.code.toUpperCase()}`, subject] as const),
      ));
      const ids = [...new Set(payload.semesters.flatMap((semester) => semester.subjects.map((subject) => subject.facultyPersonId).filter((value): value is string => Boolean(value))))];
      const [slots, allSlots, faculty, currentSemesters] = await Promise.all([
        prisma.scheduleSlot.findMany({ where: { department: existing.name } }),
        prisma.scheduleSlot.findMany(),
        prisma.registeredPerson.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }),
        prisma.departmentSemester.findMany({ where: { departmentId: id }, include: { subjects: true } }),
      ]);
      const facultyNames = new Map(faculty.map((person) => [person.id, person.name]));
      const currentSubjects = new Map<string, { facultyPersonId?: string | null }>(currentSemesters.flatMap((semester) =>
        semester.subjects.map((subject) => [`${semester.semester}:${subject.code.toUpperCase()}`, subject] as const),
      ));
      for (const slot of slots) {
        const key = `${slot.semester}:${slot.courseCode.toUpperCase()}`;
        const subject = subjects.get(key);
        if (!subject) throw new HttpError(409, `Keep ${slot.courseCode} in the curriculum while timetable classes use it.`);
        if (!subject.facultyPersonId) {
          if (currentSubjects.get(key)?.facultyPersonId) throw new HttpError(409, `Remove timetable classes for ${slot.courseCode} before unassigning its faculty.`);
          continue;
        }
        if (slot.facultyId === subject.facultyPersonId) continue;
        scheduleUpdates.push({ id: slot.id, facultyId: subject.facultyPersonId, faculty: facultyNames.get(subject.facultyPersonId)! });
      }
      const replacements = new Map(scheduleUpdates.map((slot) => [slot.id, slot]));
      for (const slot of slots) {
        const replacement = replacements.get(slot.id);
        if (!replacement) continue;
        const overlapping = allSlots.find((other) =>
          other.id !== slot.id && other.day === slot.day &&
          (replacements.get(other.id)?.facultyId ?? other.facultyId) === replacement.facultyId &&
          slot.startTime < other.endTime && other.startTime < slot.endTime,
        );
        if (overlapping) throw new HttpError(409, `${replacement.faculty} already has a class on ${slot.day} at ${overlapping.startTime}-${overlapping.endTime}.`);
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const department = await tx.department.update({
        where: { id },
        data: {
          ...(payload.name ? { name: payload.name } : {}),
          ...(payload.code ? { code: payload.code } : {}),
          ...(payload.course ? { course: payload.course } : {}),
          ...(payload.overview !== undefined ? { overview: payload.overview } : {}),
          ...(payload.eligibility !== undefined ? { eligibility: payload.eligibility } : {}),
          ...(payload.totalSemesters ? { totalSemesters: payload.totalSemesters } : {}),
          ...(payload.hod ? { hod: payload.hod } : {}),
        },
      });

      if (payload.semesters !== undefined) {
        await tx.departmentSemester.deleteMany({ where: { departmentId: id } });
        for (const semester of semesterCreateData(payload.semesters)) {
          await tx.departmentSemester.create({
            data: {
              departmentId: id,
              semester: semester.semester,
              subjects: semester.subjects,
            },
          });
        }
      }

      for (const slot of scheduleUpdates) {
        await tx.scheduleSlot.update({ where: { id: slot.id }, data: { facultyId: slot.facultyId, faculty: slot.faculty } });
      }

      return department;
    });

    if (payload.name && payload.name !== existing.name) {
      await prisma.$transaction([
        prisma.registeredPerson.updateMany({
          where: { department: existing.name },
          data: { department: updated.name },
        }),
        prisma.user.updateMany({
          where: { department: existing.name },
          data: { department: updated.name },
        }),
        prisma.scheduleSlot.updateMany({
          where: { department: existing.name },
          data: { department: updated.name },
        }),
      ]);
    }

    if (payload.course && payload.course !== existing.course) {
      await prisma.$transaction([
        prisma.registeredPerson.updateMany({
          where: { department: updated.name, role: 'STUDENT' },
          data: { course: updated.course },
        }),
        prisma.user.updateMany({
          where: { department: updated.name, role: 'STUDENT' },
          data: { course: updated.course },
        }),
        prisma.scheduleSlot.updateMany({
          where: { department: updated.name },
          data: { course: updated.course },
        }),
      ]);
    }

    res.json(await getDepartmentList());
  }),
);

departmentRouter.delete(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const id = req.params.id;

    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, 'Department not found');
    }

    const [persons, users, scheduleSlots] = await Promise.all([
      prisma.registeredPerson.count({ where: { department: existing.name } }),
      prisma.user.count({ where: { department: existing.name } }),
      prisma.scheduleSlot.count({ where: { department: existing.name } }),
    ]);
    if (persons + users + scheduleSlots > 0) {
      throw new HttpError(409, 'Department is in use by users or schedule slots.');
    }

    await prisma.department.delete({ where: { id } });
    res.status(204).send();
  }),
);

const subjectSchema = z.object({
  semester: z.number().int().min(1),
  subject: z.object({
    name: z.string().min(1),
    code: z.string().min(1),
    credits: z.number().int().min(1).max(10),
    type: z.enum(['core', 'elective', 'lab', 'project']),
  }),
});

departmentRouter.post(
  '/:id/subjects',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const departmentId = req.params.id;
    const payload = subjectSchema.parse(req.body);

    const department = await prisma.department.findUnique({ where: { id: departmentId } });
    if (!department) {
      throw new HttpError(404, 'Department not found');
    }
    if (payload.semester > department.totalSemesters) {
      throw new HttpError(400, `Semester must be within ${department.totalSemesters} semesters for ${department.name}.`);
    }

    const semester = await prisma.departmentSemester.upsert({
      where: {
        departmentId_semester: {
          departmentId,
          semester: payload.semester,
        },
      },
      update: {},
      create: {
        departmentId,
        semester: payload.semester,
      },
    });

    await prisma.departmentSubject.create({
      data: {
        name: payload.subject.name,
        code: payload.subject.code,
        credits: payload.subject.credits,
        type: mapper.subjectTypeFromClient(payload.subject.type),
        semesterId: semester.id,
      },
    });

    res.status(201).json(await getDepartmentList());
  }),
);

departmentRouter.delete(
  '/:id/subjects/:subjectId',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const departmentId = req.params.id;
    const subjectId = req.params.subjectId;

    const subject = await prisma.departmentSubject.findUnique({
      where: { id: subjectId },
      include: {
        semester: true,
      },
    });

    if (!subject || subject.semester.departmentId !== departmentId) {
      throw new HttpError(404, 'Subject not found for this department');
    }

    await prisma.departmentSubject.delete({ where: { id: subjectId } });

    const semesterSubjects = await prisma.departmentSubject.count({
      where: { semesterId: subject.semesterId },
    });

    if (semesterSubjects === 0) {
      await prisma.departmentSemester.delete({ where: { id: subject.semesterId } });
    }

    res.status(204).send();
  }),
);
