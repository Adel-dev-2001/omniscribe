import { describe, it, expect } from 'vitest';
import { isPlausibleApiKey } from './apiKey';
import { formatDiagnostics } from './diagnostics';
import { GeminiError, isBatchFatal, redactSecret } from './errors';
import { formatGeminiError, translations } from '../../i18n';

describe('Gemini error and key helpers', () => {
  it('validates plausible API keys without requiring vendor prefixes', () => {
    expect(isPlausibleApiKey('')).toBe(false);
    expect(isPlausibleApiKey('too-short')).toBe(false);
    expect(isPlausibleApiKey('has internal whitespace 123456')).toBe(false);
    expect(isPlausibleApiKey('valid-token-without-prefix-1234')).toBe(true);
  });

  it('redacts secret substrings from error details', () => {
    expect(redactSecret('Failed for token-abc-12345 in header', 'token-abc-12345')).toBe(
      'Failed for [REDACTED] in header'
    );
  });

  it('treats auth, region, unavailable model, and quota errors as batch-fatal', () => {
    expect(isBatchFatal(new GeminiError('invalid_key'))).toBe(true);
    expect(isBatchFatal(new GeminiError('permission_denied'))).toBe(true);
    expect(isBatchFatal(new GeminiError('region_unavailable'))).toBe(true);
    expect(isBatchFatal(new GeminiError('model_unavailable'))).toBe(true);
    expect(isBatchFatal(new GeminiError('quota'))).toBe(true);
  });

  it('treats transient and per-image errors as non-fatal', () => {
    for (const code of [
      'no_text',
      'truncated',
      'blocked',
      'bad_request',
      'unreadable_image',
      'timeout',
      'network',
      'unknown'
    ] as const) {
      expect(isBatchFatal(new GeminiError(code)), code).toBe(false);
    }
    expect(isBatchFatal(new Error('plain'))).toBe(false);
  });

  it('maps GeminiError codes to translated messages with separate detail', () => {
    const t = translations.en;
    const forbidden = formatGeminiError(
      new GeminiError('permission_denied', { status: 403, detail: 'HTTP_REFERRER_BLOCKED' }),
      t
    );
    expect(forbidden).toEqual({
      message: t.errPermissionDenied,
      detail: 'HTTP_REFERRER_BLOCKED'
    });

    expect(formatGeminiError(new GeminiError('unreadable_image'), t).message).toBe(
      t.errUnreadableImage
    );
  });

  it('formats timeout duration from timeoutMs metadata', () => {
    const timeout = formatGeminiError(
      new GeminiError('timeout', { timeoutMs: 45000 }),
      translations.en
    );
    expect(timeout.message).toContain('45');
  });

  it('redacts explicit secrets and AIza key-like strings in copied diagnostics', () => {
    const keyLike = 'AIzaSyTestFakeKey1234567890abcdef';
    const customSecret = 'my-secret-token-987654321';
    const text = formatDiagnostics({
      error: new GeminiError('invalid_key', {
        status: 401,
        model: 'gemini-3.5-flash-lite',
        detail: `Rejected ${keyLike} and ${customSecret}`
      }),
      secret: customSecret,
      timestamp: '2026-12-06T12:00:00.000Z'
    });

    expect(text).toContain('Error code: invalid_key');
    expect(text).toContain('HTTP status: 401');
    expect(text).toContain('Model: gemini-3.5-flash-lite');
    expect(text).not.toContain(keyLike);
    expect(text).not.toContain(customSecret);
    expect(text).toContain('[REDACTED]');
  });
});
