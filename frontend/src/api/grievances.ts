import { request } from './core';
import type { Grievance } from '../types';

export const grievancesApi = {
  create(payload: Omit<Grievance, 'id' | 'date' | 'status'>) {
    return request<Grievance>('/grievances', { method: 'POST', body: payload });
  },
  update(id: string, payload: Partial<Grievance>) {
    return request<Grievance>(`/grievances/${id}`, { method: 'PATCH', body: payload });
  },
};
