import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AttendanceRecord, AttendanceSession } from '@prisma/client';
import { sessionCanBeManagedBy, type AttendanceUser } from '../src/lib/attendance-access.js';
import { serializer } from '../src/lib/serializers.js';

const session = {
  id: 'session-1',
  courseName: 'Algorithms',
  courseCode: 'CS302',
  faculty: 'Assigned Faculty',
  facultyId: 'faculty-1',
  startedById: 'faculty-1',
  department: 'Computer Science',
  semester: 4,
  mode: 'QR',
  date: new Date('2026-12-13T04:00:00Z'),
  startTime: '09:30',
  duration: 0,
  currentQR: 'live-secret',
  qrIntervalSeconds: 20,
  qrHistory: '["old-secret","live-secret"]',
  isActive: true,
} as AttendanceSession;

const record = (studentId: string): AttendanceRecord => ({
  id: `record-${studentId}`,
  sessionId: session.id,
  studentId,
  studentName: studentId,
  timestamp: '09:35',
  qrCode: 'old-secret',
  verified: true,
  status: 'PRESENT',
  mode: 'QR',
  markedAt: new Date('2026-12-13T04:05:00Z'),
  userId: studentId,
} as AttendanceRecord);

test('students receive neither QR secrets nor classmates records', () => {
  const result = serializer.attendanceSession(session, [record('student-1'), record('student-2')], {
    role: 'student', userId: 'student-1', studentId: 'student-1',
  });
  assert.equal('currentQR' in result, false);
  assert.equal('qrHistory' in result, false);
  assert.equal(result.attendees.length, 1);
  assert.equal(result.attendees[0].studentId, 'student-1');
  assert.equal('qrCode' in result.attendees[0], false);
  assert.equal(result.qrIntervalSeconds, 20);
});

test('assigned faculty sees the live QR without scan history', () => {
  const result = serializer.attendanceSession(session, [record('student-1')], { role: 'teacher', userId: 'faculty-1' });
  assert.equal(result.currentQR, 'live-secret');
  assert.equal('qrHistory' in result, false);
  assert.equal('qrCode' in result.attendees[0], false);
});

test('faculty in the same department cannot manage another faculty session', async () => {
  const faculty = { id: 'faculty-2', employeeId: 'employee-2', role: 'TEACHER', department: session.department } as AttendanceUser;
  assert.equal(await sessionCanBeManagedBy(faculty, session), false);
  assert.equal(await sessionCanBeManagedBy({ ...faculty, id: 'faculty-1' }, session), true);
});
