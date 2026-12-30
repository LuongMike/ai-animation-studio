'use client';

import { create } from 'zustand';
import type { AuthResponse, UserSummary } from '@/types/auth';

/**
 * Access token lives in memory only (never localStorage/sessionStorage).
 * The refresh token is an HttpOnly cookie owned by the browser.
 */
interface AuthState {
  accessToken: string | null;
  user: UserSummary | null;
  setSession: (session: AuthResponse) => void;
  setAccessToken: (token: string) => void;
  clear: () => void;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  user: null,
  setSession: (session) =>
    set({ accessToken: session.accessToken, user: session.user }),
  setAccessToken: (accessToken) => set({ accessToken }),
  clear: () => set({ accessToken: null, user: null }),
  hasPermission: (permission) =>
    get().user?.permissions.includes(permission) ?? false,
}));
