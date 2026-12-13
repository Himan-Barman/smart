import { request } from './core';
import type { RegisteredPerson, User } from '../types';

export const usersApi = {
  listRegisteredPersons() {
    return request<(RegisteredPerson & { createdAt?: string })[]>('/users/registered-persons');
  },
  listRegisteredUsers() {
    return request<User[]>('/users/accounts');
  },
  getStats() {
    return request<{
      totalUsers: number;
      registeredAccounts: number;
      students: number;
      teachers: number;
      verified: number;
      pendingVerification: number;
      departmentCount: number;
      recentlyAdded: number;
    }>('/users/stats');
  },
  uploadRegisteredPersons(persons: RegisteredPerson[]) {
    return request<{ count: number; duplicates: string[]; errors?: string[] }>('/users/registered-persons/bulk', {
      method: 'POST',
      body: persons,
    });
  },
  createRegisteredPerson(person: RegisteredPerson) {
    return request<RegisteredPerson & { createdAt?: string; isVerified?: boolean }>('/users/registered-persons', {
      method: 'POST',
      body: person,
    });
  },
  removeRegisteredPerson(id: string) {
    return request<void>(`/users/registered-persons/${id}`, {
      method: 'DELETE',
    });
  },
  updateRegisteredPerson(id: string, updates: Partial<RegisteredPerson>) {
    return request<RegisteredPerson>(`/users/registered-persons/${id}`, {
      method: 'PATCH',
      body: updates,
    });
  },
  changeRole(id: string, role: 'student' | 'teacher', semester?: number) {
    return request<RegisteredPerson>(`/users/registered-persons/${id}/role`, {
      method: 'PATCH',
      body: { role, ...(semester ? { semester } : {}) },
    });
  },
  deleteAccount(id: string) {
    return request<void>(`/users/accounts/${id}`, {
      method: 'DELETE',
    });
  },
  resetPassword(id: string) {
    return request<{ success: boolean; temporaryPassword: string }>(`/users/accounts/${id}/reset-password`, {
      method: 'POST',
    });
  },
};
