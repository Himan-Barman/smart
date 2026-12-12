import { request } from './core';
import type {
  AttendanceRosterStudent,
  AttendanceSession,
  AttendanceStartPayload,
} from '../types';

export const attendanceApi = {
  getActive() {
    return request<AttendanceSession | null>('/attendance/session/active');
  },
  listSessions() {
    return request<AttendanceSession[]>('/attendance/sessions');
  },
  getRoster(params: { scheduleId?: string; sessionId?: string }) {
    const query = new URLSearchParams();
    if (params.scheduleId) query.set('scheduleId', params.scheduleId);
    if (params.sessionId) query.set('sessionId', params.sessionId);
    return request<AttendanceRosterStudent[]>(`/attendance/roster?${query.toString()}`);
  },
  start(payload: AttendanceStartPayload) {
    return request<AttendanceSession>('/attendance/session/start', { method: 'POST', body: payload });
  },
  stop(id: string) {
    return request<AttendanceSession>(`/attendance/session/${id}/stop`, { method: 'POST' });
  },
  refresh(id: string) {
    return request<AttendanceSession>(`/attendance/session/${id}/refresh`, { method: 'POST' });
  },
  mark(id: string, payload: { qrCode: string }) {
    return request<{
      success: boolean;
      attendee?: AttendanceSession['attendees'][number];
      session?: AttendanceSession;
      message?: string;
    }>(`/attendance/session/${id}/mark`, {
      method: 'POST',
      body: payload,
    });
  },
  manual(id: string, payload: { records: Array<{ studentId: string; studentName?: string; present: boolean }> }) {
    return request<AttendanceSession>(`/attendance/session/${id}/manual`, {
      method: 'POST',
      body: payload,
    });
  },
};
