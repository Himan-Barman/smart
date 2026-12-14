import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { signAccessToken } from './dist/lib/jwt.js';
import { createAttendanceQr } from './dist/lib/attendance-qr.js';

const prisma = new PrismaClient();
const base = 'http://127.0.0.1:4000/api/v1';
const unique = randomUUID().slice(0, 8);

const createUser = async (id, role, department, semester = null) => {
  const email = `${id}@smoke.example`;
  const directoryId = role === 'STUDENT' ? `${id}-directory` : role === 'TEACHER' ? id : null;
  if (role === 'STUDENT') {
    await prisma.registeredPerson.create({ data: { id: directoryId, name: id, email, role, department, semester, enrollmentNo: id, course: 'B.Tech CSE' } });
  } else if (role === 'TEACHER') {
    await prisma.registeredPerson.create({ data: { id: directoryId, name: id, email, role, department, employeeId: id } });
  }
  await prisma.user.create({ data: { id, name: id, email, role, department, semester, enrollmentNo: role === 'STUDENT' ? id : null, employeeId: role === 'TEACHER' ? id : null, passwordHash: 'smoke-only', registeredPersonId: directoryId } });
  const sessionId = randomUUID();
  await prisma.authSession.create({ data: { id: sessionId, userId: id, refreshTokenHash: 'smoke-only', expiresAt: new Date(Date.now() + 3600_000) } });
  return { id, directoryId, sessionId, token: signAccessToken({ sub: id, email, role: role.toLowerCase(), sessionId }) };
};

const call = async (path, { actor, method = 'GET', body, expected } = {}) => {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(actor ? { authorization: `Bearer ${actor.token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();
  if (expected !== undefined) assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(result)}`);
  return { status: response.status, data: result };
};

try {
  const cse = await prisma.department.create({ data: { id: `smoke-cse-${unique}`, name: `Computer Science ${unique}`, code: `CS${unique}`, course: 'B.Tech CSE', totalSemesters: 8, hod: 'Smoke Faculty', semesters: { create: [{ semester: 4, subjects: { create: [{ code: 'CS301', name: 'Data Structures', credits: 4, type: 'CORE' }] } }] } } });
  const ece = await prisma.department.create({ data: { id: `smoke-ece-${unique}`, name: `Electronics ${unique}`, code: `EC${unique}`, course: 'B.Tech ECE', totalSemesters: 8, hod: 'Smoke Faculty' } });
  const admin = await createUser(`smoke-admin-${unique}`, 'ADMIN', 'Administration');
  const teacher = await createUser(`smoke-teacher-${unique}`, 'TEACHER', cse.name);
  const student = await createUser(`smoke-student-${unique}`, 'STUDENT', cse.name, 4);
  const outsider = await createUser(`smoke-outsider-${unique}`, 'STUDENT', ece.name, 4);
  await prisma.scheduleSlot.create({ data: { id: `smoke-slot-${unique}`, day: 'MONDAY', startTime: '09:00', endTime: '10:00', subject: 'Data Structures', courseCode: 'CS301', faculty: teacher.id, facultyId: teacher.id, room: 'A101', type: 'LECTURE', department: cse.name, semester: 4, course: cse.course } });

  const assignmentInput = { courseCode: 'CS301', courseName: 'Data Structures', department: cse.name, semester: 4, title: 'Smoke assignment', description: 'Describe the solution.', dueDate: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10), maxMarks: 25 };
  await call('/academic/assignments', { actor: student, method: 'POST', body: assignmentInput, expected: 403 });
  const assignment = (await call('/academic/assignments', { actor: teacher, method: 'POST', body: assignmentInput, expected: 201 })).data;
  const studentAcademic = (await call('/academic/bootstrap', { actor: student, expected: 200 })).data;
  assert(studentAcademic.assignments.some((item) => item.id === assignment.id));
  const outsiderAcademic = (await call('/academic/bootstrap', { actor: outsider, expected: 200 })).data;
  assert(!outsiderAcademic.assignments.some((item) => item.id === assignment.id));
  await call(`/academic/assignments/${assignment.id}/submissions`, { actor: student, method: 'POST', body: { note: 'Repository link' }, expected: 200 });
  await call(`/academic/assignments/${assignment.id}/submissions/${student.id}/grade`, { actor: teacher, method: 'PATCH', body: { marks: 21, feedback: 'Good work' }, expected: 200 });

  const examInput = { courseCode: 'CS301', courseName: 'Data Structures', department: cse.name, semester: 4, examType: 'End-Semester', date: new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10), startTime: '10:00', endTime: '12:00', room: 'A101', invigilator: teacher.id };
  const exam = (await call('/academic/exams', { actor: teacher, method: 'POST', body: examInput, expected: 201 })).data;
  const draft = (await call('/academic/bootstrap', { actor: teacher, expected: 200 })).data.marks.find((mark) => mark.studentId === student.directoryId && mark.courseCode === 'CS301');
  assert(draft && draft.status === 'draft');
  assert.equal((await call('/academic/bootstrap', { actor: student, expected: 200 })).data.marks.length, 0);
  await call(`/academic/marks/${draft.id}`, { actor: teacher, method: 'PATCH', body: { internalMarks: 25, externalMarks: 60, status: 'draft' }, expected: 200 });
  await call('/academic/marks/publish', { actor: teacher, method: 'POST', body: { courseCode: 'CS301', department: cse.name, semester: 4 }, expected: 200 });
  assert.equal((await call('/academic/bootstrap', { actor: student, expected: 200 })).data.marks[0].grade, 'A+');
  assert.equal((await call('/academic/bootstrap', { actor: outsider, expected: 200 })).data.marks.length, 0);

  const manualDepartmentInput = { name: `Humanities ${unique}`, code: `HU${unique}`, course: `B.A. Humanities ${unique}`, overview: 'A broad study of the humanities.', eligibility: 'Check the current university admission criteria.', totalSemesters: 8, hod: 'Smoke Faculty' };
  await call('/departments', { actor: student, method: 'POST', body: manualDepartmentInput, expected: 403 });
  const createdDepartments = (await call('/departments', { actor: admin, method: 'POST', body: manualDepartmentInput, expected: 201 })).data;
  const manuallyAdded = createdDepartments.find((department) => department.code === manualDepartmentInput.code.toUpperCase());
  assert(manuallyAdded);
  const programs = (await call('/admissions/programs', { expected: 200 })).data;
  const publicProgram = programs.find((program) => program.id === cse.id);
  assert(publicProgram);
  assert.equal(publicProgram.curriculum[0].subjects[0].name, 'Data Structures');
  assert(programs.some((program) => program.id === ece.id));
  assert(programs.some((program) => program.id === manuallyAdded.id && program.program === manualDepartmentInput.course && program.overview === manualDepartmentInput.overview && program.eligibility === manualDepartmentInput.eligibility));
  await call(`/departments/${manuallyAdded.id}`, { actor: admin, method: 'PATCH', body: { overview: 'Updated public overview.', eligibility: '' }, expected: 200 });
  const revisedProgram = (await call('/admissions/programs', { expected: 200 })).data.find((program) => program.id === manuallyAdded.id);
  assert.equal(revisedProgram.overview, 'Updated public overview.');
  assert.equal(revisedProgram.eligibility, '');
  const visitingTeacher = await createUser(`smoke-visitor-${unique}`, 'TEACHER', ece.name);
  await call(`/departments/${cse.id}`, { actor: student, method: 'PATCH', body: { semesters: [{ semester: 4, subjects: [{ code: 'CS301', name: 'Data Structures', credits: 4, type: 'core', facultyPersonId: visitingTeacher.id }] }] }, expected: 403 });
  const assignedDepartments = (await call(`/departments/${cse.id}`, { actor: admin, method: 'PATCH', body: { semesters: [{ semester: 4, subjects: [{ code: 'CS301', name: 'Data Structures', credits: 4, type: 'core', facultyPersonId: visitingTeacher.id }] }] }, expected: 200 })).data;
  const assignedSubject = assignedDepartments.find((department) => department.id === cse.id).semesters[0].subjects[0];
  assert.equal(assignedSubject.facultyPersonId, visitingTeacher.id);
  assert.equal(assignedSubject.facultyName, visitingTeacher.id);
  const bootstrappedDepartment = (await call('/app/bootstrap', { actor: admin, expected: 200 })).data.departments.find((department) => department.id === cse.id);
  assert.equal(bootstrappedDepartment.semesters[0].subjects[0].facultyName, visitingTeacher.id);
  assert.equal((await prisma.scheduleSlot.findFirst({ where: { department: cse.name, courseCode: 'CS301' } })).facultyId, visitingTeacher.id);
  await call('/academic/assignments', { actor: teacher, method: 'POST', body: assignmentInput, expected: 403 });
  await call('/academic/assignments', { actor: visitingTeacher, method: 'POST', body: { ...assignmentInput, title: 'Visiting faculty assignment' }, expected: 201 });
  assert(!(await call('/academic/bootstrap', { actor: teacher, expected: 200 })).data.assignments.some((item) => item.id === assignment.id));
  const visitingAcademic = (await call('/academic/bootstrap', { actor: visitingTeacher, expected: 200 })).data;
  assert(visitingAcademic.assignments.some((item) => item.id === assignment.id));
  assert(visitingAcademic.roster.some((person) => person.id === student.directoryId));
  await call(`/academic/assignments/${assignment.id}/submissions/${student.id}/grade`, { actor: teacher, method: 'PATCH', body: { marks: 22, feedback: 'Old faculty' }, expected: 403 });
  await call(`/academic/assignments/${assignment.id}/submissions/${student.id}/grade`, { actor: visitingTeacher, method: 'PATCH', body: { marks: 22, feedback: 'New faculty' }, expected: 200 });
  await call(`/academic/exams/${exam.id}/status`, { actor: teacher, method: 'PATCH', body: { status: 'completed' }, expected: 403 });
  await call(`/academic/exams/${exam.id}/status`, { actor: visitingTeacher, method: 'PATCH', body: { status: 'completed' }, expected: 200 });
  assert((await call('/schedule', { actor: visitingTeacher, expected: 200 })).data.some((slot) => slot.courseCode === 'CS301'));
  assert(!(await call('/schedule', { actor: teacher, expected: 200 })).data.some((slot) => slot.courseCode === 'CS301'));
  await call('/schedule', { actor: admin, method: 'POST', body: { day: 'Tuesday', startTime: '11:00', endTime: '12:00', subject: 'Data Structures', courseCode: 'CS301', faculty: teacher.id, facultyId: teacher.id, room: 'A101', type: 'lecture', department: cse.name, semester: 4, course: cse.course }, expected: 400 });
  const application = (await call('/admissions/apply', { method: 'POST', body: { applicantName: 'Smoke Applicant', email: `applicant-${unique}@example.com`, phone: '9876543210', departmentId: cse.id, entranceScore: 81, boardPercent: 79, category: 'Unspecified' }, expected: 201 })).data;
  assert(application.applicationNo);
  await call('/admissions', { actor: student, expected: 403 });
  assert((await call('/admissions', { actor: admin, expected: 200 })).data.some((item) => item.applicationNo === application.applicationNo));
  const counselling = (await call('/admissions/counselling', { method: 'POST', body: { name: 'Smoke Enquirer', email: `enquirer-${unique}@example.com`, phone: '9876543210', departmentId: cse.id, question: 'Could you explain the application process?', preferredContact: 'email' }, expected: 201 })).data;
  assert(counselling.reference);
  await call('/admissions/counselling', { method: 'POST', body: { name: 'Smoke Enquirer', email: `over-limit-${unique}@example.com`, phone: '9876543210', question: 'word '.repeat(501), preferredContact: 'email' }, expected: 400 });
  await call('/admissions/counselling', { actor: student, expected: 403 });
  const counsellingQueue = (await call('/admissions/counselling', { actor: admin, expected: 200 })).data;
  const counsellingItem = counsellingQueue.find((item) => item.reference === counselling.reference);
  assert.equal(counsellingItem.program, cse.course);
  assert.equal(counsellingItem.preferredContact, 'email');
  const contacted = (await call(`/admissions/counselling/${counsellingItem.id}`, { actor: admin, method: 'PATCH', body: { status: 'contacted', notes: 'Sent program information' }, expected: 200 })).data;
  assert.equal(contacted.status, 'contacted');

  const invoice = (await call('/fees', { actor: admin, method: 'POST', body: { studentId: student.directoryId, term: `Smoke term ${unique}`, tuitionFee: 100, labFee: 10, examFee: 10, libraryFee: 0, dueDate: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10) }, expected: 201 })).data;
  assert.equal(invoice.totalAmount, 120);
  assert((await call('/fees', { actor: student, expected: 200 })).data.some((item) => item.id === invoice.id));
  assert(!(await call('/fees', { actor: outsider, expected: 200 })).data.some((item) => item.id === invoice.id));
  await call(`/fees/${invoice.id}/settle`, { actor: student, method: 'POST', body: { paymentReference: `smoke-${unique}` }, expected: 403 });
  assert((await call(`/fees/${invoice.id}/settle`, { actor: admin, method: 'POST', body: { paymentReference: `smoke-${unique}` }, expected: 200 })).data.receiptNo);

  const classDay = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'long' }).format(new Date());
  const otherDay = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].find((day) => day !== classDay);
  const wrongDaySlot = await prisma.scheduleSlot.create({ data: { id: `smoke-att-wrong-${unique}`, day: otherDay.toUpperCase(), startTime: '09:00', endTime: '10:00', subject: 'Data Structures', courseCode: 'CS301', faculty: visitingTeacher.id, facultyId: visitingTeacher.id, room: 'A101', type: 'LECTURE', department: cse.name, semester: 4, course: cse.course } });
  await call('/attendance/session/start', { actor: visitingTeacher, method: 'POST', body: { scheduleId: wrongDaySlot.id, mode: 'qr' }, expected: 400 });

  const campusClock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
  const [campusHour, campusMinute] = campusClock.split(':').map(Number);
  const minuteOfDay = campusHour * 60 + campusMinute;
  if (minuteOfDay < 23 * 60 + 56) {
    const hhmm = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    const currentSlot = await prisma.scheduleSlot.create({ data: { id: `smoke-att-now-${unique}`, day: classDay.toUpperCase(), startTime: hhmm(minuteOfDay), endTime: hhmm(minuteOfDay + 3), subject: 'Algorithms', courseCode: 'CS302', faculty: visitingTeacher.id, facultyId: visitingTeacher.id, room: 'A102', type: 'LECTURE', department: cse.name, semester: 4, course: cse.course } });
    const firstStart = (await call('/attendance/session/start', { actor: visitingTeacher, method: 'POST', body: { scheduleId: currentSlot.id, mode: 'qr' }, expected: 201 })).data;
    assert(firstStart.currentQR.length <= 40);
    assert.equal((await call(`/attendance/session/${firstStart.id}/mark`, { actor: student, method: 'POST', body: { qrCode: firstStart.currentQR }, expected: 200 })).data.attendee.status, 'present');
    const retryStart = (await call('/attendance/session/start', { actor: visitingTeacher, method: 'POST', body: { scheduleId: currentSlot.id, mode: 'qr' }, expected: 200 })).data;
    assert.equal(retryStart.id, firstStart.id);
    await call('/attendance/session/start', { actor: visitingTeacher, method: 'POST', body: { scheduleId: currentSlot.id, mode: 'manual' }, expected: 409 });
    await call(`/attendance/session/${firstStart.id}/stop`, { actor: visitingTeacher, method: 'POST', expected: 200 });
  }

  const studentTwo = await createUser(`smoke-peer-${unique}`, 'STUDENT', cse.name, 4);
  const attendanceId = randomUUID();
  const liveQr = createAttendanceQr();
  await prisma.attendanceSession.create({ data: { id: attendanceId, courseName: 'Data Structures', courseCode: 'CS301', faculty: visitingTeacher.id, facultyId: visitingTeacher.id, department: cse.name, semester: 4, course: cse.course, mode: 'QR', date: new Date(), startTime: '09:00', currentQR: liveQr, qrHistory: liveQr, qrExpiresAt: new Date(Date.now() + 20_000), qrIntervalSeconds: 20, isActive: true, room: 'A101', startedById: visitingTeacher.id } });
  const lateStudent = await createUser(`smoke-late-${unique}`, 'STUDENT', cse.name, 4);
  await call(`/attendance/session/${attendanceId}/mark`, { actor: lateStudent, method: 'POST', body: { qrCode: liveQr }, expected: 403 });
  const studentBootstrap = (await call('/app/bootstrap', { actor: student, expected: 200 })).data;
  assert.equal(studentBootstrap.attendanceSession.id, attendanceId);
  assert.equal(studentBootstrap.attendanceSession.currentQR, undefined);
  assert.equal(studentBootstrap.attendanceSession.qrHistory, undefined);
  const studentActive = (await call('/attendance/session/active', { actor: student, expected: 200 })).data;
  assert.equal(studentActive.currentQR, undefined);
  assert.equal(studentActive.qrHistory, undefined);
  assert.deepEqual(studentActive.attendees, []);
  const studentSessions = (await call('/attendance/sessions', { actor: student, expected: 200 })).data;
  assert.equal(studentSessions.find((entry) => entry.id === attendanceId).currentQR, undefined);
  assert.equal(studentSessions.find((entry) => entry.id === attendanceId).qrHistory, undefined);
  await call(`/attendance/session/${attendanceId}/refresh`, { actor: teacher, method: 'POST', expected: 403 });
  await call(`/attendance/session/${attendanceId}/stop`, { actor: teacher, method: 'POST', expected: 403 });
  await call(`/attendance/session/${attendanceId}/mark`, { actor: outsider, method: 'POST', body: { qrCode: liveQr }, expected: 403 });
  await call(`/attendance/session/${attendanceId}/mark`, { actor: student, method: 'POST', body: { qrCode: 'forged' }, expected: 400 });
  const checkedIn = (await call(`/attendance/session/${attendanceId}/mark`, { actor: student, method: 'POST', body: { qrCode: liveQr }, expected: 200 })).data;
  assert.equal(checkedIn.attendee.status, 'present');
  assert.equal(checkedIn.attendee.qrCode, undefined);
  assert.equal(checkedIn.session.currentQR, undefined);
  assert.equal((await call(`/attendance/session/${attendanceId}/mark`, { actor: student, method: 'POST', body: { qrCode: liveQr }, expected: 200 })).data.message, 'Attendance already marked');
  assert.equal((await prisma.attendanceRecord.findUnique({ where: { sessionId_studentId: { sessionId: attendanceId, studentId: student.id } } })).qrCode, null);
  const peerActive = (await call('/attendance/session/active', { actor: studentTwo, expected: 200 })).data;
  assert.deepEqual(peerActive.attendees, []);
  await prisma.attendanceRecord.create({ data: { sessionId: attendanceId, studentId: studentTwo.id, studentName: studentTwo.id, timestamp: '09:00', status: 'ABSENT', mode: 'MANUAL', userId: studentTwo.id } });
  await call(`/attendance/session/${attendanceId}/mark`, { actor: studentTwo, method: 'POST', body: { qrCode: liveQr }, expected: 409 });
  assert.equal((await prisma.attendanceRecord.findUnique({ where: { sessionId_studentId: { sessionId: attendanceId, studentId: studentTwo.id } } })).status, 'ABSENT');
  const studentAfter = (await call('/attendance/session/active', { actor: student, expected: 200 })).data;
  assert.equal(studentAfter.attendees.length, 1);
  assert.equal(studentAfter.attendees[0].studentId, student.id);
  await call(`/attendance/session/${attendanceId}/stop`, { actor: visitingTeacher, method: 'POST', expected: 200 });

  await call(`/users/registered-persons/${visitingTeacher.directoryId}/role`, { actor: admin, method: 'PATCH', body: { role: 'student', semester: 4 }, expected: 409 });
  await call(`/users/registered-persons/${studentTwo.directoryId}/role`, { actor: studentTwo, method: 'PATCH', body: { role: 'teacher' }, expected: 403 });
  const promoted = (await call(`/users/registered-persons/${studentTwo.directoryId}/role`, { actor: admin, method: 'PATCH', body: { role: 'teacher' }, expected: 200 })).data;
  assert.equal(promoted.role, 'teacher');
  assert.equal(promoted.employeeId, studentTwo.id);
  assert.equal(promoted.enrollmentNo, undefined);
  assert.equal((await prisma.user.findUnique({ where: { id: studentTwo.id } })).role, 'TEACHER');
  await call('/profile/me', { actor: studentTwo, expected: 401 });
  const restored = (await call(`/users/registered-persons/${studentTwo.directoryId}/role`, { actor: admin, method: 'PATCH', body: { role: 'student', semester: 4 }, expected: 200 })).data;
  assert.equal(restored.role, 'student');
  assert.equal(restored.semester, 4);
  assert.equal(restored.course, cse.course);
  assert.equal((await prisma.user.findUnique({ where: { id: studentTwo.id } })).role, 'STUDENT');

  await call('/profile/me', { actor: student, method: 'PATCH', body: { email: 'unverified@example.com' }, expected: 403 });
  await call('/profile/me', { actor: student, method: 'PATCH', body: { officeLocation: 'Faculty office' }, expected: 403 });
  const facultyProfile = (await call('/profile/me', { actor: visitingTeacher, method: 'PATCH', body: { bio: 'Teaching applied computer science.', officeLocation: 'Academic Block 2' }, expected: 200 })).data;
  assert.equal(facultyProfile.bio, 'Teaching applied computer science.');
  assert.equal(facultyProfile.officeLocation, 'Academic Block 2');
  assert.equal((await call('/profile/me', { actor: visitingTeacher, expected: 200 })).data.officeLocation, 'Academic Block 2');
  await prisma.authSession.update({ where: { id: student.sessionId }, data: { revokedAt: new Date() } });
  await call('/academic/bootstrap', { actor: student, expected: 401 });
  console.log('Academic, admission, fee, and role smoke checks passed');
} finally {
  await prisma.$disconnect();
}
