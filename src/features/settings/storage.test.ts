import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  API_KEY_STORAGE_KEY,
  DEFAULT_SETTINGS,
  LEGACY_SETTINGS_KEY,
  LEGACY_SETTINGS_V7_KEY,
  LEGACY_SETTINGS_V8_KEY,
  loadSettingsFromStorage,
  saveSettingsToStorage,
  SETTINGS_STORAGE_KEY
} from './storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
}

function stubStorages() {
  const local = createMemoryStorage();
  const session = createMemoryStorage();
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);
  return { local, session };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Settings storage and migration', () => {
  it('migrates v8 settings to v9 and drops selectedModel while keeping preferences', () => {
    const { local, session } = stubStorages();
    session.setItem(API_KEY_STORAGE_KEY, 'v8-session-key-12345678');
    local.setItem(
      LEGACY_SETTINGS_V8_KEY,
      JSON.stringify({
        rememberKey: false,
        selectedModel: 'gemini-3.5-flash',
        language: 'ru',
        darkMode: false,
        preserveFormatting: false,
        extractEmojis: true
      })
    );

    const loaded = loadSettingsFromStorage();
    expect(loaded.apiKey).toBe('v8-session-key-12345678');
    expect(loaded.language).toBe('ru');
    expect(loaded.darkMode).toBe(false);
    expect(loaded.preserveFormatting).toBe(false);
    expect(loaded.extractEmojis).toBe(true);
    expect(local.getItem(LEGACY_SETTINGS_V8_KEY)).toBeNull();

    const stored = JSON.parse(local.getItem(SETTINGS_STORAGE_KEY) || '{}');
    expect(stored.selectedModel).toBeUndefined();
    expect(stored.language).toBe('ru');
  });

  it('migrates v7 settings to v9 and drops autoDetectModel and selectedModel', () => {
    const { local, session } = stubStorages();
    session.setItem(API_KEY_STORAGE_KEY, 'v7-session-key-12345678');
    local.setItem(
      LEGACY_SETTINGS_V7_KEY,
      JSON.stringify({
        rememberKey: false,
        selectedModel: 'gemini-2.5-flash',
        autoDetectModel: true,
        language: 'ar',
        darkMode: false,
        preserveFormatting: false,
        extractEmojis: true
      })
    );

    const loaded = loadSettingsFromStorage();
    expect(loaded.apiKey).toBe('v7-session-key-12345678');
    expect(loaded.language).toBe('ar');
    expect(loaded.darkMode).toBe(false);
    expect(loaded.preserveFormatting).toBe(false);
    expect(local.getItem(LEGACY_SETTINGS_V7_KEY)).toBeNull();

    const stored = JSON.parse(local.getItem(SETTINGS_STORAGE_KEY) || '{}');
    expect(stored.autoDetectModel).toBeUndefined();
    expect(stored.selectedModel).toBeUndefined();
  });

  it('migrates v6 localStorage settings to v9, drops selectedModel, and moves key to sessionStorage', () => {
    const { local, session } = stubStorages();

    local.setItem(
      LEGACY_SETTINGS_KEY,
      JSON.stringify({
        apiKey: 'migrated-api-key-12345678',
        selectedModel: 'gemini-2.5-flash',
        temperature: 0.4,
        language: 'ru',
        darkMode: false
      })
    );

    const loaded = loadSettingsFromStorage();
    expect(loaded.apiKey).toBe('migrated-api-key-12345678');
    expect(loaded.rememberKey).toBe(false);
    expect(loaded.language).toBe('ru');
    expect(loaded.darkMode).toBe(false);
    expect(local.getItem(LEGACY_SETTINGS_KEY)).toBeNull();
    expect(session.getItem(API_KEY_STORAGE_KEY)).toBe('migrated-api-key-12345678');
    expect(local.getItem(API_KEY_STORAGE_KEY)).toBeNull();

    const storedPrefs = JSON.parse(local.getItem(SETTINGS_STORAGE_KEY) || '{}');
    expect(storedPrefs.apiKey).toBeUndefined();
    expect(storedPrefs.temperature).toBeUndefined();
    expect(storedPrefs.selectedModel).toBeUndefined();
    expect(storedPrefs.autoDetectModel).toBeUndefined();
  });

  it('stores the API key in sessionStorage by default', () => {
    const { local, session } = stubStorages();

    saveSettingsToStorage({
      ...DEFAULT_SETTINGS,
      apiKey: 'session-only-key-12345678',
      rememberKey: false
    });

    expect(session.getItem(API_KEY_STORAGE_KEY)).toBe('session-only-key-12345678');
    expect(local.getItem(API_KEY_STORAGE_KEY)).toBeNull();
  });

  it('stores the API key in localStorage when rememberKey is enabled', () => {
    const { local, session } = stubStorages();

    saveSettingsToStorage({
      ...DEFAULT_SETTINGS,
      apiKey: 'remembered-device-key-12345',
      rememberKey: true
    });

    expect(local.getItem(API_KEY_STORAGE_KEY)).toBe('remembered-device-key-12345');
    expect(session.getItem(API_KEY_STORAGE_KEY)).toBeNull();
  });

  it('removes the API key from both storages when cleared', () => {
    const { local, session } = stubStorages();

    saveSettingsToStorage({
      ...DEFAULT_SETTINGS,
      apiKey: 'remembered-device-key-12345',
      rememberKey: true
    });
    saveSettingsToStorage({ ...DEFAULT_SETTINGS, apiKey: '', rememberKey: true });

    expect(local.getItem(API_KEY_STORAGE_KEY)).toBeNull();
    expect(session.getItem(API_KEY_STORAGE_KEY)).toBeNull();
  });
});
