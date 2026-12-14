import type { SupportedLanguage } from '../types';
import { isGeminiError } from '../api/gemini/errors';
import { en } from './en';
import { ru } from './ru';
import { ar } from './ar';
import type { TranslationDictionary } from './types';

export type { TranslationDictionary } from './types';
export { getProblemText } from './problemText';
export type { ProblemText } from './problemText';

export const translations: Record<SupportedLanguage, TranslationDictionary> = {
  en,
  ru,
  ar
};

export const LOCALE_BY_LANG: Record<SupportedLanguage, string> = {
  en: 'en-US',
  ru: 'ru-RU',
  ar: 'ar'
};

export function formatLocalizedNumber(value: number, language: SupportedLanguage): string {
  return new Intl.NumberFormat(LOCALE_BY_LANG[language]).format(value);
}

export function formatLocalizedDateTime(date: Date, language: SupportedLanguage): string {
  return new Intl.DateTimeFormat(LOCALE_BY_LANG[language], {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

export function formatLocalizedDate(date: Date, language: SupportedLanguage): string {
  return new Intl.DateTimeFormat(LOCALE_BY_LANG[language], {
    dateStyle: 'medium'
  }).format(date);
}

export interface FormattedGeminiError {
  message: string;
  detail?: string;
}

export function formatGeminiError(err: unknown, t: TranslationDictionary): FormattedGeminiError {
  if (!isGeminiError(err)) {
    return { message: t.errUnknown };
  }

  const seconds = Math.round((err.timeoutMs ?? 60000) / 1000);
  const detail = err.detail;

  switch (err.code) {
    case 'invalid_key':
      return { message: t.errInvalidKey, detail };
    case 'permission_denied':
      return { message: t.errPermissionDenied, detail };
    case 'region_unavailable':
      return { message: t.errRegionUnavailable, detail };
    case 'model_unavailable':
      return { message: t.errModelUnavailable, detail };
    case 'quota': {
      if (typeof err.retryAfterMs === 'number' && err.retryAfterMs > 0) {
        const retrySec = Math.max(1, Math.ceil(err.retryAfterMs / 1000));
        return { message: t.quotaRetry.replace('{seconds}', String(retrySec)), detail };
      }
      return { message: t.quotaLimit, detail };
    }
    case 'no_text':
      return { message: t.noTextFound };
    case 'truncated':
      return { message: t.outputTruncatedWarning, detail };
    case 'blocked':
      return { message: t.errBlocked, detail };
    case 'timeout':
      return { message: t.errTimeout.replace('{seconds}', String(seconds)), detail };
    case 'bad_request':
      return { message: t.errBadRequest, detail };
    case 'unreadable_image':
      return { message: t.errUnreadableImage, detail };
    case 'network':
      return { message: t.errNetwork, detail };
    case 'unknown':
    default:
      return { message: t.errUnknown, detail };
  }
}
