import { request } from './core';
import type { FeeRecord } from '../types';

export const feesApi = {
  list: () => request<FeeRecord[]>('/fees'),
  issue: (payload: Omit<FeeRecord, 'id' | 'paidAmount' | 'status' | 'receiptNo' | 'paidDate'>) =>
    request<FeeRecord>('/fees', { method: 'POST', body: payload }),
  settle: (id: string, paymentReference: string) =>
    request<FeeRecord>(`/fees/${encodeURIComponent(id)}/settle`, { method: 'POST', body: { paymentReference } }),
};
