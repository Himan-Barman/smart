import { request } from './core';
import type { Assignment, AttendanceRosterStudent, ExamScheduleItem, StudentMarkRecord } from '../types';

export type AcademicBootstrap = {
  assignments: Assignment[];
  exams: ExamScheduleItem[];
  marks: StudentMarkRecord[];
  roster: AttendanceRosterStudent[];
};

export const academicApi = {
  bootstrap: () => request<AcademicBootstrap>('/academic/bootstrap'),
  createAssignment: (payload: Omit<Assignment, 'id' | 'submissions' | 'status'>) =>
    request<{ id: string }>('/academic/assignments', { method: 'POST', body: payload }),
  submitAssignment: (id: string, note: string) =>
    request<void>(`/academic/assignments/${encodeURIComponent(id)}/submissions`, { method: 'POST', body: { note } }),
  gradeAssignment: (id: string, studentId: string, marks: number, feedback: string) =>
    request<void>(`/academic/assignments/${encodeURIComponent(id)}/submissions/${encodeURIComponent(studentId)}/grade`, { method: 'PATCH', body: { marks, feedback } }),
  createExam: (payload: Omit<ExamScheduleItem, 'id'>) =>
    request<{ id: string }>('/academic/exams', { method: 'POST', body: payload }),
  updateExamStatus: (id: string, status: ExamScheduleItem['status']) =>
    request<void>(`/academic/exams/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } }),
  updateMark: (id: string, updates: { internalMarks: number; externalMarks: number; status?: 'published' | 'draft' }) =>
    request<void>(`/academic/marks/${encodeURIComponent(id)}`, { method: 'PATCH', body: updates }),
  publishMarks: (courseCode: string, department: string, semester: number) =>
    request<void>('/academic/marks/publish', { method: 'POST', body: { courseCode, department, semester } }),
};
