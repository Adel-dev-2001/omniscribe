import type { ExportConfig, ProcessedImage, SupportedLanguage } from '../../../types';
import { isExportableImage } from '../../../lib/images';
import { computeAggregateStats } from '../../../lib/textAnalysis';
import { APP_VERSION } from '../../../lib/version';
import { formatLocalizedDateTime, formatLocalizedNumber, translations } from '../../../i18n';

export function generateMergedMarkdown(
  images: ProcessedImage[],
  config: ExportConfig,
  language: SupportedLanguage = 'en'
): string {
  const t = translations[language];
  const exportable = images.filter(isExportableImage);
  const now = formatLocalizedDateTime(new Date(), language);
  const title = (config.documentTitle?.trim() || t.defaultDocumentTitle).replace(/[\r\n]+/g, ' ');
  const generatedLine = t.exportGeneratedWith.replace('{version}', APP_VERSION);

  let md = `# ${title}\n\n`;
  md += `> ${generatedLine}\n\n`;
  if (config.authorName?.trim()) {
    md += `- **${t.exportAuthorLabel}:** ${config.authorName.trim()}\n`;
  }
  md += `- **${t.exportDateLabel}:** \`${now}\`\n`;
  md += `- **${t.exportTotalImagesLabel}:** \`${formatLocalizedNumber(exportable.length, language)}\`\n\n`;

  if (config.includeStats) {
    const { totalChars, totalWords, totalEmojis } = computeAggregateStats(exportable);
    md += `| ${t.exportMetricHeading} | ${t.exportCountHeading} |\n`;
    md += '| :--- | :--- |\n';
    md += `| ${t.wordsLabel} | **${formatLocalizedNumber(totalWords, language)}** |\n`;
    md += `| ${t.charsLabel} | **${formatLocalizedNumber(totalChars, language)}** |\n`;
    md += `| ${t.emojisLabel} | **${formatLocalizedNumber(totalEmojis, language)}** |\n\n`;
  }

  md += `## ${t.exportTocTitle}\n\n`;
  exportable.forEach((img, i) => {
    const safeTocName = img.name.replace(/([[\]])/g, '\\$1');
    md += `${i + 1}. [${t.exportImageLabel}: ${safeTocName}](#image-${i + 1})\n`;
  });
  md += '\n---\n\n';

  exportable.forEach((img, i) => {
    const body = img.extractedText ? img.extractedText.trim() : t.exportNoTextPlaceholder;
    const backtickRuns = body.match(/`+/g) || [];
    const maxRun = backtickRuns.reduce((max, run) => Math.max(max, run.length), 0);
    const fence = '`'.repeat(Math.max(3, maxRun + 1));
    const safeHeadingName = img.name.replace(/`/g, "'");

    md += `<a id="image-${i + 1}"></a>\n\n`;
    md += `### ${t.exportImageLabel} ${i + 1}: \`${safeHeadingName}\`\n\n`;

    if (config.includeMetadata) {
      const sizeKB = (img.size / 1024).toFixed(1);
      const timeSec = ((img.stats?.processingTimeMs || 0) / 1000).toFixed(2);
      const modelPart = img.modelUsed ? ` | ${t.exportModelLabel}: ${img.modelUsed}` : '';
      const processedPart = t.exportProcessedInLabel.replace('{seconds}', timeSec);
      md += `*${img.mimeType}, ${sizeKB} ${t.unitKb} | ${processedPart}${modelPart}*\n\n`;
    }

    md += `${fence}text\n`;
    md += body;
    md += `\n${fence}\n\n`;
    md += '---\n\n';
  });

  return md;
}
