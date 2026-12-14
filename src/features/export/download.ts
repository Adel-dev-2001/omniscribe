import { segmentGraphemes } from '../../lib/segmenter';

const MAX_SLUG_LENGTH = 80;

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function safeFileSlug(title: string | undefined): string {
  const normalized = (title || '')
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, '_')
    .replace(/^_+|_+$/g, '');

  if (!normalized) return 'omniscribe_report';

  let capped = '';
  for (const segment of segmentGraphemes(normalized)) {
    if (capped.length + segment.length > MAX_SLUG_LENGTH) break;
    capped += segment;
  }
  capped = capped.replace(/_+$/g, '');
  return capped || 'omniscribe_report';
}
