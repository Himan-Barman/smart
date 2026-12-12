import { request } from './core';
import type { BootstrapResponse } from './types';

export const notificationsApi = {
  list() {
    return request<BootstrapResponse['notifications']>('/notifications');
  },
  markAllRead() {
    return request<void>('/notifications/mark-all-read', { method: 'POST' });
  },
  markRead(id: string) {
    return request<void>(`/notifications/${id}/read`, { method: 'POST' });
  },
};
