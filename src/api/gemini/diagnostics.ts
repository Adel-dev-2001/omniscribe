import { APP_VERSION } from '../../lib/version';
import type { GeminiError } from './errors';
import { redactSecret } from './errors';

const KEY_LIKE_PATTERN = /\bAIza[0-9A-Za-z_-]{16,}\b/g;

export interface FormatDiagnosticsOptions {
  error: GeminiError;
  secret?: string;
  timestamp?: string;
}

export function formatDiagnostics({
  error,
  secret = '',
  timestamp = new Date().toISOString()
}: FormatDiagnosticsOptions): string {
  const rawMessage = error.detail || 'none';
  const lines = [
    `OmniScribe version: ${APP_VERSION}`,
    `Timestamp: ${timestamp}`,
    `Error code: ${error.code}`,
    `HTTP status: ${error.status ?? 'none'}`,
    `Model: ${error.model ?? 'none'}`,
    `Message: ${rawMessage}`
  ];

  const redacted = redactSecret(lines.join('\n'), secret.trim());
  return redacted.replace(KEY_LIKE_PATTERN, '[REDACTED]');
}
