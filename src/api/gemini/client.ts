import type {
  GoogleApiErrorBody,
  GoogleGenerateContentPart,
  GoogleGenerateContentResponse
} from '../../types';
import { isPlausibleApiKey } from './apiKey';
import { GeminiError, isAbortError, redactSecret } from './errors';
import { GEMINI_MODEL_ID } from './model';
import { buildOcrPrompt } from './prompt';

export const API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

// Thinking tokens count against maxOutputTokens, so keep headroom for dense pages.
export const MAX_OUTPUT_TOKENS = 16384;
export const REQUEST_TIMEOUT_MS = 60000;
export const SERVER_ERROR_RETRY_DELAY_MS = 2000;

const RETRYABLE_SERVER_STATUSES = new Set([500, 502, 503, 504]);

const BLOCK_FINISH_REASONS = new Set([
  'SAFETY',
  'RECITATION',
  'PROHIBITED_CONTENT',
  'BLOCKLIST',
  'SPII',
  'IMAGE_SAFETY'
]);

export interface ExtractImageOptions {
  apiKey: string;
  imageBase64: string;
  mimeType: string;
  preserveFormatting?: boolean;
  extractEmojis?: boolean;
  signal?: AbortSignal;
}

export interface ExtractImageResult {
  text: string;
  modelUsed: string;
  truncated: boolean;
}

export interface RequestBodyOptions {
  prompt: string;
  imageBase64: string;
  mimeType: string;
  generationConfig: Record<string, unknown>;
  useSystemInstruction: boolean;
}

interface GenerationStrategy {
  generationConfig: Record<string, unknown>;
  useSystemInstruction: boolean;
}

export interface FetchWithTimeoutOptions {
  url: string;
  init: RequestInit;
  timeoutMs: number;
  signal?: AbortSignal;
}

export interface ClassifyHttpErrorOptions {
  status: number;
  body: GoogleApiErrorBody;
  statusText: string;
  secret: string;
  model?: string;
}

interface RequestGenerateOptions {
  apiKey: string;
  model: string;
  body: Record<string, unknown>;
  signal?: AbortSignal;
}

function hasApiKeyInvalidReason(body: GoogleApiErrorBody, detail: string): boolean {
  const reasons = body.error?.details?.map((d) => d.reason) || [];
  if (reasons.includes('API_KEY_INVALID')) return true;
  return detail.includes('API_KEY_INVALID') || detail.toLowerCase().includes('api key not valid');
}

function parseRetryDelayMs(retryDelay: unknown): number | undefined {
  if (typeof retryDelay !== 'string') return undefined;
  const match = retryDelay.trim().match(/^(\d+(?:\.\d+)?)s$/i);
  if (!match) return undefined;
  const ms = Math.ceil(Number.parseFloat(match[1]) * 1000);
  return Number.isFinite(ms) && ms > 0 ? ms : undefined;
}

function parseQuotaMeta(body: GoogleApiErrorBody): { retryAfterMs?: number; daily: boolean } {
  const details = body.error?.details || [];
  let retryAfterMs: number | undefined;
  let daily = false;

  for (const detail of details) {
    const parsedDelay = parseRetryDelayMs(detail.retryDelay);
    if (parsedDelay !== undefined && retryAfterMs === undefined) {
      retryAfterMs = parsedDelay;
    }
    for (const violation of detail.violations || []) {
      const id = violation.quotaId || '';
      const metric = violation.quotaMetric || '';
      if (/perday/i.test(id) || /perday/i.test(metric)) {
        daily = true;
      }
    }
  }

  return { retryAfterMs, daily };
}

export function toNetworkError(err: unknown, secret: string, model?: string): GeminiError {
  const rawDetail = err instanceof Error ? err.message : '';
  return new GeminiError('network', {
    detail: redactSecret(rawDetail, secret) || undefined,
    model
  });
}

function isRegionUnavailable(body: GoogleApiErrorBody, detail: string): boolean {
  if (body.error?.status === 'FAILED_PRECONDITION') return true;
  return /location is not supported|not available in your country/i.test(detail);
}

export function classifyHttpError({
  status,
  body,
  statusText,
  secret,
  model
}: ClassifyHttpErrorOptions): GeminiError {
  const detail = redactSecret(body.error?.message || statusText || '', secret) || undefined;
  if (status === 401 || (status === 400 && hasApiKeyInvalidReason(body, detail || ''))) {
    return new GeminiError('invalid_key', { status, detail, model });
  }
  if (status === 403) return new GeminiError('permission_denied', { status, detail, model });
  if (status === 404) return new GeminiError('model_unavailable', { status, detail, model });
  if (status === 429) {
    const { retryAfterMs, daily } = parseQuotaMeta(body);
    return new GeminiError('quota', { status, detail, model, retryAfterMs, daily });
  }
  if (status === 400 && isRegionUnavailable(body, detail || '')) {
    return new GeminiError('region_unavailable', { status, detail, model });
  }
  if (status === 400) return new GeminiError('bad_request', { status, detail, model });
  return new GeminiError('unknown', { status, detail, model });
}

export async function fetchWithTimeout({
  url,
  init,
  timeoutMs,
  signal
}: FetchWithTimeoutOptions): Promise<Response> {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const controller = new AbortController();
  let didTimeout = false;
  const timeoutId = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err: unknown) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    if (didTimeout || isAbortError(err)) {
      throw new GeminiError('timeout', { timeoutMs });
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

export function buildStrategies(): GenerationStrategy[] {
  // Gemini 3.x model: omit sampling parameters (temperature, topP) per Google's guidance.
  const baseConfig: Record<string, unknown> = {
    maxOutputTokens: MAX_OUTPUT_TOKENS
  };

  return [
    {
      generationConfig: { ...baseConfig, thinkingConfig: { thinkingLevel: 'low' } },
      useSystemInstruction: true
    },
    { generationConfig: baseConfig, useSystemInstruction: true },
    { generationConfig: baseConfig, useSystemInstruction: false }
  ];
}

export function buildRequestBody({
  prompt,
  imageBase64,
  mimeType,
  generationConfig,
  useSystemInstruction
}: RequestBodyOptions): Record<string, unknown> {
  const rawBase64 = imageBase64.replace(/^data:[^;]+;base64,/i, '');
  const cleanMimeType = mimeType || 'image/jpeg';
  const userText = useSystemInstruction
    ? 'Transcribe all visible content from the attached image verbatim.'
    : prompt;

  return {
    ...(useSystemInstruction ? { systemInstruction: { parts: [{ text: prompt }] } } : {}),
    contents: [
      {
        role: 'user',
        parts: [{ inlineData: { mimeType: cleanMimeType, data: rawBase64 } }, { text: userText }]
      }
    ],
    generationConfig
  };
}

export function parseGenerateResponse(
  resJson: GoogleGenerateContentResponse,
  model?: string
): { text: string; truncated: boolean } {
  const candidateChoice = resJson.candidates?.[0];
  const parts: GoogleGenerateContentPart[] = candidateChoice?.content?.parts || [];
  const finishReason = candidateChoice?.finishReason;

  const text = parts
    .filter(
      (p): p is { text: string; thought?: boolean } => typeof p.text === 'string' && !p.thought
    )
    .map((p) => p.text)
    .join('')
    .trim();

  if (text) {
    return { text, truncated: finishReason === 'MAX_TOKENS' };
  }

  if (resJson.promptFeedback?.blockReason) {
    throw new GeminiError('blocked', { detail: resJson.promptFeedback.blockReason, model });
  }
  if (finishReason === 'MAX_TOKENS') {
    throw new GeminiError('truncated', { detail: finishReason, model });
  }
  if (finishReason && finishReason !== 'STOP') {
    const code = BLOCK_FINISH_REASONS.has(finishReason) ? 'blocked' : 'unknown';
    throw new GeminiError(code, { detail: finishReason, model });
  }
  throw new GeminiError('no_text', { model });
}

async function requestGenerate({
  apiKey,
  model,
  body,
  signal
}: RequestGenerateOptions): Promise<GoogleGenerateContentResponse> {
  const url = `${API_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`;
  let response: Response;

  try {
    response = await fetchWithTimeout({
      url,
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body)
      },
      timeoutMs: REQUEST_TIMEOUT_MS,
      signal
    });
  } catch (err: unknown) {
    if (isAbortError(err)) throw err;
    if (err instanceof GeminiError) {
      throw new GeminiError(err.code, {
        status: err.status,
        detail: err.detail,
        model,
        timeoutMs: err.timeoutMs
      });
    }
    throw toNetworkError(err, apiKey, model);
  }

  if (!response.ok) {
    const errJson = (await response.json().catch(() => ({}))) as GoogleGenerateContentResponse;
    throw classifyHttpError({
      status: response.status,
      body: errJson,
      statusText: response.statusText,
      secret: apiKey,
      model
    });
  }

  return (await response.json()) as GoogleGenerateContentResponse;
}

function waitBeforeRetry(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function requestGenerateWithRetry(
  options: RequestGenerateOptions
): Promise<GoogleGenerateContentResponse> {
  try {
    return await requestGenerate(options);
  } catch (err: unknown) {
    if (
      err instanceof GeminiError &&
      err.status !== undefined &&
      RETRYABLE_SERVER_STATUSES.has(err.status)
    ) {
      await waitBeforeRetry(SERVER_ERROR_RETRY_DELAY_MS, options.signal);
      return requestGenerate(options);
    }
    throw err;
  }
}

export async function extractTextAndEmojisFromImage(
  options: ExtractImageOptions
): Promise<ExtractImageResult> {
  const cleanKey = options.apiKey.trim();
  if (!isPlausibleApiKey(cleanKey)) {
    throw new GeminiError('invalid_key', { model: GEMINI_MODEL_ID });
  }
  if (options.signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const prompt = buildOcrPrompt({
    preserveFormatting: options.preserveFormatting,
    extractEmojis: options.extractEmojis
  });
  const strategies = buildStrategies();
  let lastError: GeminiError | null = null;

  for (let idx = 0; idx < strategies.length; idx++) {
    const strategy = strategies[idx];
    const isLastStrategy = idx === strategies.length - 1;
    const body = buildRequestBody({
      prompt,
      imageBase64: options.imageBase64,
      mimeType: options.mimeType,
      generationConfig: strategy.generationConfig,
      useSystemInstruction: strategy.useSystemInstruction
    });

    try {
      const resJson = await requestGenerateWithRetry({
        apiKey: cleanKey,
        model: GEMINI_MODEL_ID,
        body,
        signal: options.signal
      });
      const parsed = parseGenerateResponse(resJson, GEMINI_MODEL_ID);
      return { ...parsed, modelUsed: GEMINI_MODEL_ID };
    } catch (err: unknown) {
      if (isAbortError(err)) throw err;
      const geminiErr =
        err instanceof GeminiError ? err : new GeminiError('unknown', { model: GEMINI_MODEL_ID });
      if (geminiErr.code === 'bad_request' && !isLastStrategy) {
        lastError = geminiErr;
        continue;
      }
      throw geminiErr;
    }
  }

  throw lastError || new GeminiError('unknown', { model: GEMINI_MODEL_ID });
}
