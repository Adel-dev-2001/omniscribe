export interface PdfBlockRange {
  topPx: number;
  bottomPx: number;
  keepWithNext?: boolean;
}

export interface PdfPageSlice {
  startPx: number;
  endPx: number;
}

function pullTrailingKeepWithNext(
  sorted: readonly PdfBlockRange[],
  cursor: number,
  endPx: number,
  pageHeightPx: number
): number {
  let lastIdx = -1;
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].bottomPx <= endPx && sorted[i].topPx >= cursor) {
      lastIdx = i;
    }
  }
  if (lastIdx < 0) return endPx;

  const lastBlock = sorted[lastIdx];
  const nextBlock = sorted[lastIdx + 1];
  if (!lastBlock.keepWithNext || !nextBlock || lastBlock.topPx <= cursor) {
    return endPx;
  }

  if (nextBlock.bottomPx - nextBlock.topPx <= pageHeightPx) {
    return lastBlock.topPx;
  }
  return endPx;
}

// Defer a crossing block only if it fits on a fresh page; otherwise a tall block
// would leave an orphaned header-only page and still be sliced on the next page.
export function planPageBreaks(
  blocks: readonly PdfBlockRange[],
  pageHeightPx: number,
  totalHeightPx: number
): PdfPageSlice[] {
  if (totalHeightPx <= 0 || pageHeightPx <= 0) return [];

  const sorted = blocks
    .filter((b) => b.bottomPx > b.topPx)
    .slice()
    .sort((a, b) => a.topPx - b.topPx);

  const slices: PdfPageSlice[] = [];
  let cursor = 0;

  while (cursor < totalHeightPx) {
    let endPx = Math.min(cursor + pageHeightPx, totalHeightPx);

    if (endPx < totalHeightPx) {
      const crossing = sorted.find((b) => b.topPx < endPx && b.bottomPx > endPx);
      const fitsFreshPage =
        crossing !== undefined && crossing.bottomPx - crossing.topPx <= pageHeightPx;
      if (crossing && crossing.topPx > cursor && fitsFreshPage) {
        endPx = crossing.topPx;
      }
      endPx = pullTrailingKeepWithNext(sorted, cursor, endPx, pageHeightPx);
    }

    const nextEnd = Math.max(cursor + 1, endPx);
    slices.push({ startPx: cursor, endPx: nextEnd });
    cursor = nextEnd;
  }

  return slices;
}
