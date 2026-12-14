import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProcessedImage } from '../../types';
import { MAX_BATCH_IMAGES } from '../../lib/limits';
import { analyzeExtractedText } from '../../lib/textAnalysis';

function revokePreviewUrl(url: string): void {
  if (url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

export function useImageQueue() {
  const [images, setImages] = useState<ProcessedImage[]>([]);
  const imagesRef = useRef<ProcessedImage[]>(images);

  // Sync imagesRef synchronously before setImages so rapid adds and async batch loops
  // never observe a stale queue length or stale image list.
  const updateImages = useCallback((updater: (prev: ProcessedImage[]) => ProcessedImage[]) => {
    const next = updater(imagesRef.current);
    imagesRef.current = next;
    setImages(next);
    return next;
  }, []);

  const patchImage = useCallback(
    (id: string, patch: Partial<ProcessedImage>) => {
      updateImages((prev) => prev.map((img) => (img.id === id ? { ...img, ...patch } : img)));
    },
    [updateImages]
  );

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => revokePreviewUrl(img.previewUrl));
    };
  }, []);

  const addImages = useCallback(
    (newImages: ProcessedImage[]) => {
      let overflow: ProcessedImage[] = [];
      updateImages((prev) => {
        const slots = Math.max(0, MAX_BATCH_IMAGES - prev.length);
        const accepted = newImages.slice(0, slots);
        overflow = newImages.slice(slots);
        return accepted.length > 0 ? [...prev, ...accepted] : prev;
      });
      overflow.forEach((img) => revokePreviewUrl(img.previewUrl));
    },
    [updateImages]
  );

  const removeImage = useCallback(
    (id: string) => {
      const target = imagesRef.current.find((img) => img.id === id);
      if (target) revokePreviewUrl(target.previewUrl);
      updateImages((prev) => prev.filter((img) => img.id !== id));
    },
    [updateImages]
  );

  const clearAll = useCallback(() => {
    imagesRef.current.forEach((img) => revokePreviewUrl(img.previewUrl));
    updateImages(() => []);
  }, [updateImages]);

  const updateImageText = useCallback(
    (id: string, newText: string) => {
      const target = imagesRef.current.find((img) => img.id === id);
      const stats = analyzeExtractedText(newText, target?.stats?.processingTimeMs || 0);
      patchImage(id, { extractedText: newText, stats });
    },
    [patchImage]
  );

  return {
    images,
    imagesRef,
    updateImages,
    patchImage,
    addImages,
    removeImage,
    clearAll,
    updateImageText
  };
}
