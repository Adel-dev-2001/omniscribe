import { describe, it, expect } from 'vitest';
import {
  chooseRenderScale,
  computePdfChunkCount,
  MAX_CANVAS_HEIGHT_PX,
  MAX_CANVAS_PIXELS
} from './render';

describe('PDF canvas scaling and chunking', () => {
  it('uses 2x scale when height and area fit within limits', () => {
    expect(chooseRenderScale(794, 1500)).toEqual({ scale: 2, downscaled: false });
  });

  it('downscales when canvas pixel area exceeds MAX_CANVAS_PIXELS', () => {
    const result = chooseRenderScale(794, 6000);
    expect(result.downscaled).toBe(true);
    expect(result.scale).toBeLessThanOrEqual(1.5);
    expect(794 * 6000 * result.scale * result.scale).toBeLessThanOrEqual(MAX_CANVAS_PIXELS);
  });

  it('bounds both height and pixel area for very tall documents', () => {
    const result = chooseRenderScale(794, 18000);
    expect(result.downscaled).toBe(true);
    expect(18000 * result.scale).toBeLessThanOrEqual(MAX_CANVAS_HEIGHT_PX);
    expect(794 * 18000 * result.scale * result.scale).toBeLessThanOrEqual(MAX_CANVAS_PIXELS);
  });

  it('splits multi-image documents when 1.5x area exceeds MAX_CANVAS_PIXELS', () => {
    expect(computePdfChunkCount(794, 4000, 5)).toBe(1);
    expect(computePdfChunkCount(794, 10000, 5)).toBeGreaterThan(1);
    expect(computePdfChunkCount(794, 10000, 1)).toBe(1);
  });
});
