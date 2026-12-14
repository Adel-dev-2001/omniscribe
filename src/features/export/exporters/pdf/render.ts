import type { SupportedLanguage } from '../../../../types';
import { translations } from '../../../../i18n';
import { planPageBreaks } from './pagination';
import type { PdfBlockRange } from './pagination';
import { PDF_CONTAINER_WIDTH_PX } from './layout';

// Mobile Safari caps HTML5 canvas backing stores near 16.7M pixels and ~16k px per axis.
export const MAX_CANVAS_HEIGHT_PX = 16000;
export const MAX_CANVAS_PIXELS = 16_000_000;
export const PDF_JPEG_QUALITY = 0.92;

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const DEFAULT_SCALE = 2;
const REDUCED_SCALE = 1.5;

export interface PdfExportOptions {
  language?: SupportedLanguage;
  errorMessage?: string;
  scaleWarningMessage?: string;
  splitWarningTemplate?: string;
}

export interface ExportResult {
  warning?: string;
}

export function chooseRenderScale(
  widthPx: number,
  heightPx: number
): { scale: number; downscaled: boolean } {
  const safeW = Math.max(widthPx, 1);
  const safeH = Math.max(heightPx, 1);

  if (
    safeH * DEFAULT_SCALE <= MAX_CANVAS_HEIGHT_PX &&
    safeW * safeH * DEFAULT_SCALE * DEFAULT_SCALE <= MAX_CANVAS_PIXELS
  ) {
    return { scale: DEFAULT_SCALE, downscaled: false };
  }

  const maxByHeight = MAX_CANVAS_HEIGHT_PX / safeH;
  const maxByArea = Math.sqrt(MAX_CANVAS_PIXELS / (safeW * safeH));
  const bounded = Math.min(REDUCED_SCALE, maxByHeight, maxByArea);
  const scale = Math.max(0.5, Math.floor(bounded * 100) / 100);
  return { scale, downscaled: true };
}

export function computePdfChunkCount(widthPx: number, heightPx: number, itemCount: number): number {
  if (itemCount <= 1) return 1;
  const safeW = Math.max(widthPx, 1);
  const safeH = Math.max(heightPx, 1);
  const heightAtReduced = safeH * REDUCED_SCALE;
  const pixelsAtReduced = safeW * safeH * REDUCED_SCALE * REDUCED_SCALE;

  if (heightAtReduced <= MAX_CANVAS_HEIGHT_PX && pixelsAtReduced <= MAX_CANVAS_PIXELS) {
    return 1;
  }

  const partsByHeight = Math.ceil(heightAtReduced / (MAX_CANVAS_HEIGHT_PX * 0.875));
  const partsByArea = Math.ceil(pixelsAtReduced / (MAX_CANVAS_PIXELS * 0.875));
  return Math.max(partsByHeight, partsByArea);
}

async function ensurePdfFontsLoaded(): Promise<void> {
  if (!document.fonts) return;
  try {
    await Promise.all([document.fonts.load('16px Cairo'), document.fonts.load('16px Inter')]);
    await document.fonts.ready;
  } catch {
    // Fall back to system fonts when webfont loading fails.
  }
}

function measureBlockRanges(element: HTMLElement, scaleRatio: number): PdfBlockRange[] {
  const containerTop = element.getBoundingClientRect().top;
  return Array.from(element.querySelectorAll<HTMLElement>('[data-pdf-block="true"]'))
    .map((node) => {
      const rect = node.getBoundingClientRect();
      return {
        topPx: Math.round(Math.max(0, rect.top - containerTop) * scaleRatio),
        bottomPx: Math.round(Math.max(0, rect.bottom - containerTop) * scaleRatio),
        ...(node.dataset.pdfKeepWithNext === 'true' ? { keepWithNext: true } : {})
      };
    })
    .filter((b) => b.bottomPx > b.topPx)
    .sort((a, b) => a.topPx - b.topPx);
}

function drawCanvasSlice(
  source: HTMLCanvasElement,
  startPx: number,
  sliceHeightPx: number
): string | null {
  const pageCanvas = document.createElement('canvas');
  pageCanvas.width = source.width;
  pageCanvas.height = sliceHeightPx;
  const ctx = pageCanvas.getContext('2d');

  try {
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
    ctx.drawImage(
      source,
      0,
      startPx,
      source.width,
      sliceHeightPx,
      0,
      0,
      source.width,
      sliceHeightPx
    );
    return pageCanvas.toDataURL('image/jpeg', PDF_JPEG_QUALITY);
  } finally {
    pageCanvas.width = 0;
    pageCanvas.height = 0;
  }
}

export async function saveHtmlElementAsPdf(
  element: HTMLElement,
  filename: string,
  options?: PdfExportOptions
): Promise<ExportResult> {
  const language = options?.language ?? 'en';
  const t = translations[language];

  try {
    await ensurePdfFontsLoaded();
    const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
      import('jspdf'),
      import('html2canvas')
    ]);

    const elementWidth = Math.max(element.offsetWidth, PDF_CONTAINER_WIDTH_PX);
    const elementHeight = Math.max(element.scrollHeight, element.offsetHeight, 1);
    const { scale, downscaled } = chooseRenderScale(elementWidth, elementHeight);
    const warning = downscaled ? options?.scaleWarningMessage || t.pdfScaleWarning : undefined;

    const canvas = await html2canvas(element, {
      scale,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: 1200
    });

    try {
      const scaleRatio = element.offsetWidth > 0 ? canvas.width / element.offsetWidth : scale;
      const blockRanges = measureBlockRanges(element, scaleRatio);
      const pageHeightPx = Math.floor((canvas.width * A4_HEIGHT_MM) / A4_WIDTH_MM);
      const slices = planPageBreaks(blockRanges, pageHeightPx, canvas.height);

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      slices.forEach((slice, index) => {
        if (index > 0) pdf.addPage();
        const sliceHeightPx = slice.endPx - slice.startPx;
        const imgData = drawCanvasSlice(canvas, slice.startPx, sliceHeightPx);
        if (!imgData) return;
        const sliceHeightMm = (sliceHeightPx * A4_WIDTH_MM) / canvas.width;
        pdf.addImage(imgData, 'JPEG', 0, 0, A4_WIDTH_MM, sliceHeightMm, undefined, 'FAST');
      });

      pdf.save(filename);
      return { warning };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  } catch (err: unknown) {
    const fallback = err instanceof Error ? err.message : t.exportFailWarning;
    throw new Error(options?.errorMessage || fallback, { cause: err });
  }
}
