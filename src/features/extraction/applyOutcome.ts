import type { ProcessedImage } from '../../types';
import type { ExtractImageResult } from '../../api/gemini/client';
import { isAbortError, isBatchFatal, isGeminiError } from '../../api/gemini/errors';
import type { GeminiError } from '../../api/gemini/errors';
import type { TranslationDictionary } from '../../i18n';
import { formatGeminiError } from '../../i18n';
import { analyzeExtractedText } from '../../lib/textAnalysis';

export interface ExtractionOutcome {
  ok: boolean;
  fatal: boolean;
  modelUsed?: string;
  error?: GeminiError;
}

export type PatchImageFn = (id: string, patch: Partial<ProcessedImage>) => void;

export interface ExtractionEnv {
  t: TranslationDictionary;
  patchImage: PatchImageFn;
  onProblem: (error: GeminiError) => void;
  onMissingKey: () => void;
}

export function markMissingApiKey(imgId: string, env: ExtractionEnv): void {
  env.patchImage(imgId, {
    status: 'error',
    errorMsg: env.t.missingKeyWarning,
    errorDetail: undefined
  });
  env.onMissingKey();
}

interface ApplyResultOptions {
  imgId: string;
  result: ExtractImageResult;
  elapsedMs: number;
  env: ExtractionEnv;
}

export function applyExtractionResult({
  imgId,
  result,
  elapsedMs,
  env
}: ApplyResultOptions): ExtractionOutcome {
  env.patchImage(imgId, {
    status: result.truncated ? 'warning' : 'completed',
    extractedText: result.text,
    modelUsed: result.modelUsed,
    truncated: result.truncated,
    errorMsg: result.truncated ? env.t.outputTruncatedWarning : undefined,
    errorDetail: undefined,
    stats: analyzeExtractedText(result.text, elapsedMs)
  });

  return { ok: true, fatal: false, modelUsed: result.modelUsed };
}

interface ApplyFailureOptions {
  imgId: string;
  err: unknown;
  signal?: AbortSignal;
  elapsedMs: number;
  env: ExtractionEnv;
}

export function applyExtractionFailure({
  imgId,
  err,
  signal,
  elapsedMs,
  env
}: ApplyFailureOptions): ExtractionOutcome {
  if (isAbortError(err) && signal?.aborted) {
    env.patchImage(imgId, { status: 'idle', errorMsg: undefined, errorDetail: undefined });
    return { ok: false, fatal: false };
  }

  if (isGeminiError(err) && err.code === 'no_text') {
    env.patchImage(imgId, {
      status: 'warning',
      extractedText: '',
      truncated: false,
      errorMsg: env.t.noTextFound,
      errorDetail: undefined,
      stats: analyzeExtractedText('', elapsedMs)
    });
    return { ok: false, fatal: false, error: err };
  }

  const fatal = isBatchFatal(err);
  const formatted = formatGeminiError(err, env.t);
  env.patchImage(imgId, {
    status: 'error',
    errorMsg: formatted.message,
    errorDetail: formatted.detail,
    stats: analyzeExtractedText('', elapsedMs)
  });

  return { ok: false, fatal, error: isGeminiError(err) ? err : undefined };
}
