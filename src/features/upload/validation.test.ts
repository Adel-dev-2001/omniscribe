import { describe, it, expect, vi, afterEach } from 'vitest';
import { GeminiError } from '../../api/gemini/errors';
import { isSupportedImageFile, optimizeImageForOcr } from './validation';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Image MIME validation and preparation', () => {
  it('accepts supported raster formats and rejects SVG and non-image files', () => {
    expect(isSupportedImageFile(new File(['x'], 'a.png', { type: 'image/png' }))).toBe(true);
    expect(isSupportedImageFile(new File(['x'], 'a.jpg', { type: 'image/jpeg' }))).toBe(true);
    expect(isSupportedImageFile(new File(['x'], 'a.webp', { type: 'image/webp' }))).toBe(true);
    expect(isSupportedImageFile(new File(['x'], 'a.bmp', { type: 'image/bmp' }))).toBe(true);
    expect(isSupportedImageFile(new File(['x'], 'a.gif', { type: 'image/gif' }))).toBe(true);

    expect(isSupportedImageFile(new File(['<svg/>'], 'v.svg', { type: 'image/svg+xml' }))).toBe(
      false
    );
    expect(isSupportedImageFile(new File(['x'], 'doc.pdf', { type: 'application/pdf' }))).toBe(
      false
    );
    expect(isSupportedImageFile(new File(['x'], 'unknown', { type: '' }))).toBe(false);
  });

  it('rejects with unreadable_image when decoding fails', async () => {
    class FailingImage {
      onerror: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onerror?.());
      }
    }
    vi.stubGlobal('Image', FailingImage);

    await expect(optimizeImageForOcr('data:image/bmp;base64,AA==')).rejects.toSatisfy(
      (err: unknown) => err instanceof GeminiError && err.code === 'unreadable_image'
    );
  });

  it('returns dataUrl and image/jpeg mimeType when decoding succeeds', async () => {
    class LoadedImage {
      width = 400;
      height = 200;
      onload: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    const ctx = {
      fillStyle: '',
      imageSmoothingEnabled: false,
      imageSmoothingQuality: 'low',
      fillRect: vi.fn(),
      drawImage: vi.fn()
    };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ctx),
      toDataURL: vi.fn(() => 'data:image/jpeg;base64,OK==')
    };
    vi.stubGlobal('Image', LoadedImage);
    vi.stubGlobal('document', { createElement: vi.fn(() => canvas) });

    const res = await optimizeImageForOcr('data:image/png;base64,AA==');
    expect(res).toEqual({ dataUrl: 'data:image/jpeg;base64,OK==', mimeType: 'image/jpeg' });
  });
});
