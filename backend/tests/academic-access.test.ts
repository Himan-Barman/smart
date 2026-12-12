import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertAcademicManager, assertAssignmentOwner, canReadAcademicGroup } from '../src/lib/academic-access.js';
import { HttpError } from '../src/lib/errors.js';

const departments = [
  { name: 'Computer Science', code: 'CSE', course: 'B.Tech CSE' },
  { name: 'Electronics', code: 'ECE', course: 'B.Tech ECE' },
];
const cs = { department: 'CSE', semester: 4 };
const student = { id: 'student-1', role: 'student' as const, department: 'Computer Science', semester: 4 };
const teacher = { id: 'faculty-1', role: 'teacher' as const, department: 'B.Tech CSE', semester: null };
const admin = { id: 'admin-1', role: 'admin' as const, department: 'Administration', semester: null };
const denied = (action: () => void) => assert.throws(action, (error: unknown) => error instanceof HttpError && error.status === 403);

test('student academic records are scoped to their department and semester', () => {
  assert.equal(canReadAcademicGroup(student, cs, departments), true);
  assert.equal(canReadAcademicGroup(student, { ...cs, semester: 6 }, departments), false);
  assert.equal(canReadAcademicGroup(student, { ...cs, department: 'ECE' }, departments), false);
});

test('faculty may manage their department, while administrators may manage all departments', () => {
  assert.doesNotThrow(() => assertAcademicManager(teacher, cs, departments));
  denied(() => assertAcademicManager(teacher, { department: 'ECE' }, departments));
  assert.doesNotThrow(() => assertAcademicManager(admin, { department: 'ECE' }, departments));
});

test('another faculty member cannot grade an assignment in the same department', () => {
  denied(() => assertAssignmentOwner(teacher, { ...cs, facultyId: 'faculty-2' }, departments));
  assert.doesNotThrow(() => assertAssignmentOwner(teacher, { ...cs, facultyId: teacher.id }, departments));
});
