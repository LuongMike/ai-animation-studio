'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { translate, translateParams, type TranslationKey } from '@/config/i18n';
import { usePreferencesStore, type Language, type ThemeMode } from '@/stores/preferences-store';

interface I18nContextValue {
  language: Language;
  theme: ThemeMode;
  t: (key: TranslationKey) => string;
  tp: (
    key: Exclude<TranslationKey, 'welcomeBack'>,
    params: Record<string, string | number>,
  ) => string;
  setLanguage: (language: Language) => void;
  toggleTheme: () => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const language = usePreferencesStore((state) => state.language);
  const theme = usePreferencesStore((state) => state.theme);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);
  const toggleTheme = usePreferencesStore((state) => state.toggleTheme);

  return (
    <I18nContext.Provider
      value={{
        language,
        theme,
        t: (key) => translate(language, key),
        tp: (key, params) => translateParams(language, key, params),
        setLanguage,
        toggleTheme,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return context;
}
