import type { ExportConfig, ProcessedImage } from '../../types';
import { safeFileSlug, triggerDownload } from './download';
import { generateMergedPlainText } from './exporters/txt';
import { generateMergedMarkdown } from './exporters/markdown';
import { generateMergedJSON } from './exporters/json';
import { exportConsolidatedPdf } from './exporters/pdf';
import type { ExportResult, PdfExportOptions } from './exporters/pdf';

export async function exportExtractedData(
  images: ProcessedImage[],
  config: ExportConfig,
  options?: PdfExportOptions
): Promise<ExportResult> {
  const language = options?.language ?? 'en';
  const timestamp = new Date().toISOString().slice(0, 10);
  const baseName = safeFileSlug(config.documentTitle);

  switch (config.format) {
    case 'txt': {
      const content = generateMergedPlainText(images, config, language);
      triggerDownload(
        new Blob([content], { type: 'text/plain;charset=utf-8' }),
        `${baseName}_${timestamp}.txt`
      );
      return {};
    }
    case 'md': {
      const content = generateMergedMarkdown(images, config, language);
      triggerDownload(
        new Blob([content], { type: 'text/markdown;charset=utf-8' }),
        `${baseName}_${timestamp}.md`
      );
      return {};
    }
    case 'json': {
      const content = generateMergedJSON(images, config);
      triggerDownload(
        new Blob([content], { type: 'application/json;charset=utf-8' }),
        `${baseName}_${timestamp}.json`
      );
      return {};
    }
    case 'pdf':
      return exportConsolidatedPdf(images, config, options);
    default: {
      const exhaustiveCheck: never = config.format;
      throw new Error(`Unsupported export format: ${String(exhaustiveCheck)}`);
    }
  }
}
