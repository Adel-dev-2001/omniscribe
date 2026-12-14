import type { GeminiError } from '../api/gemini/errors';
import type { TranslationDictionary } from './types';

export interface ProblemText {
  title: string;
  cause: string;
  fix: string;
}

export function getProblemText(t: TranslationDictionary, err: GeminiError): ProblemText {
  const timeoutSec = Math.round((err.timeoutMs ?? 60000) / 1000);

  switch (err.code) {
    case 'invalid_key':
      return {
        title: t.problemInvalidKeyTitle,
        cause: t.errInvalidKey,
        fix: t.problemInvalidKeyFix
      };
    case 'permission_denied':
      return {
        title: t.problemPermissionTitle,
        cause: t.errPermissionDenied,
        fix: t.problemPermissionFix
      };
    case 'region_unavailable':
      return {
        title: t.problemRegionTitle,
        cause: t.errRegionUnavailable,
        fix: t.problemRegionFix
      };
    case 'quota': {
      const cause =
        typeof err.retryAfterMs === 'number' && err.retryAfterMs > 0
          ? t.quotaRetry.replace(
              '{seconds}',
              String(Math.max(1, Math.ceil(err.retryAfterMs / 1000)))
            )
          : t.quotaLimit;
      return { title: t.problemQuotaTitle, cause, fix: t.problemQuotaFix };
    }
    case 'model_unavailable':
      return {
        title: t.problemModelUnavailableTitle,
        cause: t.errModelUnavailable,
        fix: t.problemModelUnavailableFix
      };
    case 'network':
      return { title: t.problemNetworkTitle, cause: t.errNetwork, fix: t.problemNetworkFix };
    case 'timeout':
      return {
        title: t.problemTimeoutTitle,
        cause: t.errTimeout.replace('{seconds}', String(timeoutSec)),
        fix: t.problemTimeoutFix
      };
    case 'unreadable_image':
      return {
        title: t.problemUnreadableTitle,
        cause: t.errUnreadableImage,
        fix: t.problemUnreadableFix
      };
    case 'bad_request':
      return {
        title: t.problemBadRequestTitle,
        cause: t.errBadRequest,
        fix: t.problemBadRequestFix
      };
    case 'blocked':
      return { title: t.problemBlockedTitle, cause: t.errBlocked, fix: t.problemBlockedFix };
    case 'truncated':
      return {
        title: t.problemTruncatedTitle,
        cause: t.outputTruncatedWarning,
        fix: t.problemTruncatedFix
      };
    case 'no_text':
      return { title: t.problemNoTextTitle, cause: t.noTextFound, fix: t.problemNoTextFix };
    case 'unknown':
    default:
      return { title: t.problemUnknownTitle, cause: t.errUnknown, fix: t.problemUnknownFix };
  }
}
