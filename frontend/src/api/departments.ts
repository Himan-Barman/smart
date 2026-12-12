import { request } from './core';
import type { Department, DepartmentPayload } from '../types';

export const departmentsApi = {
  create(payload: DepartmentPayload) {
    return request<Department[]>('/departments', { method: 'POST', body: payload });
  },
  update(id: string, payload: Partial<DepartmentPayload>) {
    return request<Department[]>(`/departments/${id}`, { method: 'PATCH', body: payload });
  },
  remove(id: string) {
    return request<void>(`/departments/${id}`, { method: 'DELETE' });
  },
  addSubject(
    deptId: string,
    semester: number,
    subject: { name: string; code: string; credits: number; type: 'core' | 'elective' | 'lab' | 'project' },
  ) {
    return request<Department[]>(`/departments/${deptId}/subjects`, {
      method: 'POST',
      body: { semester, subject },
    });
  },
  removeSubject(deptId: string, subjectId: string) {
    return request<void>(`/departments/${deptId}/subjects/${subjectId}`, {
      method: 'DELETE',
    });
  },
};
