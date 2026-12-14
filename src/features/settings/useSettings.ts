import { useState, useEffect, useCallback } from 'react';
import type { AppSettings, SupportedLanguage } from '../../types';
import { loadSettingsFromStorage, saveSettingsToStorage } from './storage';

export interface UseSettingsReturn {
  settings: AppSettings;
  setLanguage: (language: SupportedLanguage) => void;
  setDarkMode: (darkMode: boolean) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
}

export function useSettings(): UseSettingsReturn {
  const [settings, setSettings] = useState<AppSettings>(loadSettingsFromStorage);

  useEffect(() => {
    saveSettingsToStorage(settings);
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings]);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((current) => ({ ...current, ...partial }));
  }, []);

  const setLanguage = useCallback(
    (language: SupportedLanguage) => updateSettings({ language }),
    [updateSettings]
  );

  const setDarkMode = useCallback(
    (darkMode: boolean) => updateSettings({ darkMode }),
    [updateSettings]
  );

  return {
    settings,
    setLanguage,
    setDarkMode,
    updateSettings
  };
}
