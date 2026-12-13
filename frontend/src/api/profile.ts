import { request } from './core';
import type { User } from '../types';

export const profileApi = {
  update(payload: { name?: string; email?: string; phone?: string; bio?: string; officeLocation?: string }) {
    return request<User>('/profile/me', { method: 'PATCH', body: payload });
  },
};
