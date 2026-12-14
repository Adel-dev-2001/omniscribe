import type { ImageStats, ProcessedImage } from '../types';
import { segmentGraphemes } from './segmenter';

const KEYCAP_REGEX = /^[0-9#*]\uFE0F?\u20E3$/u;
const EXTENDED_PICTOGRAPHIC_REGEX = /\p{Extended_Pictographic}/u;
const REGIONAL_FLAG_REGEX = /^\p{Regional_Indicator}{2}$/u;
// Exclude plain copyright/registered/trademark glyphs unless emoji-presented via VS16.
const PLAIN_TEXT_SYMBOL_WITHOUT_VS16_REGEX = /^[\u00A9\u00AE\u2122](?!\uFE0F)/u;

// Build the v-flag regex at runtime because TS targets ES2020 and older engines lack /v.
const RGI_EMOJI_REGEX = (() => {
  try {
    return new RegExp('^\\p{RGI_Emoji}$', 'v');
  } catch {
    return null;
  }
})();

function isEmojiGrapheme(segment: string): boolean {
  if (KEYCAP_REGEX.test(segment)) return true;
  if (RGI_EMOJI_REGEX) return RGI_EMOJI_REGEX.test(segment);
  if (REGIONAL_FLAG_REGEX.test(segment)) return true;
  return (
    EXTENDED_PICTOGRAPHIC_REGEX.test(segment) && !PLAIN_TEXT_SYMBOL_WITHOUT_VS16_REGEX.test(segment)
  );
}

export function extractEmojiGraphemes(text: string): string[] {
  if (!text) return [];
  return segmentGraphemes(text).filter(isEmojiGrapheme);
}

export function analyzeExtractedText(text: string, processingTimeMs: number): ImageStats {
  if (!text) {
    return {
      charCount: 0,
      wordCount: 0,
      emojiCount: 0,
      lineCount: 0,
      processingTimeMs
    };
  }

  const graphemes = segmentGraphemes(text);
  let emojiCount = 0;
  for (const segment of graphemes) {
    if (isEmojiGrapheme(segment)) emojiCount++;
  }

  return {
    charCount: graphemes.length,
    wordCount: (text.match(/[\p{L}\p{N}]+/gu) || []).length,
    emojiCount,
    lineCount: text.split(/\r\n|\r|\n/).length,
    processingTimeMs
  };
}

export interface AggregateStats {
  totalChars: number;
  totalWords: number;
  totalEmojis: number;
}

export function computeAggregateStats(images: readonly ProcessedImage[]): AggregateStats {
  return images.reduce(
    (acc, img) => ({
      totalChars: acc.totalChars + (img.stats?.charCount || 0),
      totalWords: acc.totalWords + (img.stats?.wordCount || 0),
      totalEmojis: acc.totalEmojis + (img.stats?.emojiCount || 0)
    }),
    { totalChars: 0, totalWords: 0, totalEmojis: 0 }
  );
}
