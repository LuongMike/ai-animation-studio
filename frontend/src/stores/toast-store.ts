'use client';

import { create } from 'zustand';

export interface ToastMessage {
  id: number;
  text: string;
  variant: 'welcome' | 'goodbye';
}

interface ToastState {
  toast: ToastMessage | null;
  show: (text: string, variant: ToastMessage['variant']) => void;
  dismiss: () => void;
}

const TOAST_DURATION_MS = 3000;
let dismissTimer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  show: (text, variant) => {
    if (dismissTimer) clearTimeout(dismissTimer);
    set({ toast: { id: Date.now(), text, variant } });
    dismissTimer = setTimeout(() => {
      dismissTimer = null;
      set({ toast: null });
    }, TOAST_DURATION_MS);
  },
  dismiss: () => {
    if (dismissTimer) clearTimeout(dismissTimer);
    dismissTimer = null;
    set({ toast: null });
  },
}));
