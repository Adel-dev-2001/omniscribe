// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { AppSettings, ProcessedImage } from '../../types';
import { GeminiError } from '../../api/gemini/errors';
import { GEMINI_MODEL_ID } from '../../api/gemini/model';
import { extractTextAndEmojisFromImage } from '../../api/gemini/client';
import { translations } from '../../i18n';
import { applyExtractionFailure } from './applyOutcome';
import { useBatchProcessor } from './useBatchProcessor';

vi.mock('../../api/gemini/client', () => ({
  extractTextAndEmojisFromImage: vi.fn()
}));

vi.mock('../upload/validation', () => ({
  isSupportedImageFile: vi.fn(() => true),
  readFileAsDataUrl: vi.fn(async () => 'data:image/png;base64,AA=='),
  optimizeImageForOcr: vi.fn(async () => ({
    dataUrl: 'data:image/jpeg;base64,AA==',
    mimeType: 'image/jpeg'
  }))
}));

const BASE_SETTINGS: AppSettings = {
  apiKey: 'valid-test-api-key-12345678',
  rememberKey: false,
  language: 'en',
  darkMode: true,
  preserveFormatting: true,
  extractEmojis: true
};

function makeImage(id: string): ProcessedImage {
  return {
    id,
    file: new File(['x'], `${id}.png`, { type: 'image/png' }),
    name: `${id}.png`,
    size: 100,
    previewUrl: `blob:${id}`,
    mimeType: 'image/png',
    status: 'idle',
    extractedText: '',
    timestamp: 1700000000000
  };
}

function makeOkResult(text: string) {
  return { text, modelUsed: GEMINI_MODEL_ID, truncated: false };
}

beforeEach(() => {
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn(() => 'blob:mock'),
    revokeObjectURL: vi.fn()
  });
});

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('applyExtractionFailure', () => {
  it('marks fatal outcome without calling env.onProblem directly', () => {
    const patchImage = vi.fn();
    const onProblem = vi.fn();
    const err = new GeminiError('quota', { status: 429, retryAfterMs: 30_000, daily: false });

    const outcome = applyExtractionFailure({
      imgId: 'img-1',
      err,
      elapsedMs: 120,
      env: { t: translations.en, patchImage, onProblem, onMissingKey: vi.fn() }
    });

    expect(outcome).toEqual({ ok: false, fatal: true, error: err });
    expect(onProblem).not.toHaveBeenCalled();
  });
});

describe('useBatchProcessor', () => {
  it('waits on per-minute 429 with RetryInfo 30s, retries the same image, and completes the batch', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.useFakeTimers();
    try {
      const extractMock = vi.mocked(extractTextAndEmojisFromImage);
      extractMock
        .mockResolvedValueOnce(makeOkResult('One'))
        .mockRejectedValueOnce(
          new GeminiError('quota', { status: 429, retryAfterMs: 30_000, daily: false })
        )
        .mockResolvedValueOnce(makeOkResult('Two'))
        .mockResolvedValueOnce(makeOkResult('Three'));

      const { result } = renderHook(() =>
        useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
      );

      act(() => {
        result.current.handleAddImages([
          makeImage('img-1'),
          makeImage('img-2'),
          makeImage('img-3')
        ]);
      });

      let batchPromise: Promise<void> | undefined;
      act(() => {
        batchPromise = result.current.handleExtractAll();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });

      expect(result.current.problem).toBeNull();
      expect(result.current.waitingSeconds).toBe(31);
      expect(result.current.images[1].status).toBe('queued');

      await act(async () => {
        await vi.advanceTimersByTimeAsync(32_000);
        await batchPromise;
      });

      expect(extractMock).toHaveBeenCalledTimes(4);
      expect(result.current.problem).toBeNull();
      expect(result.current.waitingSeconds).toBeNull();
      expect(result.current.images.map((i) => i.status)).toEqual([
        'completed',
        'completed',
        'completed'
      ]);
      expect(result.current.images.map((i) => i.extractedText)).toEqual(['One', 'Two', 'Three']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('cancels the rate-limit countdown via Stop without retrying and resets remaining images to idle', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.useFakeTimers();
    try {
      const extractMock = vi.mocked(extractTextAndEmojisFromImage);
      extractMock
        .mockResolvedValueOnce(makeOkResult('One'))
        .mockRejectedValueOnce(
          new GeminiError('quota', { status: 429, retryAfterMs: 30_000, daily: false })
        );

      const { result } = renderHook(() =>
        useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
      );

      act(() => {
        result.current.handleAddImages([
          makeImage('img-1'),
          makeImage('img-2'),
          makeImage('img-3')
        ]);
      });

      let batchPromise: Promise<void> | undefined;
      act(() => {
        batchPromise = result.current.handleExtractAll();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });
      expect(result.current.waitingSeconds).toBe(31);

      await act(async () => {
        result.current.handleStopBatch();
        await batchPromise;
      });

      expect(extractMock).toHaveBeenCalledTimes(2);
      expect(result.current.problem).toBeNull();
      expect(result.current.waitingSeconds).toBeNull();
      expect(result.current.images.map((i) => i.status)).toEqual(['completed', 'idle', 'idle']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops immediately on daily 429 with a quota problem and resets remaining images to idle', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    const extractMock = vi.mocked(extractTextAndEmojisFromImage);
    extractMock.mockRejectedValueOnce(
      new GeminiError('quota', { status: 429, daily: true, retryAfterMs: 10_000 })
    );

    const onMissingApiKey = vi.fn();
    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey })
    );

    act(() => {
      result.current.handleAddImages([makeImage('img-1'), makeImage('img-2'), makeImage('img-3')]);
    });

    await act(async () => {
      await result.current.handleExtractAll();
    });

    expect(extractMock).toHaveBeenCalledTimes(1);
    expect(result.current.problem?.error.code).toBe('quota');
    expect(result.current.problem?.error.daily).toBe(true);
    expect(onMissingApiKey).not.toHaveBeenCalled();
    expect(result.current.images.map((i) => i.status)).toEqual(['error', 'idle', 'idle']);
  });

  it('stops immediately on 429 with delay above 65s and preserves retryAfterMs in the problem', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    const extractMock = vi.mocked(extractTextAndEmojisFromImage);
    extractMock.mockRejectedValueOnce(
      new GeminiError('quota', { status: 429, retryAfterMs: 90_000, daily: false })
    );

    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
    );

    act(() => {
      result.current.handleAddImages([makeImage('img-1'), makeImage('img-2')]);
    });

    await act(async () => {
      await result.current.handleExtractAll();
    });

    expect(extractMock).toHaveBeenCalledTimes(1);
    expect(result.current.problem?.error.code).toBe('quota');
    expect(result.current.problem?.error.retryAfterMs).toBe(90_000);
    expect(result.current.images.map((i) => i.status)).toEqual(['error', 'idle']);
  });

  it('checks the 65s cap without the 1s margin and waits 66s for a 65s RetryInfo delay', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.useFakeTimers();
    try {
      const extractMock = vi.mocked(extractTextAndEmojisFromImage);
      extractMock
        .mockRejectedValueOnce(
          new GeminiError('quota', { status: 429, retryAfterMs: 65_000, daily: false })
        )
        .mockResolvedValueOnce(makeOkResult('Boundary ok'));

      const { result } = renderHook(() =>
        useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
      );

      act(() => {
        result.current.handleAddImages([makeImage('img-1')]);
      });

      let batchPromise: Promise<void> | undefined;
      act(() => {
        batchPromise = result.current.handleExtractAll();
      });

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(result.current.waitingSeconds).toBe(66);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(67_000);
        await batchPromise;
      });

      expect(extractMock).toHaveBeenCalledTimes(2);
      expect(result.current.problem).toBeNull();
      expect(result.current.images[0].status).toBe('completed');
    } finally {
      vi.useRealTimers();
    }
  });

  it('waits 61s (60s default + 1s margin) and retries once when a per-minute 429 includes no RetryInfo', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.useFakeTimers();
    try {
      const extractMock = vi.mocked(extractTextAndEmojisFromImage);
      extractMock
        .mockRejectedValueOnce(new GeminiError('quota', { status: 429, daily: false }))
        .mockResolvedValueOnce(makeOkResult('Recovered'));

      const { result } = renderHook(() =>
        useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
      );

      act(() => {
        result.current.handleAddImages([makeImage('img-1')]);
      });

      let batchPromise: Promise<void> | undefined;
      act(() => {
        batchPromise = result.current.handleExtractAll();
      });

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(result.current.waitingSeconds).toBe(61);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(62_000);
        await batchPromise;
      });

      expect(extractMock).toHaveBeenCalledTimes(2);
      expect(result.current.problem).toBeNull();
      expect(result.current.images[0].status).toBe('completed');
      expect(result.current.images[0].extractedText).toBe('Recovered');
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops the batch instead of attempting a sixth rate-limit wait', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.useFakeTimers();
    try {
      const extractMock = vi.mocked(extractTextAndEmojisFromImage);
      const shortQuota = new GeminiError('quota', {
        status: 429,
        retryAfterMs: 2_000,
        daily: false
      });
      extractMock
        .mockRejectedValueOnce(shortQuota)
        .mockRejectedValueOnce(shortQuota)
        .mockRejectedValueOnce(shortQuota)
        .mockRejectedValueOnce(shortQuota)
        .mockRejectedValueOnce(shortQuota)
        .mockRejectedValueOnce(shortQuota);

      const { result } = renderHook(() =>
        useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
      );

      act(() => {
        result.current.handleAddImages([makeImage('img-1'), makeImage('img-2')]);
      });

      let batchPromise: Promise<void> | undefined;
      act(() => {
        batchPromise = result.current.handleExtractAll();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(20_000);
        await batchPromise;
      });

      expect(extractMock).toHaveBeenCalledTimes(6);
      expect(result.current.problem?.error.code).toBe('quota');
      expect(result.current.waitingSeconds).toBeNull();
      expect(result.current.images.map((i) => i.status)).toEqual(['error', 'idle']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('sets problem on handleExtractSingle quota without auto-waiting', async () => {
    const extractMock = vi.mocked(extractTextAndEmojisFromImage);
    extractMock.mockRejectedValueOnce(
      new GeminiError('quota', { status: 429, retryAfterMs: 10_000, daily: false })
    );

    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
    );

    act(() => {
      result.current.handleAddImages([makeImage('img-1')]);
    });

    await act(async () => {
      const ok = await result.current.handleExtractSingle('img-1');
      expect(ok).toBe(false);
    });

    expect(extractMock).toHaveBeenCalledTimes(1);
    expect(result.current.waitingSeconds).toBeNull();
    expect(result.current.problem?.error.code).toBe('quota');
    expect(result.current.images[0].status).toBe('error');
  });

  it('stops batch on model_unavailable (HTTP 404) and resets remaining images to idle', async () => {
    const extractMock = vi.mocked(extractTextAndEmojisFromImage);
    extractMock.mockRejectedValueOnce(
      new GeminiError('model_unavailable', { status: 404, model: GEMINI_MODEL_ID })
    );

    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
    );

    act(() => {
      result.current.handleAddImages([makeImage('img-1'), makeImage('img-2')]);
    });

    await act(async () => {
      await result.current.handleExtractAll();
    });

    expect(extractMock).toHaveBeenCalledTimes(1);
    expect(result.current.problem?.error.code).toBe('model_unavailable');
    expect(result.current.images.map((i) => i.status)).toEqual(['error', 'idle']);
  });

  it('stops batch on invalid_key and sets problem without opening settings automatically', async () => {
    const extractMock = vi.mocked(extractTextAndEmojisFromImage);
    extractMock.mockRejectedValueOnce(new GeminiError('invalid_key', { status: 401 }));

    const onMissingApiKey = vi.fn();
    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey })
    );

    act(() => {
      result.current.handleAddImages([makeImage('img-1'), makeImage('img-2')]);
    });

    await act(async () => {
      await result.current.handleExtractAll();
    });

    expect(extractMock).toHaveBeenCalledTimes(1);
    expect(result.current.problem?.error.code).toBe('invalid_key');
    expect(onMissingApiKey).not.toHaveBeenCalled();
    expect(result.current.images.map((i) => i.status)).toEqual(['error', 'idle']);
  });

  it('stops batch on region_unavailable without opening settings', async () => {
    const extractMock = vi.mocked(extractTextAndEmojisFromImage);
    extractMock.mockRejectedValueOnce(new GeminiError('region_unavailable', { status: 400 }));

    const onMissingApiKey = vi.fn();
    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey })
    );

    act(() => {
      result.current.handleAddImages([makeImage('img-1'), makeImage('img-2')]);
    });

    await act(async () => {
      await result.current.handleExtractAll();
    });

    expect(extractMock).toHaveBeenCalledTimes(1);
    expect(result.current.problem?.error.code).toBe('region_unavailable');
    expect(onMissingApiKey).not.toHaveBeenCalled();
    expect(result.current.images.map((i) => i.status)).toEqual(['error', 'idle']);
  });

  it('continues batch after isolated non-fatal errors including a single network failure', async () => {
    const extractMock = vi.mocked(extractTextAndEmojisFromImage);
    extractMock
      .mockRejectedValueOnce(new GeminiError('no_text'))
      .mockRejectedValueOnce(new GeminiError('timeout', { timeoutMs: 60000 }))
      .mockRejectedValueOnce(new GeminiError('bad_request', { status: 400 }))
      .mockRejectedValueOnce(new GeminiError('network'))
      .mockResolvedValueOnce(makeOkResult('Done'));

    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
    );

    act(() => {
      result.current.handleAddImages([
        makeImage('img-1'),
        makeImage('img-2'),
        makeImage('img-3'),
        makeImage('img-4'),
        makeImage('img-5')
      ]);
    });

    await act(async () => {
      await result.current.handleExtractAll();
    });

    expect(extractMock).toHaveBeenCalledTimes(5);
    expect(result.current.problem).toBeNull();
    expect(result.current.images.map((i) => i.status)).toEqual([
      'warning',
      'error',
      'error',
      'error',
      'completed'
    ]);
  });

  it('stops batch after two consecutive network or timeout failures and sets problem', async () => {
    const extractMock = vi.mocked(extractTextAndEmojisFromImage);
    extractMock
      .mockRejectedValueOnce(new GeminiError('network'))
      .mockRejectedValueOnce(new GeminiError('timeout', { timeoutMs: 60000 }));

    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
    );

    act(() => {
      result.current.handleAddImages([makeImage('img-1'), makeImage('img-2'), makeImage('img-3')]);
    });

    await act(async () => {
      await result.current.handleExtractAll();
    });

    expect(extractMock).toHaveBeenCalledTimes(2);
    expect(result.current.problem?.error.code).toBe('timeout');
    expect(result.current.images.map((i) => i.status)).toEqual(['error', 'error', 'idle']);
  });

  it('aborts in-flight single extraction when the image is removed', async () => {
    let markStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      markStarted = resolve;
    });
    let capturedSignal: AbortSignal | undefined;
    const extractMock = vi.mocked(extractTextAndEmojisFromImage);
    extractMock.mockImplementationOnce(
      ({ signal }) =>
        new Promise((_resolve, reject) => {
          capturedSignal = signal;
          markStarted();
          signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError'))
          );
        })
    );

    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
    );

    act(() => {
      result.current.handleAddImages([makeImage('img-1')]);
    });

    let pending: Promise<boolean> | undefined;
    act(() => {
      pending = result.current.handleExtractSingle('img-1');
    });

    await started;

    await act(async () => {
      result.current.handleRemoveImage('img-1');
      await pending;
    });

    expect(capturedSignal?.aborted).toBe(true);
    expect(result.current.images).toHaveLength(0);
    expect(result.current.isProcessingSingle).toBe(false);
  });

  it('caps queue size across rapid consecutive adds and revokes overflow URLs', () => {
    const revokeSpy = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: vi.fn(), revokeObjectURL: revokeSpy });

    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
    );

    const firstBatch = Array.from({ length: 15 }, (_, i) => makeImage(`a-${i}`));
    const secondBatch = Array.from({ length: 10 }, (_, i) => makeImage(`b-${i}`));

    act(() => {
      result.current.handleAddImages(firstBatch);
      result.current.handleAddImages(secondBatch);
    });

    expect(result.current.images).toHaveLength(20);
    expect(revokeSpy).toHaveBeenCalledTimes(5);
  });

  it('starts only one batch when handleExtractAll is called twice synchronously', async () => {
    let releaseFirst!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    const extractMock = vi.mocked(extractTextAndEmojisFromImage);
    extractMock.mockImplementationOnce(async () => {
      await gate;
      return makeOkResult('First');
    });

    const { result } = renderHook(() =>
      useBatchProcessor({ settings: BASE_SETTINGS, onMissingApiKey: vi.fn() })
    );

    act(() => {
      result.current.handleAddImages([makeImage('img-1')]);
    });

    let p1: Promise<void> | undefined;
    let p2: Promise<void> | undefined;
    act(() => {
      p1 = result.current.handleExtractAll();
      p2 = result.current.handleExtractAll();
    });

    await act(async () => {
      releaseFirst();
      await Promise.all([p1, p2]);
    });

    expect(extractMock).toHaveBeenCalledTimes(1);
    expect(extractMock.mock.calls[0][0]).not.toHaveProperty('file');
    expect(result.current.images[0].status).toBe('completed');
  });
});
