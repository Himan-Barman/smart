import { request } from './core';
import type { Room, RoomPayload } from '../types';

export const roomsApi = {
  create(payload: RoomPayload) {
    return request<Room>('/rooms', { method: 'POST', body: payload });
  },
  update(id: string, payload: Partial<RoomPayload>) {
    return request<Room>(`/rooms/${id}`, { method: 'PATCH', body: payload });
  },
};
