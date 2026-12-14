import { describe, it, expect, vi, afterEach } from 'vitest';
import type { GoogleGenerateContentResponse } from '../../types';
import {
  buildRequestBody,
  buildStrategies,
  extractTextAndEmojisFromImage,
  MAX_OUTPUT_TOKENS,
  parseGenerateResponse,
  REQUEST_TIMEOUT_MS,
  SERVER_ERROR_RETRY_DELAY_MS
} from './client';
import { GeminiError } from './errors';
import { GEMINI_MODEL_ID } from './model';

const FIXTURE_KEY = 'fixture-api-key-1234567890';

const BASE_EXTRACT = {
  apiKey: FIXTURE_KEY,
  imageBase64: 'data:image/jpeg;base64,AA==',
  mimeType: 'image/jpeg'
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('buildStrategies', () => {
  it('omits sampling parameters (temperature, topP) and sends lowercase thinkingLevel on Gemini 3.x', () => {
    const strategies = buildStrategies();

    expect(strategies).toHaveLength(3);
    expect(strategies[0].generationConfig.temperature).toBeUndefined();
    expect(strategies[0].generationConfig.topP).toBeUndefined();
    expect(strategies[0].generationConfig.thinkingConfig).toEqual({ thinkingLevel: 'low' });
    expect(strategies[0].generationConfig.maxOutputTokens).toBe(MAX_OUTPUT_TOKENS);
    expect(strategies[1].generationConfig.thinkingConfig).toBeUndefined();
    expect(strategies[1].generationConfig.topP).toBeUndefined();
    expect(strategies[2].useSystemInstruction).toBe(false);
  });
});

describe('buildRequestBody', () => {
  it('places image inlineData before text part', () => {
    const body = buildRequestBody({
      prompt: 'Extract text',
      imageBase64: 'data:image/png;base64,AA==',
      mimeType: 'image/png',
      generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
      useSystemInstruction: true
    });
    const parts = (body.contents as Array<{ parts: Array<Record<string, unknown>> }>)[0].parts;

    expect(parts[0]).toEqual({ inlineData: { mimeType: 'image/png', data: 'AA==' } });
    expect(parts[1]).toHaveProperty('text');
  });

  it('includes systemInstruction when enabled', () => {
    const body = buildRequestBody({
      prompt: 'Extract text',
      imageBase64: 'data:image/png;base64,AA==',
      mimeType: 'image/png',
      generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
      useSystemInstruction: true
    });

    expect(body.systemInstruction).toEqual({ parts: [{ text: 'Extract text' }] });
  });

  it('inlines prompt into user text when systemInstruction is disabled', () => {
    const body = buildRequestBody({
      prompt: 'Extract text',
      imageBase64: 'data:image/png;base64,AA==',
      mimeType: 'image/png',
      generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
      useSystemInstruction: false
    });
    const parts = (body.contents as Array<{ parts: Array<Record<string, unknown>> }>)[0].parts;

    expect(body.systemInstruction).toBeUndefined();
    expect(parts[1]).toEqual({ text: 'Extract text' });
  });
});

describe('parseGenerateResponse', () => {
  const successCases: Array<{
    name: string;
    response: GoogleGenerateContentResponse;
    expected: { text: string; truncated: boolean };
  }> = [
    {
      name: 'returns text with truncated=false on STOP',
      response: {
        candidates: [{ finishReason: 'STOP', content: { parts: [{ text: ' Hello ' }] } }]
      },
      expected: { text: 'Hello', truncated: false }
    },
    {
      name: 'returns text with truncated=true on MAX_TOKENS',
      response: {
        candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: 'Partial' }] } }]
      },
      expected: { text: 'Partial', truncated: true }
    },
    {
      name: 'skips thought parts when concatenating text',
      response: {
        candidates: [
          {
            finishReason: 'STOP',
            content: { parts: [{ text: 'reasoning', thought: true }, { text: 'Final' }] }
          }
        ]
      },
      expected: { text: 'Final', truncated: false }
    }
  ];

  it.each(successCases)('$name', ({ response, expected }) => {
    expect(parseGenerateResponse(response, GEMINI_MODEL_ID)).toEqual(expected);
  });

  const errorCases: Array<{
    name: string;
    response: GoogleGenerateContentResponse;
    code: string;
  }> = [
    {
      name: 'throws truncated on empty MAX_TOKENS',
      response: {
        candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '' }] } }]
      },
      code: 'truncated'
    },
    {
      name: 'throws blocked on promptFeedback blockReason',
      response: { promptFeedback: { blockReason: 'SAFETY' } },
      code: 'blocked'
    },
    {
      name: 'throws blocked on SAFETY finishReason',
      response: { candidates: [{ finishReason: 'SAFETY', content: { parts: [] } }] },
      code: 'blocked'
    },
    {
      name: 'throws no_text on empty STOP response',
      response: {
        candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '   ' }] } }]
      },
      code: 'no_text'
    }
  ];

  it.each(errorCases)('$name', ({ response, code }) => {
    expect(() => parseGenerateResponse(response, GEMINI_MODEL_ID)).toThrow(GeminiError);
    try {
      parseGenerateResponse(response, GEMINI_MODEL_ID);
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(GeminiError);
      expect((err as GeminiError).code).toBe(code);
    }
  });
});

describe('extractTextAndEmojisFromImage', () => {
  it('calls the single fixed model with no temperature, thinkingLevel low, and image before text', async () => {
    const urls: string[] = [];
    const seenBodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        urls.push(String(input));
        seenBodies.push(JSON.parse(String(init?.body || '{}')));
        return new Response(
          JSON.stringify({
            candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'OK' }] } }]
          }),
          { status: 200 }
        );
      })
    );

    const res = await extractTextAndEmojisFromImage(BASE_EXTRACT);
    expect(res).toEqual({ text: 'OK', modelUsed: GEMINI_MODEL_ID, truncated: false });
    expect(urls).toEqual([
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL_ID}:generateContent`
    ]);
    const cfg = seenBodies[0].generationConfig as Record<string, unknown>;
    const parts = (seenBodies[0].contents as Array<{ parts: Array<Record<string, unknown>> }>)[0]
      .parts;
    expect(cfg.temperature).toBeUndefined();
    expect(cfg.topP).toBeUndefined();
    expect(cfg.thinkingConfig).toEqual({ thinkingLevel: 'low' });
    expect(parts[0]).toHaveProperty('inlineData');
    expect(parts[1]).toHaveProperty('text');
  });

  it('stops immediately on HTTP 401', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        calls++;
        return new Response(JSON.stringify({ error: { message: 'Unauthorized' } }), {
          status: 401
        });
      })
    );

    await expect(extractTextAndEmojisFromImage(BASE_EXTRACT)).rejects.toSatisfy(
      (err: unknown) => err instanceof GeminiError && err.code === 'invalid_key'
    );
    expect(calls).toBe(1);
  });

  it('stops on HTTP 403 and redacts the API key', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        calls++;
        return new Response(
          JSON.stringify({ error: { message: `Referrer blocked for ${FIXTURE_KEY}` } }),
          { status: 403 }
        );
      })
    );

    await expect(extractTextAndEmojisFromImage(BASE_EXTRACT)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof GeminiError &&
        err.code === 'permission_denied' &&
        !String(err.detail).includes(FIXTURE_KEY)
    );
    expect(calls).toBe(1);
  });

  it('throws model_unavailable on HTTP 404 without retries', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        calls++;
        return new Response(JSON.stringify({ error: { message: 'Model not found' } }), {
          status: 404
        });
      })
    );

    await expect(extractTextAndEmojisFromImage(BASE_EXTRACT)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof GeminiError &&
        err.code === 'model_unavailable' &&
        err.status === 404 &&
        err.model === GEMINI_MODEL_ID
    );
    expect(calls).toBe(1);
  });

  it('classifies daily 429 from QuotaFailure violation fixture', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: {
                message: 'Quota exceeded',
                details: [
                  {
                    '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
                    violations: [{ quotaId: 'GenerateRequestsPerDayPerProject' }]
                  }
                ]
              }
            }),
            { status: 429 }
          )
      )
    );

    await expect(extractTextAndEmojisFromImage(BASE_EXTRACT)).rejects.toSatisfy(
      (err: unknown) => err instanceof GeminiError && err.code === 'quota' && err.daily === true
    );
  });

  it('classifies per-minute 429 and parses RetryInfo delay fixture', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: {
                message: 'Per minute quota exceeded',
                details: [
                  {
                    '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
                    violations: [{ quotaId: 'GenerateRequestsPerMinutePerProject' }]
                  },
                  {
                    '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                    retryDelay: '36s'
                  }
                ]
              }
            }),
            { status: 429 }
          )
      )
    );

    await expect(extractTextAndEmojisFromImage(BASE_EXTRACT)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof GeminiError &&
        err.code === 'quota' &&
        err.daily === false &&
        err.retryAfterMs === 36000
    );
  });

  it('retries up to 3 strategies on HTTP 400 for the single model', async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        urls.push(String(input));
        return new Response(JSON.stringify({ error: { message: 'Bad image' } }), { status: 400 });
      })
    );

    await expect(
      extractTextAndEmojisFromImage({
        ...BASE_EXTRACT,
        imageBase64: 'data:image/jpeg;base64,bad'
      })
    ).rejects.toSatisfy((err: unknown) => err instanceof GeminiError && err.code === 'bad_request');

    expect(urls).toHaveLength(3);
    expect(urls.every((u) => u.includes(`${GEMINI_MODEL_ID}:`))).toBe(true);
  });

  it('recovers from HTTP 400 when thinkingConfig is unsupported', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        calls++;
        const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
        if (body.generationConfig?.thinkingConfig) {
          return new Response(
            JSON.stringify({ error: { message: 'Thinking level low is not supported' } }),
            { status: 400 }
          );
        }
        return new Response(
          JSON.stringify({
            candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'Plain ok' }] } }]
          }),
          { status: 200 }
        );
      })
    );

    const recovered = await extractTextAndEmojisFromImage(BASE_EXTRACT);
    expect(calls).toBe(2);
    expect(recovered.text).toBe('Plain ok');
  });

  it('aborts before fetch when external signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    await expect(
      extractTextAndEmojisFromImage({
        ...BASE_EXTRACT,
        signal: controller.signal
      })
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('throws timeout with timeoutMs when request aborts without external signal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('Aborted', 'AbortError');
      })
    );

    await expect(extractTextAndEmojisFromImage(BASE_EXTRACT)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof GeminiError && err.code === 'timeout' && err.timeoutMs === REQUEST_TIMEOUT_MS
    );
  });

  it('returns truncated=true on MAX_TOKENS with non-empty text', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              candidates: [
                { finishReason: 'MAX_TOKENS', content: { parts: [{ text: 'Cut off line' }] } }
              ]
            }),
            { status: 200 }
          )
      )
    );

    const res = await extractTextAndEmojisFromImage(BASE_EXTRACT);
    expect(res).toEqual({
      text: 'Cut off line',
      modelUsed: GEMINI_MODEL_ID,
      truncated: true
    });
  });

  it('throws no_text on empty STOP response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '  ' }] } }]
            }),
            { status: 200 }
          )
      )
    );

    await expect(extractTextAndEmojisFromImage(BASE_EXTRACT)).rejects.toSatisfy(
      (err: unknown) => err instanceof GeminiError && err.code === 'no_text'
    );
  });

  it('stops immediately on network errors and redacts the API key', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        calls++;
        throw new TypeError(`Network down for ${FIXTURE_KEY}`);
      })
    );

    await expect(extractTextAndEmojisFromImage(BASE_EXTRACT)).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof GeminiError &&
        err.code === 'network' &&
        !String(err.detail).includes(FIXTURE_KEY)
    );
    expect(calls).toBe(1);
  });

  // Fixtures based on Google's documented error structure, not captured from a live call.
  it.each([
    {
      name: 'FAILED_PRECONDITION status',
      body: { error: { status: 'FAILED_PRECONDITION', message: 'Precondition check failed.' } }
    },
    {
      name: 'location is not supported message',
      body: { error: { message: 'User location is not supported for the API use.' } }
    },
    {
      name: 'not available in your country message',
      body: { error: { message: 'Gemini API is not available in your country.' } }
    }
  ])('stops after one request with region_unavailable for $name', async ({ body }) => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        calls++;
        return new Response(JSON.stringify(body), { status: 400 });
      })
    );

    await expect(extractTextAndEmojisFromImage(BASE_EXTRACT)).rejects.toSatisfy(
      (err: unknown) => err instanceof GeminiError && err.code === 'region_unavailable'
    );
    expect(calls).toBe(1);
  });

  it('retries once after 2000ms on HTTP 503 and succeeds on the second attempt', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.useFakeTimers();
    try {
      const seenBodies: string[] = [];
      const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        seenBodies.push(String(init?.body || ''));
        if (seenBodies.length === 1) {
          return new Response(
            JSON.stringify({ error: { status: 'UNAVAILABLE', message: 'Service unavailable' } }),
            { status: 503 }
          );
        }
        return new Response(
          JSON.stringify({
            candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'Recovered' }] } }]
          }),
          { status: 200 }
        );
      });
      vi.stubGlobal('fetch', fetchMock);

      const pending = extractTextAndEmojisFromImage(BASE_EXTRACT);
      await vi.advanceTimersByTimeAsync(SERVER_ERROR_RETRY_DELAY_MS - 1);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      await vi.advanceTimersByTimeAsync(1);
      const result = await pending;
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(seenBodies[0]).toBe(seenBodies[1]);
      expect(result).toEqual({
        text: 'Recovered',
        modelUsed: GEMINI_MODEL_ID,
        truncated: false
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('fails after two HTTP 503 responses without a third attempt', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.useFakeTimers();
    try {
      const fetchMock = vi.fn(
        async () =>
          new Response(
            JSON.stringify({ error: { status: 'UNAVAILABLE', message: 'Service unavailable' } }),
            { status: 503 }
          )
      );
      vi.stubGlobal('fetch', fetchMock);

      const pending = extractTextAndEmojisFromImage(BASE_EXTRACT);
      const rejection = expect(pending).rejects.toSatisfy(
        (err: unknown) => err instanceof GeminiError && err.code === 'unknown' && err.status === 503
      );

      await vi.advanceTimersByTimeAsync(SERVER_ERROR_RETRY_DELAY_MS);
      await rejection;
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not apply the 2s server-error retry to HTTP 400 responses', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.useFakeTimers();
    try {
      const seenBodies: string[] = [];
      const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        seenBodies.push(String(init?.body || ''));
        return new Response(
          JSON.stringify({ error: { status: 'INVALID_ARGUMENT', message: 'Bad request' } }),
          { status: 400 }
        );
      });
      vi.stubGlobal('fetch', fetchMock);

      await expect(extractTextAndEmojisFromImage(BASE_EXTRACT)).rejects.toSatisfy(
        (err: unknown) =>
          err instanceof GeminiError && err.code === 'bad_request' && err.status === 400
      );

      expect(vi.getTimerCount()).toBe(0);
      expect(new Set(seenBodies).size).toBe(seenBodies.length);
    } finally {
      vi.useRealTimers();
    }
  });

  it('aborts during the 2s pause after HTTP 503 without making a second request', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.useFakeTimers();
    try {
      const controller = new AbortController();
      const fetchMock = vi.fn(
        async () =>
          new Response(
            JSON.stringify({ error: { status: 'UNAVAILABLE', message: 'Service unavailable' } }),
            { status: 503 }
          )
      );
      vi.stubGlobal('fetch', fetchMock);

      const pending = extractTextAndEmojisFromImage({
        ...BASE_EXTRACT,
        signal: controller.signal
      });
      const rejection = expect(pending).rejects.toMatchObject({ name: 'AbortError' });

      await vi.advanceTimersByTimeAsync(500);
      controller.abort();
      await rejection;

      await vi.advanceTimersByTimeAsync(SERVER_ERROR_RETRY_DELAY_MS);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
