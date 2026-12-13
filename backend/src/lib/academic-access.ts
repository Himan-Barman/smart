import { HttpError } from './errors.js';
import { departmentsMatch, type DepartmentIdentity } from './department-matching.js';

export type AcademicPrincipal = {
  id: string;
  role: 'admin' | 'teacher' | 'student';
  department: string;
  semester: number | null;
};

export const canReadAcademicGroup = (
  user: AcademicPrincipal,
  record: { department: string; semester: number },
  departments: DepartmentIdentity[],
): boolean => {
  if (user.role === 'admin') return true;
  if (!departmentsMatch(departments, user.department, record.department)) return false;
  return user.role === 'teacher' || user.semester === record.semester;
};

export const assertAcademicManager = (
  user: AcademicPrincipal,
  record: { department: string },
  departments: DepartmentIdentity[],
): void => {
  if (user.role === 'admin') return;
  if (user.role !== 'teacher' || !departmentsMatch(departments, user.department, record.department)) {
    throw new HttpError(403, 'Academic record is outside your department');
  }
};

export const assertAssignmentOwner = (
  user: AcademicPrincipal,
  assignment: { facultyId: string; department: string },
  _departments: DepartmentIdentity[],
): void => {
  if (user.role === 'student') throw new HttpError(403, 'Only faculty can manage this assignment');
  if (user.role === 'teacher' && assignment.facultyId !== user.id) {
    throw new HttpError(403, 'Only the assigned faculty can manage this assignment');
  }
};
