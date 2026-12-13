import type { User } from '../types';

const API_BASE_URL =
  ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api/v1').replace(/\/$/, '');

const buildUrl = (path: string): string => `${API_BASE_URL}${path}`;

let accessToken: string | null = null;
let refreshInFlight: Promise<{ accessToken: string; user: User }> | null = null;

export const tokenStore = {
  get(): string | null {
    return accessToken;
  },
  set(token: string): void {
    accessToken = token;
  },
  clear(): void {
    accessToken = null;
  },
};

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  retryOnUnauthorized?: boolean;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const parseResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    let message = 'Request failed';
    try {
      const errorBody = (await response.json()) as { message?: string };
      if (errorBody.message) message = errorBody.message;
    } catch {
      // ignore json parsing failures for non-json error responses
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
};

const send = async (path: string, options: RequestOptions = {}): Promise<Response> => {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (auth) {
    const currentAccessToken = tokenStore.get();
    if (currentAccessToken) {
      headers.Authorization = `Bearer ${currentAccessToken}`;
    }
  }

  return fetch(buildUrl(path), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include',
    signal: AbortSignal.timeout(20000),
  });
};

export const refreshAccessToken = async (): Promise<{ accessToken: string; user: User }> => {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const response = await send('/auth/refresh', {
        method: 'POST',
        auth: false,
        retryOnUnauthorized: false,
      });
      const data = await parseResponse<{ success: boolean; accessToken: string; user: User }>(response);
      tokenStore.set(data.accessToken);
      return { accessToken: data.accessToken, user: data.user };
    })().finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
};

export const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const retryOnUnauthorized = options.retryOnUnauthorized ?? true;
  let response = await send(path, options);

  if (response.status === 401 && options.auth !== false && retryOnUnauthorized && path !== '/auth/refresh') {
    try {
      await refreshAccessToken();
      response = await send(path, { ...options, retryOnUnauthorized: false });
    } catch {
      tokenStore.clear();
    }
  }

  return parseResponse<T>(response);
};
