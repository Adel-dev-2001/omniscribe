import { DEMO_SAMPLES } from './samples';
import type { DemoSampleDefinition } from './samples';

const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 340;
const PADDING_X = 56;
const MIN_FONT_SIZE_PX = 24;
const MAX_FONT_SIZE_PX = 36;

export class DemoSampleRenderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DemoSampleRenderError';
  }
}

export function fitFontSize(
  measure: (fontSize: number, text: string) => number,
  lines: readonly string[],
  maxWidth: number
): number {
  for (let size = MAX_FONT_SIZE_PX; size >= MIN_FONT_SIZE_PX; size--) {
    if (lines.every((line) => measure(size, line) <= maxWidth)) {
      return size;
    }
  }
  return MIN_FONT_SIZE_PX;
}

function fontForSample(sample: DemoSampleDefinition, fontSize: number): string {
  return sample.direction === 'rtl'
    ? `600 ${fontSize}px "Cairo", "Inter", sans-serif`
    : `600 ${fontSize}px "Inter", sans-serif`;
}

async function ensureSampleFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts?.load) return;
  // Wait for self-hosted fonts before drawing so canvas samples match the UI typography.
  await Promise.all([
    document.fonts.load(`600 ${MAX_FONT_SIZE_PX}px "Inter"`),
    document.fonts.load(`600 ${MAX_FONT_SIZE_PX}px "Cairo"`)
  ]).catch(() => []);
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  if (typeof canvas.toBlob !== 'function') {
    return Promise.reject(new DemoSampleRenderError('Canvas toBlob is unavailable'));
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new DemoSampleRenderError('Canvas toBlob returned null'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

async function renderOneSample(sample: DemoSampleDefinition): Promise<File> {
  if (typeof document === 'undefined') {
    throw new DemoSampleRenderError('Document is unavailable');
  }

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new DemoSampleRenderError('2D canvas context is unavailable');
  }

  try {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#0f172a';
    ctx.textBaseline = 'middle';
    ctx.direction = sample.direction === 'rtl' ? 'rtl' : 'ltr';
    ctx.textAlign = sample.direction === 'rtl' ? 'right' : 'left';

    const lines = sample.text.split('\n');
    const maxWidth = CANVAS_WIDTH - PADDING_X * 2;
    const fontSize = fitFontSize(
      (size, line) => {
        ctx.font = fontForSample(sample, size);
        return ctx.measureText(line).width;
      },
      lines,
      maxWidth
    );
    ctx.font = fontForSample(sample, fontSize);

    const lineHeight = Math.round(fontSize * 1.75);
    const blockHeight = (lines.length - 1) * lineHeight;
    const startY = (CANVAS_HEIGHT - blockHeight) / 2;
    const x = sample.direction === 'rtl' ? CANVAS_WIDTH - PADDING_X : PADDING_X;

    lines.forEach((line, index) => {
      ctx.fillText(line, x, startY + index * lineHeight);
    });

    const blob = await canvasToPngBlob(canvas);
    return new File([blob], sample.fileName, { type: 'image/png' });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function renderSampleImages(): Promise<File[]> {
  await ensureSampleFonts();
  const files: File[] = [];
  for (const sample of DEMO_SAMPLES) {
    files.push(await renderOneSample(sample));
  }
  return files;
}
