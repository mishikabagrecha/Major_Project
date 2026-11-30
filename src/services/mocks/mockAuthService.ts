/**
 * Mock Auth Service
 * Implements the AuthService interface using in-memory data.
 * Drop-in replacement for the real FastAPI auth adapter.
 */
import type { AuthResponse, LoginCredentials, RegisterData, User, ApiResult } from '@/types';
import { DEMO_USERS } from './mockData';
import { generateId } from '@/lib/utils';

// In-memory registered users (session only)
const registeredUsers: User[] = [...DEMO_USERS];

// Simulate network latency
function delay(ms = 600): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function mockLogin(credentials: LoginCredentials): Promise<ApiResult<AuthResponse>> {
  await delay(800);

  const user = registeredUsers.find(u => u.email.toLowerCase() === credentials.email.toLowerCase());

  if (!user) {
    return { ok: false, error: { message: 'Invalid email or password.', code: 'AUTH_INVALID' } };
  }

  // Demo passwords: 'demo1234' for all accounts, or any password ≥ 8 chars for demo mode
  if (credentials.password.length < 8) {
    return { ok: false, error: { message: 'Invalid email or password.', code: 'AUTH_INVALID' } };
  }

  const token = `demo-token-${generateId()}`;
  return {
    ok: true,
    data: { user, token },
  };
}

export async function mockRegister(data: RegisterData): Promise<ApiResult<AuthResponse>> {
  await delay(1000);

  if (data.password !== data.confirmPassword) {
    return { ok: false, error: { message: 'Passwords do not match.', field: 'confirmPassword', code: 'VALIDATION' } };
  }

  const existing = registeredUsers.find(u => u.email.toLowerCase() === data.email.toLowerCase());
  if (existing) {
    return { ok: false, error: { message: 'An account with this email already exists.', field: 'email', code: 'DUPLICATE' } };
  }

  const newUser: User = {
    id: `user-${generateId()}`,
    email: data.email,
    name: data.name,
    role: 'user',
    createdAt: new Date().toISOString(),
  };

  registeredUsers.push(newUser);
  const token = `demo-token-${generateId()}`;
  return { ok: true, data: { user: newUser, token } };
}

export async function mockGetMe(token: string): Promise<ApiResult<User>> {
  await delay(300);
  if (!token.startsWith('demo-token-')) {
    return { ok: false, error: { message: 'Unauthorized', code: 'AUTH_REQUIRED' } };
  }
  // Return first user as placeholder — real JWT would decode user ID
  const user = registeredUsers[0];
  return { ok: true, data: user };
}
