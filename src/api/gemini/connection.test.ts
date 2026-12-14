import { describe, it, expect, vi, afterEach } from 'vitest';
import { checkConnection } from './connection';
import { GEMINI_MODEL_ID } from './model';

const FIXTURE_KEY = 'fixture-api-key-1234567890';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('checkConnection', () => {
  it('marks the model available using exactly one GET models/gemini-3.5-flash-lite request', async () => {
    const requests: Array<{ url: string; method: string; key: string | null }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        requests.push({
          url: String(input),
          method: init?.method || 'GET',
          key: new Headers(init?.headers).get('x-goog-api-key')
        });
        return new Response(JSON.stringify({ name: `models/${GEMINI_MODEL_ID}` }), { status: 200 });
      })
    );

    const result = await checkConnection(FIXTURE_KEY);
    expect(result).toEqual({ available: true });
    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe('GET');
    expect(requests[0].key).toBe(FIXTURE_KEY);
    expect(requests[0].url).toBe(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL_ID}`
    );
  });

  it('returns model_unavailable when the model endpoint returns HTTP 404', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: { message: 'Model not found' } }), { status: 404 })
      )
    );

    const result = await checkConnection(FIXTURE_KEY);
    expect(result.available).toBe(false);
    expect(result.problem?.code).toBe('model_unavailable');
    expect(result.problem?.status).toBe(404);
  });

  it('returns invalid_key when Google responds with API_KEY_INVALID', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: {
                message: 'API key not valid. Please pass a valid API key.',
                details: [{ reason: 'API_KEY_INVALID' }]
              }
            }),
            { status: 400 }
          )
      )
    );

    const result = await checkConnection(FIXTURE_KEY);
    expect(result.available).toBe(false);
    expect(result.problem?.code).toBe('invalid_key');
  });

  it('returns region_unavailable on FAILED_PRECONDITION', async () => {
    // Fixture based on Google's documented error structure, not captured from a live call.
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: {
                status: 'FAILED_PRECONDITION',
                message: 'User location is not supported for the API use.'
              }
            }),
            { status: 400 }
          )
      )
    );

    const result = await checkConnection(FIXTURE_KEY);
    expect(result.available).toBe(false);
    expect(result.problem?.code).toBe('region_unavailable');
  });

  it('returns network problem and redacts the key when fetch throws', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError(`Offline for ${FIXTURE_KEY}`);
      })
    );

    const result = await checkConnection(FIXTURE_KEY);
    expect(result.available).toBe(false);
    expect(result.problem?.code).toBe('network');
    expect(result.problem?.detail).not.toContain(FIXTURE_KEY);
  });

  it('returns timeout problem when the request times out', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('Aborted', 'AbortError');
      })
    );

    const result = await checkConnection(FIXTURE_KEY);
    expect(result.available).toBe(false);
    expect(result.problem?.code).toBe('timeout');
  });
});
