import type { ProcessedImage } from '../types';

export function isExportableImage(image: ProcessedImage): boolean {
  return (
    image.status === 'completed' ||
    (image.status === 'warning' && image.extractedText.trim().length > 0)
  );
}
