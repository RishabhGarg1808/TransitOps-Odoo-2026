import type { LoginInput } from 'shared';

const API_BASE_URL = 'http://localhost:4000';

let token: string | null = null;
let currentUser: { id: string; email: string; role: string } | null = null;

export function setToken(newToken: string | null) {
  token = newToken;
}

export function getToken(): string | null {
  return token;
}

export function setCurrentUser(user: { id: string; email: string; role: string } | null) {
  currentUser = user;
}

export function getCurrentUser() {
  return currentUser;
}

export async function login(input: LoginInput) {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || errorData.error || 'Failed to login');
  }

  const data = await res.json();
  setToken(data.token);
  setCurrentUser(data.user);
  return data;
}

export function logout() {
  setToken(null);
  setCurrentUser(null);
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  // Merge any custom headers passed in options
  if (options.headers) {
    Object.entries(options.headers).forEach(([key, value]) => {
      headers[key] = String(value);
    });
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const err: any = new Error(errorData.message || errorData.error || 'API Request failed');
    err.status = res.status;
    throw err;
  }

  return res.json();
}
