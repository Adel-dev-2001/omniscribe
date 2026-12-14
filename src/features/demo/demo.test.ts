// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { AppSettings } from '../../types';
import { useBatchProcessor } from '../extraction/useBatchProcessor';
import { DEMO_MODEL_ID, extractDemoResult } from './demoExtractor';
import { fitFontSize } from './renderSampleImages';
import { DEMO_SAMPLES } from './samples';

const NO_KEY_SETTINGS: AppSettings = {
  apiKey: '',
  rememberKey: false,
  language: 'en',
  darkMode: true,
  preserveFormatting: true,
  extractEmojis: true
};

// Mock sample rendering in jsdom because jsdom has no HTML5 2D canvas implementation.
async function mockRenderDemoSamples(): Promise<File[]> {
  return DEMO_SAMPLES.map((s) => new File(['demo'], s.fileName, { type: 'image/png' }));
}

beforeEach(() => {
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn((file: File) => `blob:${file.name}`),
    revokeObjectURL: vi.fn()
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Demo samples and extractor', () => {
  it('defines en, ru, and ar samples with expected scripts and check-mark emoji', () => {
    expect(DEMO_SAMPLES.map((s) => s.id)).toEqual(['en', 'ru', 'ar']);
    for (const sample of DEMO_SAMPLES) {
      expect(sample.text).toContain('✅');
    }
    expect(DEMO_SAMPLES[0].text).toMatch(/OmniScribe extracts/);
    expect(DEMO_SAMPLES[1].text).toMatch(/[А-Яа-яЁё]/);
    expect(DEMO_SAMPLES[2].text).toMatch(/[\u0600-\u06FF]/);
    expect(DEMO_SAMPLES[2].direction).toBe('rtl');
  });

  it('returns exact sample text and DEMO_MODEL_ID for every sample file', () => {
    for (const sample of DEMO_SAMPLES) {
      const result = extractDemoResult({ name: sample.fileName });
      expect(result).toEqual({
        text: sample.text,
        truncated: false,
        modelUsed: DEMO_MODEL_ID
      });
    }
  });

  it('throws a plain Error for unknown demo file names', () => {
    expect(() => extractDemoResult({ name: 'other.png' })).toThrow('Unknown demo sample file');
  });
});

describe('fitFontSize', () => {
  const linearMeasure = (fontSize: number, text: string) => fontSize * text.length * 0.6;

  it('chooses the maximum 36px size when all lines fit within maxWidth', () => {
    expect(fitFontSize(linearMeasure, ['Short line', 'Another'], 1088)).toBe(36);
  });

  it('steps down to the largest size between 24 and 36 where every line fits', () => {
    const lines = ['Short', 'A'.repeat(60)];
    // 60 * 0.6 = 36 px per fontSize unit -> 30 * 36 = 1080 <= 1088, while 31 * 36 = 1116 > 1088
    expect(fitFontSize(linearMeasure, lines, 1088)).toBe(30);
  });

  it('clamps to the minimum 24px size when even 24px exceeds maxWidth', () => {
    expect(fitFontSize(linearMeasure, ['A'.repeat(120)], 1088)).toBe(24);
  });
});

describe('Demo mode extraction flow', () => {
  it('extracts all three samples without an API key or fetch call, and exitDemo clears the queue', async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error('fetch must not be called in demo mode');
    });
    vi.stubGlobal('fetch', fetchSpy);

    const onMissingApiKey = vi.fn();
    const { result } = renderHook(() =>
      useBatchProcessor({
        settings: NO_KEY_SETTINGS,
        onMissingApiKey,
        renderDemoSamples: mockRenderDemoSamples
      })
    );

    await act(async () => {
      const ok = await result.current.enterDemo();
      expect(ok).toBe(true);
    });

    expect(result.current.isDemo).toBe(true);
    expect(result.current.images).toHaveLength(3);

    await act(async () => {
      await result.current.handleExtractAll();
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(onMissingApiKey).not.toHaveBeenCalled();
    expect(result.current.images.map((i) => i.status)).toEqual([
      'completed',
      'completed',
      'completed'
    ]);
    expect(result.current.images.every((i) => i.modelUsed === DEMO_MODEL_ID)).toBe(true);

    act(() => {
      result.current.exitDemo();
    });

    expect(result.current.isDemo).toBe(false);
    expect(result.current.images).toHaveLength(0);
  });

  it('sets demoFailed boolean when sample rendering fails', async () => {
    const { result } = renderHook(() =>
      useBatchProcessor({
        settings: NO_KEY_SETTINGS,
        onMissingApiKey: vi.fn(),
        renderDemoSamples: async () => {
          throw new Error('No canvas');
        }
      })
    );

    await act(async () => {
      const ok = await result.current.enterDemo();
      expect(ok).toBe(false);
    });

    expect(result.current.isDemo).toBe(false);
    expect(result.current.demoFailed).toBe(true);
  });
});
