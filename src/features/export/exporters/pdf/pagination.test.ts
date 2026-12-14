import { describe, it, expect } from 'vitest';
import { planPageBreaks } from './pagination';

describe('planPageBreaks', () => {
  it('returns an empty list for zero height or zero page height', () => {
    expect(planPageBreaks([], 1000, 0)).toEqual([]);
    expect(planPageBreaks([], 0, 1000)).toEqual([]);
    expect(planPageBreaks([{ topPx: 0, bottomPx: 100 }], 1000, 0)).toEqual([]);
  });

  it('produces a single slice when content fits a page exactly', () => {
    const blocks = [
      { topPx: 0, bottomPx: 120 },
      { topPx: 120, bottomPx: 1000 }
    ];
    expect(planPageBreaks(blocks, 1000, 1000)).toEqual([{ startPx: 0, endPx: 1000 }]);
  });

  it('breaks between blocks without slicing an ordinary block', () => {
    const blocks = [
      { topPx: 0, bottomPx: 120 },
      { topPx: 120, bottomPx: 750 },
      { topPx: 750, bottomPx: 1120 },
      { topPx: 1120, bottomPx: 1400 }
    ];
    expect(planPageBreaks(blocks, 1000, 1400)).toEqual([
      { startPx: 0, endPx: 750 },
      { startPx: 750, endPx: 1400 }
    ]);
  });

  it('slices a single block taller than a page across consecutive pages', () => {
    const blocks = [{ topPx: 0, bottomPx: 2500 }];
    expect(planPageBreaks(blocks, 1000, 2500)).toEqual([
      { startPx: 0, endPx: 1000 },
      { startPx: 1000, endPx: 2000 },
      { startPx: 2000, endPx: 2500 }
    ]);
  });

  it('prevents a header-only first page when the following block exceeds one page', () => {
    const blocks = [
      { topPx: 0, bottomPx: 140 },
      { topPx: 140, bottomPx: 1700 }
    ];
    expect(planPageBreaks(blocks, 1000, 1700)).toEqual([
      { startPx: 0, endPx: 1000 },
      { startPx: 1000, endPx: 1700 }
    ]);
  });

  it('moves a keepWithNext header at page end to the next page with its body', () => {
    const blocks = [
      { topPx: 0, bottomPx: 880 },
      { topPx: 880, bottomPx: 950, keepWithNext: true },
      { topPx: 950, bottomPx: 1060 },
      { topPx: 1060, bottomPx: 1200 }
    ];
    expect(planPageBreaks(blocks, 1000, 1200)).toEqual([
      { startPx: 0, endPx: 880 },
      { startPx: 880, endPx: 1200 }
    ]);
  });

  it('does not loop when a keepWithNext header is followed by a block taller than a page', () => {
    const blocks = [
      { topPx: 0, bottomPx: 850 },
      { topPx: 850, bottomPx: 920, keepWithNext: true },
      { topPx: 920, bottomPx: 2300 }
    ];
    expect(planPageBreaks(blocks, 1000, 2300)).toEqual([
      { startPx: 0, endPx: 1000 },
      { startPx: 1000, endPx: 2000 },
      { startPx: 2000, endPx: 2300 }
    ]);
  });
});
