import { request } from './core';
import type { AdmissionApplication } from '../types';

export type AdmissionProgram = {
  id: string; department: string; program: string; code: string; totalSemesters: number;
  overview: string; eligibility: string;
  curriculum: { semester: number; subjects: { name: string; code: string; credits: number; type: string }[] }[];
};
export type CounsellingRequest = {
  id: string; reference: string; name: string; email: string; phone: string;
  program: string | null; department: string | null; question: string | null;
  preferredContact: 'phone' | 'email'; status: 'new' | 'contacted' | 'closed';
  notes: string | null; createdAt: string;
};
export type CounsellingPayload = {
  name: string; email: string; phone: string; departmentId?: string;
  question?: string; preferredContact: 'phone' | 'email';
};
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
  requestCounselling: (payload: CounsellingPayload) =>
    request<{ reference: string }>('/admissions/counselling', { method: 'POST', auth: false, body: payload }),
  counselling: () => request<CounsellingRequest[]>('/admissions/counselling'),
  updateCounselling: (id: string, status: CounsellingRequest['status'], notes?: string) =>
    request<CounsellingRequest>(`/admissions/counselling/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status, notes } }),
  list: () => request<AdmissionApplication[]>('/admissions'),
  updateStatus: (id: string, status: AdmissionApplication['status'], notes?: string) =>
    request<AdmissionApplication>(`/admissions/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status, notes } }),
};
