import { describe, it, expect } from 'vitest';
import type { ProcessedImage } from '../types';
import { analyzeExtractedText, computeAggregateStats, extractEmojiGraphemes } from './textAnalysis';
import { segmentGraphemes } from './segmenter';

describe('Text and emoji grapheme analysis', () => {
  it('counts graphemes, words, lines, and emojis accurately', () => {
    const sample =
      'Hello World! 🚀 Привет мир! 🇷🇺 Welcome 🌟\nSecond line with code: const x = 42; 💻⚡';
    const stats = analyzeExtractedText(sample, 250);

    expect(stats.charCount).toBe(segmentGraphemes(sample).length);
    expect(stats.charCount).toBeLessThan(sample.length);
    expect(stats.lineCount).toBe(2);
    expect(stats.processingTimeMs).toBe(250);
    expect(stats.wordCount).toBe(12);
    expect(stats.emojiCount).toBe(5);
  });

  it('detects keycap sequences with and without VS16', () => {
    expect(extractEmojiGraphemes('1\uFE0F\u20E3')).toEqual(['1\uFE0F\u20E3']);
    expect(extractEmojiGraphemes('1\u20E3')).toEqual(['1\u20E3']);
    expect(extractEmojiGraphemes('#\uFE0F\u20E3')).toEqual(['#\uFE0F\u20E3']);
    expect(extractEmojiGraphemes('*\u20E3')).toEqual(['*\u20E3']);
  });

  it('detects flags, ZWJ families, and skin tones as single emojis', () => {
    expect(extractEmojiGraphemes('🇷🇺')).toHaveLength(1);
    expect(extractEmojiGraphemes('\u{1F468}\u200D\u{1F469}\u200D\u{1F467}')).toHaveLength(1);
    expect(extractEmojiGraphemes('👍🏽')).toHaveLength(1);
    expect(extractEmojiGraphemes('❤️')).toHaveLength(1);
  });

  it('excludes plain copyright and trademark symbols without VS16', () => {
    expect(extractEmojiGraphemes('©')).toHaveLength(0);
    expect(extractEmojiGraphemes('™')).toHaveLength(0);
    expect(extractEmojiGraphemes('©\uFE0F')).toHaveLength(1);
    expect(extractEmojiGraphemes('™\uFE0F')).toHaveLength(1);
  });

  it('returns zeroed metrics for empty input', () => {
    expect(analyzeExtractedText('', 0)).toEqual({
      charCount: 0,
      wordCount: 0,
      emojiCount: 0,
      lineCount: 0,
      processingTimeMs: 0
    });
    expect(segmentGraphemes('')).toEqual([]);
  });

  it('aggregates totals across multiple images', () => {
    const items = [
      { stats: { charCount: 10, wordCount: 2, emojiCount: 1, lineCount: 1, processingTimeMs: 50 } },
      { stats: { charCount: 25, wordCount: 5, emojiCount: 3, lineCount: 2, processingTimeMs: 80 } },
      {}
    ] as ProcessedImage[];

    expect(computeAggregateStats(items)).toEqual({
      totalChars: 35,
      totalWords: 7,
      totalEmojis: 4
    });
  });
});
