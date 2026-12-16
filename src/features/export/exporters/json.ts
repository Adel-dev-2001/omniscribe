import type { ExportConfig, ProcessedImage } from '../../../types';
import { isExportableImage } from '../../../lib/images';
import { computeAggregateStats } from '../../../lib/textAnalysis';
import { APP_VERSION } from '../../../lib/version';

export function generateMergedJSON(images: ProcessedImage[], config: ExportConfig): string {
  const exportable = images.filter(isExportableImage);
  const trimmedAuthor = config.authorName?.trim();
  const payload = {
    metadata: {
      title: config.documentTitle?.trim() || 'OmniScribe Extraction Report',
      ...(trimmedAuthor ? { author: trimmedAuthor } : {}),
      generatedAt: new Date().toISOString(),
      generator: `OmniScribe v${APP_VERSION}`,
      totalCount: exportable.length,
      ...(config.includeStats ? { aggregateStats: computeAggregateStats(exportable) } : {})
    },
    items: exportable.map((img, idx) => ({
      index: idx + 1,
      fileName: img.name,
      ...(config.includeMetadata
        ? { fileSize: img.size, mimeType: img.mimeType, modelUsed: img.modelUsed }
        : {}),
      truncated: Boolean(img.truncated),
      processingTimeMs: img.stats?.processingTimeMs,
      ...(config.includeStats ? { metrics: img.stats } : {}),
      extractedContent: img.extractedText
    }))
  };

  return JSON.stringify(payload, null, 2);
}
