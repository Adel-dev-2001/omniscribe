import { useEffect, useRef, useState } from 'react';
import type { ProcessedImage, SupportedLanguage } from '../../types';
import { translations } from '../../i18n';
import { useTimeout } from '../../hooks/useTimeout';
import { MAX_BATCH_IMAGES, MAX_FILE_SIZE_BYTES } from '../../lib/limits';
import { createProcessedImage } from './createProcessedImage';
import { isSupportedImageFile } from './validation';

interface UsePasteImagesOptions {
  language: SupportedLanguage;
  getImageCount: () => number;
  onAddImages: (newImages: ProcessedImage[]) => void;
  enabled?: boolean;
}

function collectPastedImages(items: DataTransferItemList): {
  files: File[];
  oversizedCount: number;
} {
  const files: File[] = [];
  let oversizedCount = 0;

  for (let i = 0; i < items.length; i++) {
    if (!items[i].type.startsWith('image/')) continue;
    const file = items[i].getAsFile();
    if (!file || file.size <= 0 || !isSupportedImageFile(file)) continue;
    if (file.size > MAX_FILE_SIZE_BYTES) {
      oversizedCount++;
    } else {
      files.push(file);
    }
  }

  return { files, oversizedCount };
}

export function usePasteImages({
  language,
  getImageCount,
  onAddImages,
  enabled = true
}: UsePasteImagesOptions) {
  const [pasteToast, setPasteToast] = useState(false);
  const [pasteWarning, setPasteWarning] = useState<string | null>(null);
  const languageRef = useRef(language);
  const getCountRef = useRef(getImageCount);
  const enabledRef = useRef(enabled);
  const toastTimeout = useTimeout();
  const warningTimeout = useTimeout();

  useEffect(() => {
    languageRef.current = language;
    getCountRef.current = getImageCount;
    enabledRef.current = enabled;
  }, [enabled, getImageCount, language]);

  useEffect(() => {
    const showWarning = (message: string) => {
      setPasteWarning(message);
      warningTimeout.schedule(() => setPasteWarning(null), 4000);
    };

    const handlePaste = (e: ClipboardEvent) => {
      if (!enabledRef.current) return;
      const items = e.clipboardData?.items;
      if (!items) return;

      const activeT = translations[languageRef.current];
      const { files, oversizedCount } = collectPastedImages(items);
      const availableSlots = Math.max(0, MAX_BATCH_IMAGES - getCountRef.current());
      const exceededMax = files.length > availableSlots;

      if (oversizedCount > 0 && exceededMax) {
        showWarning(`${activeT.fileTooLargeWarning} ${activeT.dropzoneMaxFilesReached}`);
      } else if (oversizedCount > 0) {
        showWarning(activeT.fileTooLargeWarning);
      } else if (exceededMax) {
        showWarning(activeT.dropzoneMaxFilesReached);
      }

      if (files.length === 0 || availableSlots === 0) return;

      const acceptedFiles = files.slice(0, availableSlots);
      const timeTag = new Date().toISOString().slice(11, 19).replace(/:/g, '');
      const created = acceptedFiles.map((file, idx) => {
        const extMatch = file.type.match(/^image\/([a-zA-Z0-9]+)/);
        const ext = extMatch ? extMatch[1].replace('jpeg', 'jpg') : 'png';
        const suffix = acceptedFiles.length > 1 ? `_${idx + 1}` : '';
        return createProcessedImage(file, `clipboard_capture_${timeTag}${suffix}.${ext}`);
      });

      onAddImages(created);
      setPasteToast(true);
      toastTimeout.schedule(() => setPasteToast(false), 2500);
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onAddImages, toastTimeout, warningTimeout]);

  return { pasteToast, pasteWarning };
}
