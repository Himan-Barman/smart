import { request } from './core';
import type { Feedback } from '../types';

export const feedbackApi = {
  create(payload: Omit<Feedback, 'id' | 'date' | 'status'>) {
    return request<Feedback>('/feedback', { method: 'POST', body: payload });
  },
};
