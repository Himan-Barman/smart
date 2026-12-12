import { request, refreshAccessToken } from './core';
import type { RegisteredPerson, User } from '../types';

export const authApi = {
  login(payload: { email: string; password: string }) {
    return request<{ success: boolean; message: string; accessToken: string; user: User }>('/auth/login', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },
  startSignup(payload: { email: string; identifier: string }) {
    return request<{
      success: boolean;
      message: string;
      otpEmail: string;
      person: RegisteredPerson;
    }>('/auth/signup/start', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },
  verifyOtpOnly(payload: { email: string; code: string }) {
    return request<{ success: boolean; message: string }>('/auth/signup/verify-otp', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },
  verifySignup(payload: { email: string; code: string; password: string }) {
    return request<{ success: boolean; message: string; accessToken: string; user: User }>('/auth/signup/verify', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },
  resendSignupOtp(payload: { email: string }) {
    return request<{ success: boolean; message: string; otpEmail: string }>('/auth/signup/resend', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },
  me() {
    return request<{ user: User }>('/auth/me');
  },
  refresh() {
    return refreshAccessToken();
  },
  logout() {
    return request<{ success: boolean; message: string }>('/auth/logout', {
      method: 'POST',
      auth: false,
      retryOnUnauthorized: false,
    });
  },
  logoutAll() {
    return request<{ success: boolean; revokedSessions: number }>('/auth/logout-all', {
      method: 'POST',
    });
  },
};
