'use client';

import { create } from 'zustand';

export type Language = 'vi' | 'en' | 'ja';
export type ThemeMode = 'light' | 'dark';

interface PreferencesState {
  language: Language;
  theme: ThemeMode;
  setLanguage: (language: Language) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const KEY_LANG = 'studio.language';
const KEY_THEME = 'studio.theme';

function initialLanguage(): Language {
  if (typeof window === 'undefined') return 'vi';
  const saved = window.localStorage.getItem(KEY_LANG);
  return saved === 'en' || saved === 'ja' || saved === 'vi' ? saved : 'vi';
}

function initialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(KEY_THEME);
  return saved === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.lang = usePreferencesStore.getState().language;
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  language: 'vi',
  theme: 'light',
  setLanguage: (language) => {
    set({ language });
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(KEY_LANG, language);
      document.documentElement.lang = language;
    }
    applyTheme(get().theme);
  },
  setTheme: (theme) => {
    set({ theme });
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(KEY_THEME, theme);
    }
    applyTheme(theme);
  },
  toggleTheme: () => get().setTheme(get().theme === 'dark' ? 'light' : 'dark'),
}));

/** Called once on client mount to restore persisted language/theme. */
export function hydratePreferences() {
  const lang = initialLanguage();
  const theme = initialTheme();
  usePreferencesStore.setState({ language: lang, theme });
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}
