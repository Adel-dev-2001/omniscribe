import { describe, it, expect } from 'vitest';
import { safeFileSlug } from './download';

describe('safeFileSlug', () => {
  it('normalizes ASCII, Cyrillic, and Arabic titles while keeping combining marks', () => {
    expect(safeFileSlug('OmniScribe Report v2.5!')).toBe('omniscribe_report_v2_5');
    expect(safeFileSlug('وثيقة_رسمية_١.png')).toBe('وثيقة_رسمية_١_png');
    expect(safeFileSlug('Привет Мир — тест №1')).toBe('привет_мир_тест_1');
    expect(safeFileSlug('مُبدِع')).toBe('مُبدِع');
    expect(safeFileSlug('e\u0301tude')).toBe('étude');
  });

  it('caps slugs at 80 characters on grapheme boundaries', () => {
    const capped = safeFileSlug('تقرير '.repeat(50));
    expect(capped.length).toBeLessThanOrEqual(80);
    expect(capped.endsWith('_')).toBe(false);
    expect(safeFileSlug('مُ'.repeat(150))).toBe('مُ'.repeat(40));
  });

  it('falls back to default slug when input has only punctuation', () => {
    expect(safeFileSlug('!!! --- ***')).toBe('omniscribe_report');
    expect(safeFileSlug(undefined)).toBe('omniscribe_report');
  });
});
