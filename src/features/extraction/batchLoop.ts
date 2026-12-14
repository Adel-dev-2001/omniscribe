import type { AppSettings, ProcessedImage } from '../../types';
import { isPlausibleApiKey } from '../../api/gemini/apiKey';
import { extractTextAndEmojisFromImage } from '../../api/gemini/client';
import type { ExtractImageOptions, ExtractImageResult } from '../../api/gemini/client';
import type { GeminiError } from '../../api/gemini/errors';
import { extractDemoResult } from '../demo/demoExtractor';
import { optimizeImageForOcr, readFileAsDataUrl } from '../upload/validation';
import { applyExtractionFailure, applyExtractionResult, markMissingApiKey } from './applyOutcome';
import type { ExtractionEnv, ExtractionOutcome } from './applyOutcome';

const BATCH_DELAY_MS = 50;
export const DEFAULT_RATE_LIMIT_WAIT_MS = 60_000;
export const RATE_LIMIT_WAIT_MARGIN_MS = 1000;
export const MAX_WAIT_MS = 65_000;
export const MAX_WAITS_PER_BATCH = 5;
const WAIT_TICK_MS = 1000;
const MAX_CONSECUTIVE_NETWORK_FAILURES = 2;

export type ExtractImageFn = (options: ExtractImageOptions) => Promise<ExtractImageResult>;

export interface DemoExtractionInput {
  file: File;
  signal?: AbortSignal;
}

export type DemoExtractImageFn = (input: DemoExtractionInput) => Promise<ExtractImageResult>;

const defaultDemoExtract: DemoExtractImageFn = async ({ file }) => extractDemoResult(file);

export function markImagesQueued(prev: ProcessedImage[], targetIds: Set<string>): ProcessedImage[] {
  return prev.map((img) =>
    targetIds.has(img.id)
      ? { ...img, status: 'queued', errorMsg: undefined, errorDetail: undefined }
      : img
  );
}

export function resetQueuedImages(prev: ProcessedImage[]): ProcessedImage[] {
  return prev.map((img) => (img.status === 'queued' ? { ...img, status: 'idle' } : img));
}

export async function prepareImage(
  file: File,
  signal?: AbortSignal
): Promise<{ dataUrl: string; mimeType: string }> {
  const rawDataUrl = await readFileAsDataUrl(file);
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const optimized = await optimizeImageForOcr(rawDataUrl);
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  return optimized;
}

export function abortableDelay(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted || ms <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function waitWithCountdown(
  totalMs: number,
  signal: AbortSignal,
  onWaitTick: (seconds: number | null) => void
): Promise<void> {
  let remaining = totalMs;
  try {
    while (remaining > 0 && !signal.aborted) {
      onWaitTick(Math.max(1, Math.ceil(remaining / 1000)));
      const step = Math.min(WAIT_TICK_MS, remaining);
      await abortableDelay(step, signal);
      remaining -= step;
    }
  } finally {
    onWaitTick(null);
  }
}

async function runLiveExtraction(
  image: ProcessedImage,
  settings: AppSettings,
  extractImage: ExtractImageFn,
  signal?: AbortSignal
): Promise<ExtractImageResult> {
  const optimized = await prepareImage(image.file, signal);
  return extractImage({
    apiKey: settings.apiKey,
    imageBase64: optimized.dataUrl,
    mimeType: optimized.mimeType,
    preserveFormatting: settings.preserveFormatting,
    extractEmojis: settings.extractEmojis,
    signal
  });
}

async function runDemoExtraction(
  image: ProcessedImage,
  extractDemoImage: DemoExtractImageFn,
  signal?: AbortSignal
): Promise<ExtractImageResult> {
  return extractDemoImage({ file: image.file, signal });
}

export interface ExecuteExtractionOptions {
  image: ProcessedImage;
  settings: AppSettings;
  signal?: AbortSignal;
  env: ExtractionEnv;
  extractImage?: ExtractImageFn;
  extractDemoImage?: DemoExtractImageFn;
  isDemo?: boolean;
}

export async function executeImageExtraction({
  image,
  settings,
  signal,
  env,
  extractImage = extractTextAndEmojisFromImage,
  extractDemoImage = defaultDemoExtract,
  isDemo = false
}: ExecuteExtractionOptions): Promise<ExtractionOutcome> {
  if (!isDemo && !isPlausibleApiKey(settings.apiKey)) {
    markMissingApiKey(image.id, env);
    return { ok: false, fatal: true };
  }

  env.patchImage(image.id, {
    status: 'processing',
    errorMsg: undefined,
    errorDetail: undefined,
    truncated: false
  });

  const startTime = performance.now();
  try {
    const result = isDemo
      ? await runDemoExtraction(image, extractDemoImage, signal)
      : await runLiveExtraction(image, settings, extractImage, signal);

    return applyExtractionResult({
      imgId: image.id,
      result,
      elapsedMs: Math.round(performance.now() - startTime),
      env
    });
  } catch (err: unknown) {
    return applyExtractionFailure({
      imgId: image.id,
      err,
      signal,
      elapsedMs: Math.round(performance.now() - startTime),
      env
    });
  }
}

export function runImageById({
  imgId,
  images,
  ...rest
}: Omit<ExecuteExtractionOptions, 'image'> & {
  imgId: string;
  images: ProcessedImage[];
}): Promise<ExtractionOutcome> {
  const image = images.find((i) => i.id === imgId);
  if (!image || rest.signal?.aborted) return Promise.resolve({ ok: false, fatal: false });
  return executeImageExtraction({ image, ...rest });
}

function isNetworkOrTimeoutError(outcome: ExtractionOutcome): boolean {
  const code = outcome.error?.code;
  return !outcome.ok && (code === 'network' || code === 'timeout');
}

function getRetryableQuotaDelayMs(error: GeminiError, waitCount: number): number | null {
  if (error.code !== 'quota' || error.daily === true || waitCount >= MAX_WAITS_PER_BATCH) {
    return null;
  }
  const delayMs =
    typeof error.retryAfterMs === 'number' && error.retryAfterMs > 0
      ? error.retryAfterMs
      : DEFAULT_RATE_LIMIT_WAIT_MS;
  return delayMs <= MAX_WAIT_MS ? delayMs + RATE_LIMIT_WAIT_MARGIN_MS : null;
}

// Cap bounded waits to recover from short per-minute rate limits without losing the current image.
export async function runBatchLoop({
  targets,
  signal,
  getEnv,
  runOne,
  onWaitTick
}: {
  targets: ProcessedImage[];
  signal: AbortSignal;
  getEnv: () => ExtractionEnv;
  runOne: (id: string, signal: AbortSignal) => Promise<ExtractionOutcome>;
  onWaitTick: (seconds: number | null) => void;
}): Promise<void> {
  let consecutiveNetworkErrors = 0;
  let waitCount = 0;
  let index = 0;

  while (index < targets.length) {
    if (signal.aborted) break;
    const img = targets[index];
    const outcome = await runOne(img.id, signal);

    if (outcome.error?.code === 'quota') {
      consecutiveNetworkErrors = 0;
      const delayMs = getRetryableQuotaDelayMs(outcome.error, waitCount);
      if (delayMs !== null) {
        waitCount++;
        getEnv().patchImage(img.id, {
          status: 'queued',
          errorMsg: undefined,
          errorDetail: undefined
        });
        await waitWithCountdown(delayMs, signal, onWaitTick);
        if (signal.aborted) break;
        continue;
      }
      getEnv().onProblem(outcome.error);
      break;
    }

    if (isNetworkOrTimeoutError(outcome) && outcome.error) {
      consecutiveNetworkErrors++;
      if (consecutiveNetworkErrors >= MAX_CONSECUTIVE_NETWORK_FAILURES) {
        getEnv().onProblem(outcome.error);
        break;
      }
    } else {
      consecutiveNetworkErrors = 0;
    }

    if (outcome.fatal) {
      if (outcome.error) getEnv().onProblem(outcome.error);
      break;
    }
    if (signal.aborted) break;

    index++;
    await abortableDelay(BATCH_DELAY_MS, signal);
  }
}
