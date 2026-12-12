import { request } from './core';
import type { Notice } from '../types';

export const noticesApi = {
  list() {
    return request<Notice[]>('/notices');
  },
  create(payload: Omit<Notice, 'id' | 'date' | 'targetLabel'> & { author: string }) {
    return request<Notice>('/notices', { method: 'POST', body: payload });
  },
  remove(id: string) {
    return request<void>(`/notices/${id}`, { method: 'DELETE' });
  },
};
