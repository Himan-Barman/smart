import { request } from './core';
import type { Skill } from '../types';

export const skillsApi = {
  create(payload: Omit<Skill, 'id'>) {
    return request<Skill>('/skills', { method: 'POST', body: payload });
  },
  remove(id: string) {
    return request<void>(`/skills/${id}`, { method: 'DELETE' });
  },
};
