// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCopyToClipboard } from './useCopyToClipboard';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('useCopyToClipboard', () => {
  it('sets copied status and resets after timeout', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText }
    });

    const { result } = renderHook(() => useCopyToClipboard(1500));

    let copied = false;
    await act(async () => {
      copied = await result.current.copy('hello', 'card-1');
    });

    expect(copied).toBe(true);
    expect(writeText).toHaveBeenCalledWith('hello');
    expect(result.current.status).toBe('copied');
    expect(result.current.copiedKey).toBe('card-1');

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(result.current.status).toBe('idle');
    expect(result.current.copiedKey).toBeNull();
  });

  it('sets failed status when clipboard writeText rejects', async () => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('Permission denied')) }
    });

    const { result } = renderHook(() => useCopyToClipboard(1000));

    let copied = true;
    await act(async () => {
      copied = await result.current.copy('secret', 'card-2');
    });

    expect(copied).toBe(false);
    expect(result.current.status).toBe('failed');
    expect(result.current.copiedKey).toBe('card-2');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.status).toBe('idle');
  });

  it('sets failed status when clipboard API is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined
    });

    const { result } = renderHook(() => useCopyToClipboard(1000));

    let copied = true;
    await act(async () => {
      copied = await result.current.copy('text');
    });

    expect(copied).toBe(false);
    expect(result.current.status).toBe('failed');
  });
});
