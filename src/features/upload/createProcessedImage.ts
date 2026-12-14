import type { ProcessedImage } from '../../types';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function createProcessedImage(file: File, customName?: string): ProcessedImage {
  return {
    id: createId(),
    file,
    name: customName || file.name,
    size: file.size,
    previewUrl: URL.createObjectURL(file),
    mimeType: file.type || 'image/jpeg',
    status: 'idle',
    extractedText: '',
    timestamp: Date.now()
  };
}
