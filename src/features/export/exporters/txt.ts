import type { ExportConfig, ProcessedImage, SupportedLanguage } from '../../../types';
import { isExportableImage } from '../../../lib/images';
import { computeAggregateStats } from '../../../lib/textAnalysis';
import { APP_VERSION } from '../../../lib/version';
import { formatLocalizedDateTime, formatLocalizedNumber, translations } from '../../../i18n';
import { safeFileSlug, triggerDownload } from '../download';

export function exportSingleImageAsTxt(image: ProcessedImage, customText?: string): void {
  const textToExport = customText !== undefined ? customText : image.extractedText;
  const baseName = safeFileSlug(image.name.replace(/\.[^/.]+$/, ''));
  const blob = new Blob([textToExport || ''], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${baseName}_extracted.txt`);
}

export function generateMergedPlainText(
  images: ProcessedImage[],
  config: ExportConfig,
  language: SupportedLanguage = 'en'
): string {
  const t = translations[language];
  const exportable = images.filter(isExportableImage);
  const now = formatLocalizedDateTime(new Date(), language);
  const title = (config.documentTitle?.trim() || t.defaultDocumentTitle).replace(/[\r\n]+/g, ' ');
  const generatedLine = t.exportGeneratedWith.replace('{version}', APP_VERSION);

  let output = '';
  output += '================================================================================\n';
  output += `  ${title}\n`;
  output += `  ${generatedLine}\n`;
  output += '================================================================================\n';
  if (config.authorName?.trim()) {
    output += `${t.exportAuthorLabel}: ${config.authorName.trim()}\n`;
  }
  output += `${t.exportDateLabel}: ${now}\n`;
  output += `${t.exportTotalImagesLabel}: ${formatLocalizedNumber(exportable.length, language)}\n`;

  if (config.includeStats) {
    const { totalChars, totalWords, totalEmojis } = computeAggregateStats(exportable);
    output += `${t.exportBatchStatsLabel}: ${formatLocalizedNumber(totalWords, language)} ${t.wordsLabel} | ${formatLocalizedNumber(totalChars, language)} ${t.charsLabel} | ${formatLocalizedNumber(totalEmojis, language)} ${t.emojisLabel}\n`;
  }
  output += '================================================================================\n\n';

  exportable.forEach((img, index) => {
    output += '--------------------------------------------------------------------------------\n';
    output += `[${t.exportImageLabel} ${index + 1}/${exportable.length}] - ${img.name}\n`;

    if (config.includeMetadata) {
      const sizeKB = (img.size / 1024).toFixed(1);
      const timeSec = ((img.stats?.processingTimeMs || 0) / 1000).toFixed(2);
      const modelPart = img.modelUsed ? ` | ${t.exportModelLabel}: ${img.modelUsed}` : '';
      const processedPart = t.exportProcessedInLabel.replace('{seconds}', timeSec);
      output += `${t.exportFileDetailsLabel}: ${img.mimeType} | ${sizeKB} ${t.unitKb} | ${processedPart}${modelPart}\n`;
      if (config.includeStats && img.stats) {
        output += `${t.exportMetricsLabel}: ${formatLocalizedNumber(img.stats.wordCount, language)} ${t.wordsLabel} | ${formatLocalizedNumber(img.stats.charCount, language)} ${t.charsLabel} | ${formatLocalizedNumber(img.stats.emojiCount, language)} ${t.emojisLabel}\n`;
      }
    }
    output +=
      '--------------------------------------------------------------------------------\n\n';
    output += img.extractedText ? img.extractedText.trim() : t.exportNoTextPlaceholder;
    output += '\n\n\n';
  });

  output += '================================================================================\n';
  output += `  ${t.exportEndOfDocument}\n`;
  output += '================================================================================\n';
  return output;
}
