import type { AppSettings } from '../../types';

export const SETTINGS_STORAGE_KEY = 'omniscribe_settings_v9';
export const LEGACY_SETTINGS_V8_KEY = 'omniscribe_settings_v8';
export const LEGACY_SETTINGS_V7_KEY = 'omniscribe_settings_v7';
export const LEGACY_SETTINGS_KEY = 'omniscribe_settings_v6';
export const API_KEY_STORAGE_KEY = 'omniscribe_api_key_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  rememberKey: false,
  language: 'en',
  darkMode: true,
  preserveFormatting: true,
  extractEmojis: true
};

interface StoredPreferences {
  rememberKey: boolean;
  language: AppSettings['language'];
  darkMode: boolean;
  preserveFormatting: boolean;
  extractEmojis: boolean;
}

function safeGet(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeSet(storage: Storage | undefined, key: string, value: string): void {
  try {
    storage?.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function safeRemove(storage: Storage | undefined, key: string): void {
  try {
    storage?.removeItem(key);
  } catch {
    // Ignore storage restrictions.
  }
}

function getLocalStorage(): Storage | undefined {
  return typeof localStorage !== 'undefined' ? localStorage : undefined;
}

function getSessionStorage(): Storage | undefined {
  return typeof sessionStorage !== 'undefined' ? sessionStorage : undefined;
}

function extractPrefs(settings: AppSettings): StoredPreferences {
  return {
    rememberKey: settings.rememberKey,
    language: settings.language,
    darkMode: settings.darkMode,
    preserveFormatting: settings.preserveFormatting,
    extractEmojis: settings.extractEmojis
  };
}

function parseJsonObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function parsePreferences(raw: string): StoredPreferences {
  const data = parseJsonObject(raw);
  if (!data) return extractPrefs(DEFAULT_SETTINGS);

  const validLang =
    data.language === 'en' || data.language === 'ru' || data.language === 'ar'
      ? data.language
      : 'en';

  return {
    rememberKey: typeof data.rememberKey === 'boolean' ? data.rememberKey : false,
    language: validLang,
    darkMode: typeof data.darkMode === 'boolean' ? data.darkMode : true,
    preserveFormatting:
      typeof data.preserveFormatting === 'boolean' ? data.preserveFormatting : true,
    extractEmojis: typeof data.extractEmojis === 'boolean' ? data.extractEmojis : true
  };
}

function readLegacyApiKey(raw: string): string {
  const data = parseJsonObject(raw);
  return typeof data?.apiKey === 'string' ? data.apiKey.trim() : '';
}

function readStoredApiKey(
  local: Storage | undefined,
  session: Storage | undefined,
  rememberKey: boolean
): string {
  return (
    (rememberKey
      ? safeGet(local, API_KEY_STORAGE_KEY) || safeGet(session, API_KEY_STORAGE_KEY)
      : safeGet(session, API_KEY_STORAGE_KEY) || safeGet(local, API_KEY_STORAGE_KEY)
    )?.trim() || ''
  );
}

function clearLegacyKeys(local: Storage | undefined): void {
  safeRemove(local, LEGACY_SETTINGS_V8_KEY);
  safeRemove(local, LEGACY_SETTINGS_V7_KEY);
  safeRemove(local, LEGACY_SETTINGS_KEY);
}

export function saveSettingsToStorage(settings: AppSettings): void {
  const local = getLocalStorage();
  const session = getSessionStorage();
  safeSet(local, SETTINGS_STORAGE_KEY, JSON.stringify(extractPrefs(settings)));

  const trimmedKey = settings.apiKey.trim();
  if (!trimmedKey) {
    safeRemove(session, API_KEY_STORAGE_KEY);
    safeRemove(local, API_KEY_STORAGE_KEY);
    return;
  }

  if (settings.rememberKey) {
    safeSet(local, API_KEY_STORAGE_KEY, trimmedKey);
    safeRemove(session, API_KEY_STORAGE_KEY);
  } else {
    safeSet(session, API_KEY_STORAGE_KEY, trimmedKey);
    safeRemove(local, API_KEY_STORAGE_KEY);
  }
}

export function loadSettingsFromStorage(): AppSettings {
  const local = getLocalStorage();
  const session = getSessionStorage();

  const currentRaw = safeGet(local, SETTINGS_STORAGE_KEY);
  const v8Raw = safeGet(local, LEGACY_SETTINGS_V8_KEY);
  const v7Raw = safeGet(local, LEGACY_SETTINGS_V7_KEY);
  const v6Raw = safeGet(local, LEGACY_SETTINGS_KEY);

  if (!currentRaw && (v8Raw || v7Raw)) {
    const prefs = parsePreferences((v8Raw || v7Raw)!);
    const apiKey = readStoredApiKey(local, session, prefs.rememberKey);
    const migrated: AppSettings = { ...prefs, apiKey };
    saveSettingsToStorage(migrated);
    clearLegacyKeys(local);
    return migrated;
  }

  // Move v6 keys out of localStorage JSON into sessionStorage on first load and drop
  // the legacy blob so the secret does not persist across sessions unless opted in.
  if (!currentRaw && v6Raw) {
    const prefs = parsePreferences(v6Raw);
    const apiKey = readLegacyApiKey(v6Raw);
    const migrated: AppSettings = { ...prefs, apiKey, rememberKey: false };
    saveSettingsToStorage(migrated);
    clearLegacyKeys(local);
    return migrated;
  }

  if (!currentRaw) {
    const sessionKey = (safeGet(session, API_KEY_STORAGE_KEY) || '').trim();
    const localKey = (safeGet(local, API_KEY_STORAGE_KEY) || '').trim();
    return {
      ...DEFAULT_SETTINGS,
      apiKey: sessionKey || localKey,
      rememberKey: !sessionKey && Boolean(localKey)
    };
  }

  if (v8Raw || v7Raw || v6Raw) clearLegacyKeys(local);

  const prefs = parsePreferences(currentRaw);
  return { ...prefs, apiKey: readStoredApiKey(local, session, prefs.rememberKey) };
}
