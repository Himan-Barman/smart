import { request } from './core';
import type { Booking } from '../types';

export const bookingsApi = {
  create(payload: Omit<Booking, 'id' | 'status'>) {
    return request<Booking>('/bookings', { method: 'POST', body: payload });
  },
  cancel(id: string) {
    return request<Booking>(`/bookings/${id}/cancel`, { method: 'PATCH' });
  },
};
