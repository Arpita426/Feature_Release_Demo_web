import { AuthResponseData, AuthUser } from '../types/auth';

const DEMO_BACKEND_URL = 'http://localhost:5001/api';

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function parseJson<T>(response: Response): Promise<T> {
  const body = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !body.success) {
    throw new Error(body.message || `Request failed with status ${response.status}`);
  }
  return body.data as T;
}

export async function registerUser(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<AuthResponseData> {
  const response = await fetch(`${DEMO_BACKEND_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return parseJson<AuthResponseData>(response);
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResponseData> {
  const response = await fetch(`${DEMO_BACKEND_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return parseJson<AuthResponseData>(response);
}

export async function fetchCurrentUser(token: string): Promise<AuthUser> {
  const response = await fetch(`${DEMO_BACKEND_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: 'no-store',
  });
  const data = await parseJson<{ user: AuthUser }>(response);
  return data.user;
}

export async function logoutUser(token: string | null): Promise<void> {
  if (!token) return;
  try {
    await fetch(`${DEMO_BACKEND_URL}/auth/logout`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Client-side token removal still completes logout
  }
}
