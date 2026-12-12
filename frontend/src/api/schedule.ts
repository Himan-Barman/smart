import { request } from './core';
import type { ScheduleSlot } from '../types';

export const scheduleApi = {
  list() {
    return request<ScheduleSlot[]>('/schedule');
  },
  create(payload: Omit<ScheduleSlot, 'id'>) {
    return request<ScheduleSlot>('/schedule', { method: 'POST', body: payload });
  },
  update(id: string, payload: Partial<ScheduleSlot>) {
    return request<ScheduleSlot>(`/schedule/${id}`, { method: 'PATCH', body: payload });
  },
  remove(id: string) {
    return request<void>(`/schedule/${id}`, { method: 'DELETE' });
  },
};
