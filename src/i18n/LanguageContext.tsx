import React, { createContext, useContext, useMemo } from 'react';
import type { SupportedLanguage } from '../types';
import { formatLocalizedNumber, translations } from './index';
import type { TranslationDictionary } from './types';

interface LanguageContextValue {
  language: SupportedLanguage;
  t: TranslationDictionary;
  formatNumber: (value: number) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

interface LanguageProviderProps {
  language: SupportedLanguage;
  children: React.ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ language, children }) => {
  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      t: translations[language],
      formatNumber: (n: number) => formatLocalizedNumber(n, language)
    }),
    [language]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useTranslation(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useTranslation must be used inside LanguageProvider');
  }
  return ctx;
}
