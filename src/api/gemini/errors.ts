export type GeminiErrorCode =
  | 'invalid_key'
  | 'permission_denied'
  | 'region_unavailable'
  | 'model_unavailable'
  | 'quota'
  | 'no_text'
  | 'truncated'
  | 'blocked'
  | 'timeout'
  | 'bad_request'
  | 'unreadable_image'
  | 'network'
  | 'unknown';

const BATCH_FATAL_CODES: ReadonlySet<GeminiErrorCode> = new Set([
  'invalid_key',
  'permission_denied',
  'region_unavailable',
  'model_unavailable',
  'quota'
]);

export interface GeminiErrorMeta {
  status?: number;
  detail?: string;
  model?: string;
  timeoutMs?: number;
  retryAfterMs?: number;
  daily?: boolean;
}

export class GeminiError extends Error {
  readonly code: GeminiErrorCode;
  readonly status?: number;
  readonly detail?: string;
  readonly model?: string;
  readonly timeoutMs?: number;
  readonly retryAfterMs?: number;
  readonly daily?: boolean;

  constructor(code: GeminiErrorCode, meta: GeminiErrorMeta = {}) {
    super(code);
    this.name = 'GeminiError';
    this.code = code;
    this.status = meta.status;
    this.detail = meta.detail;
    this.model = meta.model;
    this.timeoutMs = meta.timeoutMs;
    this.retryAfterMs = meta.retryAfterMs;
    this.daily = meta.daily;
  }
}

export function isGeminiError(err: unknown): err is GeminiError {
  return err instanceof GeminiError;
}

export function isBatchFatal(err: unknown): boolean {
  return isGeminiError(err) && BATCH_FATAL_CODES.has(err.code);
}

export function redactSecret(text: string, secret: string): string {
  if (!text || !secret) return text;
  return text.split(secret).join('[REDACTED]');
}

export function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}
