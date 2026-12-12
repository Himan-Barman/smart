import { request } from './core';
import type { CalendarResponse } from './types';

export const calendarApi = {
  list() {
    return request<CalendarResponse>('/calendar');
  },
  createYear(payload: {
    label: string;
    isCurrent?: boolean;
    semesters: Array<{ semNum: number; startDate: string; endDate: string }>;
  }) {
    return request<CalendarResponse>('/calendar/years', { method: 'POST', body: payload });
  },
  updateYear(
    yearId: string,
    payload: Partial<{
      label: string;
      isCurrent: boolean;
      semesters: Array<{ semNum: number; startDate: string; endDate: string }>;
    }>,
  ) {
    return request<CalendarResponse>(`/calendar/years/${yearId}`, { method: 'PATCH', body: payload });
  },
  deleteYear(yearId: string) {
    return request<void>(`/calendar/years/${yearId}`, { method: 'DELETE' });
  },
  createEvent(payload: {
    semesterId: string;
    title: string;
    startDate: string;
    endDate?: string;
    type: 'academic' | 'exam' | 'holiday' | 'event' | 'registration';
    description?: string;
  }) {
    return request<CalendarResponse>('/calendar/events', { method: 'POST', body: payload });
  },
  updateEvent(
    eventId: string,
    payload: Partial<{
      semesterId: string;
      title: string;
      startDate: string;
      endDate?: string;
      type: 'academic' | 'exam' | 'holiday' | 'event' | 'registration';
      description?: string;
    }>,
  ) {
    return request<CalendarResponse>(`/calendar/events/${eventId}`, { method: 'PATCH', body: payload });
  },
  deleteEvent(eventId: string) {
    return request<void>(`/calendar/events/${eventId}`, { method: 'DELETE' });
  },
  syncGovernmentHolidays() {
    return request<{ created: number; existing: number; skipped: number; calendar: CalendarResponse }>(
      '/calendar/government-holidays/sync',
      { method: 'POST' },
    );
  },
};
