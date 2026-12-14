import { describe, it, expect } from 'vitest';
import { GeminiError } from '../api/gemini/errors';
import type { GeminiErrorCode } from '../api/gemini/errors';
import { en } from './en';
import { ru } from './ru';
import { ar } from './ar';
import { getProblemText } from './problemText';

function extractPlaceholders(value: string): string[] {
  return Array.from(new Set(value.match(/\{[a-zA-Z0-9_]+\}/g) || [])).sort();
}

const ALL_PROBLEM_CODES: GeminiErrorCode[] = [
  'invalid_key',
  'permission_denied',
  'region_unavailable',
  'model_unavailable',
  'quota',
  'no_text',
  'truncated',
  'blocked',
  'timeout',
  'bad_request',
  'unreadable_image',
  'network',
  'unknown'
];

describe('i18n translation dictionaries', () => {
  it('defines identical keys across en, ru, and ar', () => {
    const enKeys = Object.keys(en).sort();
    expect(Object.keys(ru).sort()).toEqual(enKeys);
    expect(Object.keys(ar).sort()).toEqual(enKeys);
  });

  it('has no empty translation values', () => {
    for (const [lang, dict] of [
      ['en', en],
      ['ru', ru],
      ['ar', ar]
    ] as const) {
      for (const [key, value] of Object.entries(dict)) {
        expect(value.trim().length, `${lang}.${key} should be non-empty`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps placeholder tokens aligned across en, ru, and ar', () => {
    const trackedPlaceholders = ['{count}', '{seconds}', '{version}', '{n}'];
    const keys = Object.keys(en) as Array<keyof typeof en>;

    for (const key of keys) {
      const enTokens = extractPlaceholders(en[key]);
      expect(extractPlaceholders(ru[key]), `ru.${key}`).toEqual(enTokens);
      expect(extractPlaceholders(ar[key]), `ar.${key}`).toEqual(enTokens);
    }

    for (const token of trackedPlaceholders) {
      const enMatches = keys.filter((k) => en[k].includes(token));
      expect(enMatches.length, `expected at least one key containing ${token}`).toBeGreaterThan(0);
      expect(keys.filter((k) => ru[k].includes(token))).toEqual(enMatches);
      expect(keys.filter((k) => ar[k].includes(token))).toEqual(enMatches);
    }
  });

  it('provides title, cause, and fix for every error code in all three languages', () => {
    for (const [lang, dict] of [
      ['en', en],
      ['ru', ru],
      ['ar', ar]
    ] as const) {
      expect(
        dict.errRegionUnavailable.trim().length,
        `${lang}.errRegionUnavailable`
      ).toBeGreaterThan(0);
      expect(dict.demoBannerBody.trim().length, `${lang}.demoBannerBody`).toBeGreaterThan(0);

      for (const code of ALL_PROBLEM_CODES) {
        const text = getProblemText(dict, new GeminiError(code));
        expect(text.title.trim().length, `${lang}.${code}.title`).toBeGreaterThan(0);
        expect(text.cause.trim().length, `${lang}.${code}.cause`).toBeGreaterThan(0);
        expect(text.fix.trim().length, `${lang}.${code}.fix`).toBeGreaterThan(0);
      }
    }
  });
});
