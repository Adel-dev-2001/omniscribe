import type { ExportConfig, ProcessedImage } from '../../../../types';
import { isExportableImage } from '../../../../lib/images';
import { formatLocalizedDate, formatLocalizedNumber, translations } from '../../../../i18n';
import { safeFileSlug } from '../../download';
import {
  buildConsolidatedPdfContent,
  buildSinglePdfContent,
  createPdfPrintContainer,
  PDF_CONTAINER_WIDTH_PX
} from './layout';
import { computePdfChunkCount, saveHtmlElementAsPdf } from './render';
import type { ExportResult, PdfExportOptions } from './render';

export type { ExportResult, PdfExportOptions } from './render';

export async function exportSingleImageAsPdf(
  image: ProcessedImage,
  customText?: string,
  options?: PdfExportOptions
): Promise<ExportResult> {
  const language = options?.language ?? 'en';
  const t = translations[language];
  const textToRender =
    (customText !== undefined ? customText : image.extractedText) || t.exportNoTextPlaceholder;
  const dateLabel = formatLocalizedDate(new Date(), language);
  const baseName = safeFileSlug(image.name.replace(/\.[^/.]+$/, ''));

  const container = createPdfPrintContainer(language);
  buildSinglePdfContent({ container, image, textToRender, dateLabel, language });
  document.body.appendChild(container);

  try {
    return await saveHtmlElementAsPdf(container, `${baseName}_extracted.pdf`, options);
  } finally {
    document.body.removeChild(container);
  }
}

export async function exportConsolidatedPdf(
  images: ProcessedImage[],
  config: ExportConfig,
  options?: PdfExportOptions
): Promise<ExportResult> {
  const language = options?.language ?? 'en';
  const t = translations[language];
  const exportable = images.filter(isExportableImage);
  const fileDate = new Date().toISOString().slice(0, 10);
  const displayDate = formatLocalizedDate(new Date(), language);
  const baseName = safeFileSlug(config.documentTitle);

  const container = createPdfPrintContainer(language);
  buildConsolidatedPdfContent({
    container,
    subset: exportable,
    summaryImages: exportable,
    totalCount: exportable.length,
    startIndex: 0,
    config,
    dateLabel: displayDate,
    includeSummary: true,
    language
  });
  document.body.appendChild(container);

  try {
    const measuredWidth = Math.max(container.offsetWidth, PDF_CONTAINER_WIDTH_PX);
    const measuredHeight = Math.max(container.scrollHeight, container.offsetHeight, 1);
    const partCount = computePdfChunkCount(measuredWidth, measuredHeight, exportable.length);

    if (partCount === 1) {
      return await saveHtmlElementAsPdf(container, `${baseName}_${fileDate}.pdf`, options);
    }

    const chunkSize = Math.max(1, Math.ceil(exportable.length / partCount));
    let exportedParts = 0;

    for (let part = 0, offset = 0; offset < exportable.length; part++, offset += chunkSize) {
      buildConsolidatedPdfContent({
        container,
        subset: exportable.slice(offset, offset + chunkSize),
        summaryImages: exportable,
        totalCount: exportable.length,
        startIndex: offset,
        config,
        dateLabel: displayDate,
        includeSummary: part === 0,
        language
      });
      await saveHtmlElementAsPdf(container, `${baseName}_${fileDate}_part${part + 1}.pdf`, options);
      exportedParts++;
    }

    const splitTemplate = options?.splitWarningTemplate || t.pdfSplitWarning;
    return {
      warning: splitTemplate.replace('{count}', formatLocalizedNumber(exportedParts, language))
    };
  } finally {
    document.body.removeChild(container);
  }
}
