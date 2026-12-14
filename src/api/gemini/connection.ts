import type { GoogleApiErrorBody } from '../../types';
import { isPlausibleApiKey } from './apiKey';
import { API_BASE_URL, classifyHttpError, fetchWithTimeout, toNetworkError } from './client';
import { GeminiError, isAbortError } from './errors';
import { GEMINI_MODEL_ID } from './model';

export const CONNECTION_TIMEOUT_MS = 15_000;

export interface ConnectionCheckResult {
  available: boolean;
  problem?: GeminiError;
}

// Use GET models/{id} to confirm key acceptance and model visibility without consuming generation quota.
export async function checkConnection(
  apiKey: string,
  options: { signal?: AbortSignal } = {}
): Promise<ConnectionCheckResult> {
  const cleanKey = apiKey.trim();
  if (!isPlausibleApiKey(cleanKey)) {
    return {
      available: false,
      problem: new GeminiError('invalid_key', { model: GEMINI_MODEL_ID })
    };
  }

  const url = `${API_BASE_URL}/models/${encodeURIComponent(GEMINI_MODEL_ID)}`;
  let response: Response;
  try {
    response = await fetchWithTimeout({
      url,
      init: { method: 'GET', headers: { 'x-goog-api-key': cleanKey } },
      timeoutMs: CONNECTION_TIMEOUT_MS,
      signal: options.signal
    });
  } catch (err: unknown) {
    if (isAbortError(err)) throw err;
    const problem =
      err instanceof GeminiError
        ? new GeminiError(err.code, {
            status: err.status,
            detail: err.detail,
            model: GEMINI_MODEL_ID,
            timeoutMs: err.timeoutMs
          })
        : toNetworkError(err, cleanKey, GEMINI_MODEL_ID);
    return { available: false, problem };
  }

  if (response.ok) return { available: true };

  const errJson = (await response.json().catch(() => ({}))) as GoogleApiErrorBody;
  const problem = classifyHttpError({
    status: response.status,
    body: errJson,
    statusText: response.statusText,
    secret: cleanKey,
    model: GEMINI_MODEL_ID
  });
  return { available: false, problem };
}
