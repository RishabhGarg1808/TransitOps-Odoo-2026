import type { LoginInput } from 'shared';

const API_BASE_URL = 'http://localhost:4000';
const TOKEN_KEY = 'transitops_token';
const USER_KEY = 'transitops_user';

let token: string | null = null;
let currentUser: { id: string; email: string; role: string; driverId?: string | null } | null = null;

export function setToken(newToken: string | null) {
  token = newToken;
  if (newToken) {
    sessionStorage.setItem(TOKEN_KEY, newToken);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

export function getToken(): string | null {
  if (token) return token;
  // Fall back to sessionStorage on page refresh
  const stored = sessionStorage.getItem(TOKEN_KEY);
  if (stored) {
    token = stored;
    return token;
  }
  return null;
}

export function setCurrentUser(user: { id: string; email: string; role: string; driverId?: string | null } | null) {
  currentUser = user;
  if (user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    sessionStorage.removeItem(USER_KEY);
  }
}

export function getCurrentUser(): { id: string; email: string; role: string; driverId?: string | null } | null {
  if (currentUser) return currentUser;
  // Fall back to sessionStorage on page refresh
  const stored = sessionStorage.getItem(USER_KEY);
  if (stored) {
    try {
      currentUser = JSON.parse(stored);
      return currentUser;
    } catch {
      sessionStorage.removeItem(USER_KEY);
    }
  }
  return null;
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
  // Always read the current token (hydrates from sessionStorage if needed)
  const currentToken = getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(currentToken ? { Authorization: `Bearer ${currentToken}` } : {}),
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
