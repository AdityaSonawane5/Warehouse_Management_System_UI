import type {
  AuditDashboardResponse,
  FloorResponse,
  ShuttleStatus,
  User,
  UserRole,
} from '../types';

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

const ACCESS_KEY = 'wms_access_token';
const REFRESH_KEY = 'wms_refresh_token';

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function getStoredTokens(): { access: string | null; refresh: string | null } {
  return {
    access: localStorage.getItem(ACCESS_KEY),
    refresh: localStorage.getItem(REFRESH_KEY),
  };
}

export function setStoredTokens(access: string, refresh?: string): void {
  localStorage.setItem(ACCESS_KEY, access);
  if (refresh) {
    localStorage.setItem(REFRESH_KEY, refresh);
  }
}

export function clearStoredTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback;
  const record = data as Record<string, unknown>;
  if (typeof record.detail === 'string') return record.detail;
  if (Array.isArray(record.detail) && typeof record.detail[0] === 'string') {
    return record.detail[0];
  }
  for (const value of Object.values(record)) {
    if (typeof value === 'string') return value;
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  }
  return fallback;
}

async function tryRefreshAccessToken(): Promise<string | null> {
  const { refresh } = getStoredTokens();
  if (!refresh) return null;
  try {
    const response = await fetch(`${API_BASE}/api/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!response.ok) {
      return null;
    }
    const payload = (await response.json()) as { access?: string };
    if (payload.access) {
      setStoredTokens(payload.access);
      return payload.access;
    }
    return null;
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  { auth = true, retryOn401 = true } = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const { access } = getStoredTokens();
    if (access) {
      headers.set('Authorization', `Bearer ${access}`);
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && auth && retryOn401) {
    const nextAccess = await tryRefreshAccessToken();
    if (nextAccess) {
      return request<T>(path, options, { auth, retryOn401: false });
    }
    clearStoredTokens();
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const message = extractErrorMessage(
      data,
      `Request failed with status ${response.status}`
    );
    throw new ApiError(message, response.status, data);
  }

  return data as T;
}

export const api = {
  login(username: string, password: string) {
    return request<{ access: string; refresh: string; user: User }>(
      '/api/auth/login/',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
      { auth: false, retryOn401: false }
    );
  },

  me() {
    return request<User>('/api/auth/me/');
  },

  getFloor() {
    return request<FloorResponse>('/api/warehouse/floor/');
  },

  loadPallet(payload: {
    pallet_number: string;
    barcode: string;
    item_name: string;
    quantity: number;
    destination_location: string;
  }) {
    return request<{ message: string; floor: FloorResponse }>(
      '/api/warehouse/load/',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  unloadPallet(location_code: string) {
    return request<{ message: string; floor: FloorResponse }>(
      '/api/warehouse/unload/',
      {
        method: 'POST',
        body: JSON.stringify({ location_code }),
      }
    );
  },

  getShuttleStatus() {
    return request<ShuttleStatus>('/api/shuttle/');
  },

  getAuditDashboard() {
    return request<AuditDashboardResponse>('/api/audit/dashboard/');
  },

  listUsers() {
    return request<{ users: User[] }>('/api/users/');
  },

  createUser(payload: { username: string; password: string; role: UserRole }) {
    return request<{ user: User }>('/api/users/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateUser(userId: number, payload: { role?: UserRole; is_active?: boolean }) {
    return request<{ user: User }>(`/api/users/${userId}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  resetUserPassword(userId: number, password: string) {
    return request<{ message: string; user: User }>(
      `/api/users/${userId}/reset-password/`,
      {
        method: 'POST',
        body: JSON.stringify({ password }),
      }
    );
  },

  deleteUser(userId: number) {
    return request<{ message: string }>(`/api/users/${userId}/`, {
      method: 'DELETE',
    });
  },
};
