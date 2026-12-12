import { request } from './core';
import type { BootstrapResponse } from './types';

export const appApi = {
  bootstrap() {
    return request<BootstrapResponse>('/app/bootstrap');
  },
};
