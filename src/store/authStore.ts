import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';

/**
 * Safely decodes JWT payload and checks if token is expired or will expire within 10 seconds.
 */
export function isTokenExpired(token: string | null): boolean {
  if (!token || typeof token !== 'string') return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    if (!payload.exp) return false;
    // Expired or within 10s of expiry
    return payload.exp * 1000 <= Date.now() + 10000;
  } catch {
    return true;
  }
}

interface AuthStore {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  checkAuthValidity: () => boolean;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      setAuth: (user, token) => {
        if (isTokenExpired(token)) {
          set({ user: null, token: null, isAuthenticated: false });
        } else {
          set({ user, token, isAuthenticated: true });
        }
      },

      logout: () => set({ user: null, token: null, isAuthenticated: false }),

      checkAuthValidity: () => {
        const currentToken = get().token;
        if (isTokenExpired(currentToken)) {
          set({ user: null, token: null, isAuthenticated: false });
          return false;
        }
        return true;
      },
    }),
    {
      name: 'cybershield-auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        // If persisted token is missing or expired, invalidate session immediately
        if (state && (isTokenExpired(state.token) || !state.token)) {
          state.logout();
        }
      },
    }
  )
);

