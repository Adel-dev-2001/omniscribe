// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { DEMO_MODEL_ID } from '../../demo/demoExtractor';
import { generateMergedPlainText } from './txt';
import { generateMergedMarkdown } from './markdown';
import { generateMergedJSON } from './json';
import { buildConsolidatedPdfContent, buildSinglePdfContent } from './pdf/layout';
import { analyzeExtractedText } from '../../../lib/textAnalysis';
import type { ExportConfig, ProcessedImage } from '../../../types';

function makeImage(overrides: Partial<ProcessedImage> = {}): ProcessedImage {
  const text = overrides.extractedText ?? 'Test text with emoji 🚀';
  return {
    id: 'img-1',
    file: new File(['x'], 'scan.png', { type: 'image/png' }),
    name: 'scan.png',
    size: 2048,
    previewUrl: 'blob:mock',
    mimeType: 'image/png',
    status: 'completed',
    extractedText: text,
    modelUsed: 'gemini-3.5-flash-lite',
    stats: analyzeExtractedText(text, 150),
    timestamp: 1700000000000,
    ...overrides
  };
}

const BASE_CONFIG: ExportConfig = {
  format: 'txt',
  includeMetadata: true,
  includeStats: true,
  documentTitle: 'Test Report',
  authorName: 'Adel Mohamed'
};

describe('Consolidated document exporters', () => {
  it('generates plain text with header, actual model attribution, and content', () => {
    const txt = generateMergedPlainText([makeImage()], BASE_CONFIG, 'en');

    expect(txt).toContain('Test Report');
    expect(txt).toContain('Generated with OmniScribe v');
    expect(txt).toContain('Model: gemini-3.5-flash-lite');
    expect(txt).toContain('Test text with emoji 🚀');
  });

  it('generates Markdown with table of contents and actual model attribution', () => {
    const md = generateMergedMarkdown([makeImage()], BASE_CONFIG, 'en');

    expect(md).toContain('# Test Report');
    expect(md).toContain('Generated with OmniScribe v');
    expect(md).toContain('Model: gemini-3.5-flash-lite');
    expect(md).toContain('<a id="image-1"></a>');
  });

  it('generates structured JSON with metadata and item details', () => {
    const parsed = JSON.parse(generateMergedJSON([makeImage()], BASE_CONFIG));

    expect(parsed.metadata.title).toBe('Test Report');
    expect(parsed.metadata.author).toBe('Adel Mohamed');
    expect(parsed.items[0].modelUsed).toBe('gemini-3.5-flash-lite');
  });

  it('records DEMO_MODEL_ID in TXT, Markdown, JSON, and PDF layouts for demo results', () => {
    const demoImage = makeImage({ name: 'demo-sample-en.png', modelUsed: DEMO_MODEL_ID });

    expect(generateMergedPlainText([demoImage], BASE_CONFIG, 'en')).toContain(DEMO_MODEL_ID);
    expect(generateMergedMarkdown([demoImage], BASE_CONFIG, 'en')).toContain(DEMO_MODEL_ID);
    const parsed = JSON.parse(generateMergedJSON([demoImage], BASE_CONFIG));
    expect(parsed.items[0].modelUsed).toBe(DEMO_MODEL_ID);

    const consolidated = document.createElement('div');
    buildConsolidatedPdfContent({
      container: consolidated,
      subset: [demoImage],
      totalCount: 1,
      startIndex: 0,
      config: BASE_CONFIG,
      dateLabel: 'Dec 6, 2026',
      includeSummary: true,
      language: 'en'
    });
    expect(consolidated.textContent).toContain(DEMO_MODEL_ID);

    const single = document.createElement('div');
    buildSinglePdfContent({
      container: single,
      image: demoImage,
      textToRender: demoImage.extractedText,
      dateLabel: 'Dec 6, 2026',
      language: 'en'
    });
    expect(single.textContent).toContain(DEMO_MODEL_ID);

    const realPdf = document.createElement('div');
    buildConsolidatedPdfContent({
      container: realPdf,
      subset: [makeImage()],
      totalCount: 1,
      startIndex: 0,
      config: BASE_CONFIG,
      dateLabel: 'Dec 6, 2026',
      includeSummary: true,
      language: 'en'
    });
    expect(realPdf.textContent).toContain('gemini-3.5-flash-lite');
  });

  it('escapes Markdown fences and TOC brackets dynamically', () => {
    const fencedImage = makeImage({
      name: 'scan [final]`test.png',
      extractedText: '```ts\nconst ok = true;\n```'
    });

    const md = generateMergedMarkdown([fencedImage], BASE_CONFIG, 'en');
    expect(md).toContain('[Image: scan \\[final\\]`test.png](#image-1)');
    expect(md).toContain('````text\n```ts\nconst ok = true;\n```\n````');
  });

  it('omits blank author fields from Markdown and JSON', () => {
    const image = makeImage();
    const blankAuthor = { ...BASE_CONFIG, authorName: '  ' };

    expect(generateMergedMarkdown([image], blankAuthor, 'en')).not.toContain('**Author:**');
    const json = JSON.parse(generateMergedJSON([image], blankAuthor));
    expect(json.metadata.author).toBeUndefined();
  });

  it('includes truncated warning items with text in exports', () => {
    const truncated = makeImage({
      status: 'warning',
      truncated: true,
      extractedText: 'Partial output before limit'
    });

    expect(generateMergedPlainText([truncated], BASE_CONFIG, 'en')).toContain(
      'Partial output before limit'
    );
    expect(generateMergedMarkdown([truncated], BASE_CONFIG, 'en')).toContain(
      'Partial output before limit'
    );
    const parsed = JSON.parse(generateMergedJSON([truncated], BASE_CONFIG));
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0].truncated).toBe(true);
  });

  it('omits JSON metadata fields when includeMetadata is false', () => {
    const parsed = JSON.parse(
      generateMergedJSON([makeImage()], { ...BASE_CONFIG, includeMetadata: false })
    );
    expect(parsed.items[0].fileSize).toBeUndefined();
    expect(parsed.items[0].mimeType).toBeUndefined();
    expect(parsed.items[0].modelUsed).toBeUndefined();
    expect(parsed.metadata.aggregateStats).toBeDefined();
    expect(parsed.items[0].metrics).toBeDefined();
  });

  it('omits JSON aggregateStats and item metrics when includeStats is false', () => {
    const parsed = JSON.parse(
      generateMergedJSON([makeImage()], { ...BASE_CONFIG, includeStats: false })
    );
    expect(parsed.metadata.aggregateStats).toBeUndefined();
    expect(parsed.items[0].metrics).toBeUndefined();
    expect(parsed.items[0].modelUsed).toBe('gemini-3.5-flash-lite');
  });

  it('omits PDF per-image metadata bar when includeMetadata is false', () => {
    const container = document.createElement('div');
    buildConsolidatedPdfContent({
      container,
      subset: [makeImage()],
      totalCount: 1,
      startIndex: 0,
      config: { ...BASE_CONFIG, includeMetadata: false },
      dateLabel: 'Dec 16, 2026',
      includeSummary: true,
      language: 'en'
    });
    expect(container.textContent).not.toContain('2.0 KB');
    expect(container.textContent).not.toContain('gemini-3.5-flash-lite');
    expect(container.textContent).toContain('scan.png');
  });

  it('computes split PDF summary stats from the full summaryImages batch', () => {
    const first = makeImage({ id: '1', name: 'one.png', extractedText: 'alpha beta' });
    const second = makeImage({ id: '2', name: 'two.png', extractedText: 'gamma delta epsilon' });
    const container = document.createElement('div');
    buildConsolidatedPdfContent({
      container,
      subset: [first],
      summaryImages: [first, second],
      totalCount: 2,
      startIndex: 0,
      config: BASE_CONFIG,
      dateLabel: 'Dec 16, 2026',
      includeSummary: true,
      language: 'en'
    });
    expect(container.textContent).toContain('2Documents');
    expect(container.textContent).toContain('5Words');
    expect(container.textContent).not.toContain('two.png');
  });
});
