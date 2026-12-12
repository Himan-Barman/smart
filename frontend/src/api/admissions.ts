import { request } from './core';
import type { AdmissionApplication } from '../types';

export type AdmissionProgram = { id: string; department: string; program: string; code: string };
export type AdmissionApplyPayload = {
  applicantName: string;
  email: string;
  phone: string;
  departmentId: string;
  entranceScore: number;
  boardPercent: number;
  category: string;
};

export const admissionsApi = {
  programs: () => request<AdmissionProgram[]>('/admissions/programs', { auth: false }),
  apply: (payload: AdmissionApplyPayload) =>
    request<{ applicationNo: string }>('/admissions/apply', { method: 'POST', auth: false, body: payload }),
  list: () => request<AdmissionApplication[]>('/admissions'),
  updateStatus: (id: string, status: AdmissionApplication['status'], notes?: string) =>
    request<AdmissionApplication>(`/admissions/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status, notes } }),
};
