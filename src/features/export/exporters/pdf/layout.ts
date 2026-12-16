import type { ExportConfig, ProcessedImage, SupportedLanguage } from '../../../../types';
import { computeAggregateStats } from '../../../../lib/textAnalysis';
import { APP_VERSION } from '../../../../lib/version';
import { formatLocalizedNumber, translations } from '../../../../i18n';

export const PDF_CONTAINER_WIDTH_PX = 794;

const PDF_FONT_STACK =
  "'Cairo', 'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, 'Roboto', 'Helvetica Neue', Arial, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif";

export interface SinglePdfContentOptions {
  container: HTMLElement;
  image: ProcessedImage;
  textToRender: string;
  dateLabel: string;
  language: SupportedLanguage;
}

export interface ConsolidatedPdfContentOptions {
  container: HTMLElement;
  subset: ProcessedImage[];
  summaryImages?: readonly ProcessedImage[];
  totalCount: number;
  startIndex: number;
  config: ExportConfig;
  dateLabel: string;
  includeSummary: boolean;
  language: SupportedLanguage;
}

function createStyledEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  styles: Partial<CSSStyleDeclaration>,
  text?: string,
  attrs?: Record<string, string>
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node.style, styles);
  if (text !== undefined) node.textContent = text;
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, v);
    }
  }
  return node;
}

export function createPdfPrintContainer(language: SupportedLanguage): HTMLDivElement {
  return createStyledEl(
    'div',
    {
      position: 'fixed',
      left: '-9999px',
      top: '0',
      width: `${PDF_CONTAINER_WIDTH_PX}px`,
      minHeight: '1123px',
      backgroundColor: '#ffffff',
      color: '#0f172a',
      fontFamily: PDF_FONT_STACK,
      padding: '44px 48px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      zIndex: '-9999'
    },
    undefined,
    { dir: language === 'ar' ? 'rtl' : 'ltr' }
  );
}

function appendTextLineBlocks(
  parent: HTMLElement,
  text: string,
  lineStyles: Partial<CSSStyleDeclaration>
): void {
  const lines = text.split(/\r\n|\r|\n/);
  for (const line of lines) {
    parent.append(
      createStyledEl(
        'div',
        {
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          fontFamily: PDF_FONT_STACK,
          lineHeight: '1.8',
          unicodeBidi: 'plaintext',
          textAlign: 'start',
          minHeight: '1.8em',
          ...lineStyles
        },
        line.length > 0 ? line : '\u00A0',
        { 'data-pdf-block': 'true', dir: 'auto' }
      )
    );
  }
}

function createFooterBlock(leftText: string, rightText?: string): HTMLDivElement {
  const footer = createStyledEl(
    'div',
    {
      marginTop: '32px',
      paddingTop: '14px',
      borderTop: '1px solid #f1f5f9',
      fontSize: '10px',
      color: '#94a3b8',
      display: 'flex',
      justifyContent: 'space-between'
    },
    undefined,
    { 'data-pdf-block': 'true' }
  );
  footer.append(createStyledEl('span', {}, leftText));
  if (rightText !== undefined) {
    footer.append(createStyledEl('span', {}, rightText));
  }
  return footer;
}

function createSummaryGrid(
  images: readonly ProcessedImage[],
  totalCount: number,
  language: SupportedLanguage
): HTMLDivElement {
  const t = translations[language];
  const { totalChars, totalWords, totalEmojis } = computeAggregateStats(images);

  const grid = createStyledEl(
    'div',
    {
      display: 'grid',
      gridTemplateColumns: 'repeat(4, 1fr)',
      gap: '12px',
      backgroundColor: '#f8fafc',
      border: '1px solid #e2e8f0',
      borderRadius: '10px',
      padding: '12px',
      marginBottom: '24px',
      textAlign: 'center'
    },
    undefined,
    { 'data-pdf-block': 'true' }
  );

  const items: Array<[string, string]> = [
    [formatLocalizedNumber(totalCount, language), t.exportDocumentsLabel],
    [formatLocalizedNumber(totalWords, language), t.wordsLabel],
    [formatLocalizedNumber(totalChars, language), t.charsLabel],
    [formatLocalizedNumber(totalEmojis, language), t.emojisLabel]
  ];

  for (const [value, label] of items) {
    const cell = document.createElement('div');
    cell.append(
      createStyledEl('div', { fontSize: '18px', fontWeight: '800', color: '#0284c7' }, value),
      createStyledEl('div', { fontSize: '10px', color: '#64748b' }, label)
    );
    grid.append(cell);
  }

  return grid;
}

interface ImageSectionOptions {
  img: ProcessedImage;
  itemIndex: number;
  totalCount: number;
  includeMetadata: boolean;
  language: SupportedLanguage;
}

function createImageSection({
  img,
  itemIndex,
  totalCount,
  includeMetadata,
  language
}: ImageSectionOptions): HTMLDivElement {
  const t = translations[language];
  const sizeKB = (img.size / 1024).toFixed(1);
  const timeSec = ((img.stats?.processingTimeMs || 0) / 1000).toFixed(2);
  const modelPart = img.modelUsed ? ` | ${img.modelUsed}` : '';

  const section = createStyledEl('div', {
    marginBottom: '24px',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    overflow: 'hidden',
    backgroundColor: '#ffffff'
  });

  const header = createStyledEl(
    'div',
    {
      backgroundColor: '#f1f5f9',
      padding: '10px 16px',
      borderBottom: '1px solid #e2e8f0',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '8px',
      fontSize: '12px',
      fontWeight: '700',
      color: '#334155'
    },
    undefined,
    { 'data-pdf-block': 'true', 'data-pdf-keep-with-next': 'true' }
  );

  const localizedIndex = `[${formatLocalizedNumber(itemIndex, language)}/${formatLocalizedNumber(totalCount, language)}]`;
  header.append(createStyledEl('span', {}, `${localizedIndex} ${img.name}`));
  if (includeMetadata) {
    header.append(
      createStyledEl(
        'span',
        { fontWeight: '400', color: '#64748b', fontSize: '11px' },
        `${sizeKB} ${t.unitKb} | ${timeSec} ${t.unitSeconds} | ${formatLocalizedNumber(img.stats?.wordCount || 0, language)} ${t.wordsLabel} | ${formatLocalizedNumber(img.stats?.emojiCount || 0, language)} ${t.emojisLabel}${modelPart}`
      )
    );
  }

  const body = createStyledEl('div', { padding: '16px 18px' });
  appendTextLineBlocks(body, img.extractedText || t.exportNoTextPlaceholder, {
    fontSize: '13px',
    color: '#0f172a'
  });

  section.append(header, body);
  return section;
}

export function buildSinglePdfContent({
  container,
  image,
  textToRender,
  dateLabel,
  language
}: SinglePdfContentOptions): void {
  const t = translations[language];
  const generatedLine = t.exportGeneratedWith.replace('{version}', APP_VERSION);
  const timeSec = ((image.stats?.processingTimeMs || 0) / 1000).toFixed(2);
  const modelPart = image.modelUsed ? ` | ${t.exportModelLabel}: ${image.modelUsed}` : '';

  container.replaceChildren();
  const main = document.createElement('div');

  const headerBlock = createStyledEl(
    'div',
    {
      borderBottom: '2px solid #0284c7',
      paddingBottom: '16px',
      marginBottom: '24px'
    },
    undefined,
    { 'data-pdf-block': 'true', 'data-pdf-keep-with-next': 'true' }
  );

  headerBlock.append(
    createStyledEl(
      'h1',
      {
        margin: '0 0 8px 0',
        fontSize: '20px',
        fontWeight: '800',
        color: '#0f172a',
        wordBreak: 'break-all'
      },
      image.name
    ),
    createStyledEl(
      'p',
      { margin: '0', fontSize: '11px', color: '#64748b', fontFamily: 'monospace' },
      `${t.exportDateLabel}: ${dateLabel} | ${t.exportProcessedInLabel.replace('{seconds}', timeSec)} | ${formatLocalizedNumber(image.stats?.wordCount || 0, language)} ${t.wordsLabel} | ${formatLocalizedNumber(image.stats?.charCount || 0, language)} ${t.charsLabel} | ${formatLocalizedNumber(image.stats?.emojiCount || 0, language)} ${t.emojisLabel}${modelPart}`
    )
  );

  const textCard = createStyledEl('div', {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '20px 24px'
  });
  appendTextLineBlocks(textCard, textToRender, { fontSize: '13.5px', color: '#1e293b' });

  main.append(headerBlock, textCard);
  container.append(main, createFooterBlock(generatedLine, image.modelUsed || ''));
}

export function buildConsolidatedPdfContent({
  container,
  subset,
  summaryImages,
  totalCount,
  startIndex,
  config,
  dateLabel,
  includeSummary,
  language
}: ConsolidatedPdfContentOptions): void {
  const t = translations[language];
  const generatedLine = t.exportGeneratedWith.replace('{version}', APP_VERSION);
  const authorPart = config.authorName?.trim()
    ? ` | ${t.exportAuthorLabel}: ${config.authorName.trim()}`
    : '';

  container.replaceChildren();
  const main = document.createElement('div');

  const headerBlock = createStyledEl(
    'div',
    {
      borderBottom: '2px solid #0284c7',
      paddingBottom: '16px',
      marginBottom: '20px'
    },
    undefined,
    { 'data-pdf-block': 'true' }
  );

  headerBlock.append(
    createStyledEl(
      'h1',
      { margin: '0 0 6px 0', fontSize: '22px', fontWeight: '800', color: '#0f172a' },
      config.documentTitle?.trim() || t.defaultDocumentTitle
    ),
    createStyledEl(
      'p',
      { margin: '0', fontSize: '11px', color: '#64748b' },
      `${generatedLine}${authorPart} | ${t.exportDateLabel}: ${dateLabel} | ${t.exportTotalImagesLabel}: ${formatLocalizedNumber(totalCount, language)}`
    )
  );
  main.append(headerBlock);

  if (includeSummary && config.includeStats) {
    main.append(createSummaryGrid(summaryImages ?? subset, totalCount, language));
  }

  subset.forEach((img, idx) => {
    main.append(
      createImageSection({
        img,
        itemIndex: startIndex + idx + 1,
        totalCount,
        includeMetadata: config.includeMetadata,
        language
      })
    );
  });

  container.append(main, createFooterBlock(t.exportEndOfDocument, dateLabel));
}
