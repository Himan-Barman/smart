import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/async-handler.js';
import { canReadAcademicGroup, assertAcademicManager, type AcademicPrincipal } from '../../lib/academic-access.js';
import { departmentsMatch } from '../../lib/department-matching.js';
import { HttpError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

export const academicRouter = Router();
academicRouter.use(requireAuth);

const dateText = (date: Date): string => date.toISOString().slice(0, 10);
const dateTimeText = (date: Date): string => date.toISOString().slice(0, 16).replace('T', ' ');
const utcDate = (value: string): Date => {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || dateText(date) !== value) throw new HttpError(400, 'Invalid date');
  return date;
};
const gradeFor = (total: number): { grade: string; gradePoints: number } => {
  if (total >= 90) return { grade: 'O', gradePoints: 10 };
  if (total >= 85) return { grade: 'A+', gradePoints: 9 };
  if (total >= 80) return { grade: 'A', gradePoints: 8.5 };
  if (total >= 75) return { grade: 'B+', gradePoints: 8 };
  if (total >= 70) return { grade: 'B', gradePoints: 7 };
  if (total >= 60) return { grade: 'C', gradePoints: 6 };
  if (total >= 50) return { grade: 'D', gradePoints: 5 };
  return { grade: 'F', gradePoints: 0 };
};

const scopeFor = async (userId: string, role: AcademicPrincipal['role']) => {
  const [user, departments] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, role: true, department: true, semester: true, course: true, enrollmentNo: true, employeeId: true, registeredPersonId: true } }),
    prisma.department.findMany({ select: { id: true, name: true, code: true, course: true, semesters: { select: { semester: true, subjects: { select: { code: true, name: true, credits: true, facultyPersonId: true, facultyPerson: { select: { name: true } } } } } } } }),
  ]);
  if (!user) throw new HttpError(401, 'Account not found');
  return { user: { ...user, role }, departments, principal: { id: user.id, role, department: user.department, semester: user.semester } };
};

const assignedSubject = (
  departments: Awaited<ReturnType<typeof scopeFor>>['departments'],
  department: string,
  semester: number,
  code: string,
) => {
  const matching = departments.find((item) => departmentsMatch(departments, item.name, department));
  if (!matching) throw new HttpError(400, 'Choose a managed department');
  const subject = matching.semesters.find((item) => item.semester === semester)?.subjects.find((item) => item.code.toUpperCase() === code.toUpperCase());
  if (!subject) throw new HttpError(400, 'Course code must be in the department curriculum for this semester');
  return { department: matching, subject };
};

const assertAssignedFaculty = async (
  scope: Awaited<ReturnType<typeof scopeFor>>,
  record: { department: string; semester: number; courseCode: string },
): Promise<void> => {
  if (scope.principal.role === 'admin') return;
  const { subject } = assignedSubject(scope.departments, record.department, record.semester, record.courseCode);
  if (subject.facultyPersonId) {
    if (subject.facultyPersonId === scope.user.id || subject.facultyPersonId === scope.user.registeredPersonId) return;
    throw new HttpError(403, 'This subject is assigned to another faculty member');
  }
  assertAcademicManager(scope.principal, record, scope.departments);
  const facultyIds = [scope.user.id, scope.user.employeeId].filter((id): id is string => Boolean(id));
  const slots = await prisma.scheduleSlot.findMany({
    where: { courseCode: record.courseCode, semester: record.semester, facultyId: { in: facultyIds } },
    select: { department: true },
  });
  if (!slots.some((slot) => departmentsMatch(scope.departments, slot.department, record.department))) {
    throw new HttpError(403, 'This course is not assigned to your timetable');
  }
};

const assignmentSchema = z.object({
  courseCode: z.string().trim().min(1).max(30),
  courseName: z.string().trim().min(1).max(160),
  department: z.string().trim().min(1).max(160),
  semester: z.number().int().min(1).max(12),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(10000),
  dueDate: z.iso.date(),
  maxMarks: z.number().int().min(1).max(1000),
});

const examSchema = z.object({
  courseCode: z.string().trim().min(1).max(30),
  courseName: z.string().trim().min(1).max(160),
  department: z.string().trim().min(1).max(160),
  semester: z.number().int().min(1).max(12),
  examType: z.enum(['Mid-Semester', 'End-Semester', 'Practical']),
  date: z.iso.date(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  room: z.string().trim().min(1).max(160),
  invigilator: z.string().trim().min(1).max(160),
});

const mapSubmission = (item: { studentId: string; studentName: string; enrollmentNo: string; submittedAt: Date; submissionNote: string; marksObtained: number | null; feedback: string | null }) => ({
  studentId: item.studentId,
  studentName: item.studentName,
  enrollmentNo: item.enrollmentNo,
  status: item.marksObtained === null ? 'submitted' : 'graded',
  submittedAt: dateTimeText(item.submittedAt),
  submissionNote: item.submissionNote,
  marksObtained: item.marksObtained ?? undefined,
  feedback: item.feedback ?? undefined,
});

academicRouter.get('/bootstrap', asyncHandler(async (req, res) => {
  const { user, departments, principal } = await scopeFor(req.auth!.userId, req.auth!.role);
  const [assignments, exams, marks, roster, facultySlots] = await Promise.all([
    prisma.academicAssignment.findMany({ include: { submissions: true }, orderBy: { dueDate: 'desc' } }),
    prisma.academicExam.findMany({ orderBy: { date: 'desc' } }),
    prisma.academicMark.findMany({ orderBy: [{ academicYear: 'desc' }, { courseCode: 'asc' }] }),
    principal.role === 'student' ? Promise.resolve([]) : prisma.registeredPerson.findMany({ where: { role: { in: ['STUDENT', 'student'] } }, select: { id: true, name: true, email: true, enrollmentNo: true, department: true, semester: true, course: true, user: { select: { id: true } } } }),
    principal.role === 'teacher' ? prisma.scheduleSlot.findMany({ where: { facultyId: { in: [user.id, user.employeeId].filter((id): id is string => Boolean(id)) } }, select: { courseCode: true, semester: true, department: true } }) : Promise.resolve([]),
  ]);

  const teachingSubjectFor = (record: { department: string; semester: number; courseCode: string }) =>
    departments.find((department) => departmentsMatch(departments, department.name, record.department))
      ?.semesters.find((semester) => semester.semester === record.semester)
      ?.subjects.find((subject) => subject.code.toUpperCase() === record.courseCode.toUpperCase());
  const canTeachRecord = (record: { department: string; semester: number; courseCode: string }) => {
    const assignedId = teachingSubjectFor(record)?.facultyPersonId;
    if (assignedId) return assignedId === (user.registeredPersonId ?? user.id);
    return facultySlots.some((slot) => slot.courseCode === record.courseCode && slot.semester === record.semester && departmentsMatch(departments, slot.department, record.department));
  };

  const visibleAssignments = assignments
    .filter((item) => principal.role === 'teacher' ? canTeachRecord(item) : canReadAcademicGroup(principal, item, departments))
    .map((item) => {
      const eligible = principal.role === 'student'
        ? [{ id: user.id, name: user.name, enrollmentNo: user.enrollmentNo ?? '', department: user.department, semester: user.semester }]
        : roster.filter((person) => person.semester === item.semester && departmentsMatch(departments, person.department, item.department));
      const submissions = eligible.map((person) => {
        const accountId = 'user' in person ? person.user?.id : person.id;
        const submitted = item.submissions.find((entry) => entry.studentId === accountId);
        return submitted ? mapSubmission(submitted) : { studentId: accountId ?? person.id, studentName: person.name, enrollmentNo: person.enrollmentNo ?? '', status: 'pending' };
      });
      const currentFaculty = teachingSubjectFor(item);
      return { id: item.id, courseCode: item.courseCode, courseName: item.courseName, department: item.department, semester: item.semester, title: item.title, description: item.description, dueDate: dateText(item.dueDate), maxMarks: item.maxMarks, facultyName: currentFaculty?.facultyPerson?.name ?? item.facultyName, facultyId: currentFaculty?.facultyPersonId ?? item.facultyId, status: item.status.toLowerCase(), submissions };
    });

  res.json({
    assignments: visibleAssignments,
    exams: exams.filter((item) => principal.role === 'teacher' ? canTeachRecord(item) : canReadAcademicGroup(principal, item, departments)).map((item) => ({ id: item.id, courseCode: item.courseCode, courseName: item.courseName, department: item.department, semester: item.semester, examType: item.examType, date: dateText(item.date), startTime: item.startTime, endTime: item.endTime, room: item.room, invigilator: item.invigilator, status: item.status.toLowerCase() })),
    marks: marks.filter((item) => principal.role === 'student'
      ? item.studentId === (user.registeredPersonId ?? user.id) && item.status === 'PUBLISHED'
      : principal.role === 'teacher'
        ? canTeachRecord(item)
        : canReadAcademicGroup(principal, item, departments))
      .map((item) => ({ id: item.id, studentId: item.studentId, studentName: item.studentName, enrollmentNo: item.enrollmentNo, department: item.department, semester: item.semester, courseCode: item.courseCode, courseName: item.courseName, credits: item.credits, internalMarks: item.internalMarks, externalMarks: item.externalMarks, totalMarks: item.totalMarks, grade: item.grade, gradePoints: item.gradePoints, status: item.status.toLowerCase() })),
    roster: roster.filter((person) => principal.role === 'admin' || (principal.role === 'teacher' && departments.some((department) =>
      departmentsMatch(departments, department.name, person.department) && department.semesters.some((semester) =>
        semester.semester === person.semester && semester.subjects.some((subject) => canTeachRecord({ department: department.name, semester: semester.semester, courseCode: subject.code })),
      ),
    ))).map((person) => ({ id: person.id, name: person.name, email: person.email, department: person.department, enrollmentNo: person.enrollmentNo, semester: person.semester, course: person.course, hasAccount: Boolean(person.user) })),
  });
}));

academicRouter.post('/assignments', requireRole('admin', 'teacher'), asyncHandler(async (req, res) => {
  const input = assignmentSchema.parse(req.body);
  const scope = await scopeFor(req.auth!.userId, req.auth!.role);
  const { user, departments } = scope;
  await assertAssignedFaculty(scope, input);
  const { department, subject } = assignedSubject(departments, input.department, input.semester, input.courseCode);
  const assignment = await prisma.academicAssignment.create({ data: { ...input, department: department.name, courseCode: subject.code, courseName: subject.name, dueDate: utcDate(input.dueDate), facultyId: user.id, facultyName: user.name } });
  res.status(201).json({ id: assignment.id });
}));

academicRouter.post('/assignments/:id/submissions', requireRole('student'), asyncHandler(async (req, res) => {
  const input = z.object({ note: z.string().trim().min(1).max(10000) }).parse(req.body);
  const assignment = await prisma.academicAssignment.findUnique({ where: { id: req.params.id } });
  if (!assignment) throw new HttpError(404, 'Assignment not found');
  const { user, departments, principal } = await scopeFor(req.auth!.userId, 'student');
  if (!canReadAcademicGroup(principal, assignment, departments)) throw new HttpError(403, 'Assignment is not for your class');
  if (assignment.status !== 'ACTIVE') throw new HttpError(409, 'Assignment is closed');
  if (assignment.dueDate.getTime() + 24 * 60 * 60 * 1000 <= Date.now()) throw new HttpError(409, 'Submission deadline has passed');
  const existing = await prisma.academicSubmission.findUnique({ where: { assignmentId_studentId: { assignmentId: assignment.id, studentId: user.id } } });
  if (existing?.marksObtained !== null && existing?.marksObtained !== undefined) throw new HttpError(409, 'Graded submissions cannot be changed');
  await prisma.academicSubmission.upsert({ where: { assignmentId_studentId: { assignmentId: assignment.id, studentId: user.id } }, create: { assignmentId: assignment.id, studentId: user.id, studentName: user.name, enrollmentNo: user.enrollmentNo ?? user.id, submissionNote: input.note }, update: { submissionNote: input.note, submittedAt: new Date() } });
  res.json({ success: true });
}));

academicRouter.patch('/assignments/:id/submissions/:studentId/grade', requireRole('admin', 'teacher'), asyncHandler(async (req, res) => {
  const input = z.object({ marks: z.number().int().min(0), feedback: z.string().trim().max(5000) }).parse(req.body);
  const assignment = await prisma.academicAssignment.findUnique({ where: { id: req.params.id } });
  if (!assignment) throw new HttpError(404, 'Assignment not found');
  const scope = await scopeFor(req.auth!.userId, req.auth!.role);
  await assertAssignedFaculty(scope, assignment);
  if (input.marks > assignment.maxMarks) throw new HttpError(400, 'Marks exceed the assignment maximum');
  const submission = await prisma.academicSubmission.findUnique({ where: { assignmentId_studentId: { assignmentId: assignment.id, studentId: req.params.studentId } } });
  if (!submission) throw new HttpError(404, 'Submission not found');
  await prisma.academicSubmission.update({ where: { id: submission.id }, data: { marksObtained: input.marks, feedback: input.feedback, gradedAt: new Date() } });
  res.json({ success: true });
}));

academicRouter.post('/exams', requireRole('admin', 'teacher'), asyncHandler(async (req, res) => {
  const input = examSchema.parse(req.body);
  if (input.endTime <= input.startTime) throw new HttpError(400, 'Exam end time must be after start time');
  const scope = await scopeFor(req.auth!.userId, req.auth!.role);
  const { departments, principal } = scope;
  await assertAssignedFaculty(scope, input);
  const { department, subject } = assignedSubject(departments, input.department, input.semester, input.courseCode);
  const [students, currentYear] = await Promise.all([
    prisma.registeredPerson.findMany({ where: { role: { in: ['STUDENT', 'student'] }, semester: input.semester }, select: { id: true, name: true, enrollmentNo: true, department: true } }),
    prisma.academicYear.findFirst({ where: { isCurrent: true }, select: { label: true } }),
  ]);
  const eligible = students.filter((person) => departmentsMatch(departments, person.department, department.name));
  const academicYear = currentYear?.label ?? String(new Date(input.date).getUTCFullYear());
  const exam = await prisma.$transaction(async (tx) => {
    const created = await tx.academicExam.create({ data: { ...input, department: department.name, courseCode: subject.code, courseName: subject.name, date: utcDate(input.date), createdById: principal.id } });
    await tx.academicMark.createMany({ skipDuplicates: true, data: eligible.map((person) => ({ studentId: person.id, studentName: person.name, enrollmentNo: person.enrollmentNo ?? person.id, department: department.name, semester: input.semester, courseCode: subject.code, courseName: subject.name, credits: subject.credits, academicYear })) });
    return created;
  });
  res.status(201).json({ id: exam.id });
}));

academicRouter.patch('/exams/:id/status', requireRole('admin', 'teacher'), asyncHandler(async (req, res) => {
  const input = z.object({ status: z.enum(['scheduled', 'completed', 'evaluation_pending']) }).parse(req.body);
  const exam = await prisma.academicExam.findUnique({ where: { id: req.params.id } });
  if (!exam) throw new HttpError(404, 'Exam not found');
  const scope = await scopeFor(req.auth!.userId, req.auth!.role);
  await assertAssignedFaculty(scope, exam);
  await prisma.academicExam.update({ where: { id: exam.id }, data: { status: input.status.toUpperCase() } });
  res.json({ success: true });
}));

academicRouter.patch('/marks/:id', requireRole('admin', 'teacher'), asyncHandler(async (req, res) => {
  const input = z.object({ internalMarks: z.number().int().min(0).max(30), externalMarks: z.number().int().min(0).max(70), status: z.enum(['draft', 'published']).optional() }).parse(req.body);
  const mark = await prisma.academicMark.findUnique({ where: { id: req.params.id } });
  if (!mark) throw new HttpError(404, 'Marks record not found');
  const scope = await scopeFor(req.auth!.userId, req.auth!.role);
  await assertAssignedFaculty(scope, mark);
  const totalMarks = input.internalMarks + input.externalMarks;
  await prisma.academicMark.update({ where: { id: mark.id }, data: { ...input, totalMarks, ...gradeFor(totalMarks), status: (input.status ?? mark.status).toUpperCase() } });
  res.json({ success: true });
}));

academicRouter.post('/marks/publish', requireRole('admin', 'teacher'), asyncHandler(async (req, res) => {
  const input = z.object({ courseCode: z.string().trim().min(1).max(30), department: z.string().trim().min(1), semester: z.number().int().min(1).max(12) }).parse(req.body);
  const scope = await scopeFor(req.auth!.userId, req.auth!.role);
  const marks = await prisma.academicMark.findMany({ where: { courseCode: input.courseCode, department: input.department, semester: input.semester, status: 'DRAFT' } });
  if (marks.length === 0) throw new HttpError(404, 'No draft marks found for this course');
  await Promise.all(marks.map((mark) => assertAssignedFaculty(scope, mark)));
  const latestYear = marks.map((mark) => mark.academicYear).sort().at(-1)!;
  const result = await prisma.academicMark.updateMany({ where: { courseCode: input.courseCode, department: input.department, semester: input.semester, academicYear: latestYear, status: 'DRAFT' }, data: { status: 'PUBLISHED' } });
  res.json({ success: true, count: result.count });
}));
