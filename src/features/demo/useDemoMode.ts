import { useCallback, useState } from 'react';
import type { ProcessedImage } from '../../types';
import { createProcessedImage } from '../upload/createProcessedImage';
import { renderSampleImages } from './renderSampleImages';

interface UseDemoModeOptions {
  clearQueue: () => void;
  addImages: (images: ProcessedImage[]) => void;
  renderSamples?: () => Promise<File[]>;
}

// Keep demo mode in memory only so reloading returns to the normal workspace.
export function useDemoMode({
  clearQueue,
  addImages,
  renderSamples = renderSampleImages
}: UseDemoModeOptions) {
  const [isDemo, setIsDemo] = useState(false);
  const [isEnteringDemo, setIsEnteringDemo] = useState(false);
  const [demoFailed, setDemoFailed] = useState(false);

  const enterDemo = useCallback(async (): Promise<boolean> => {
    if (isEnteringDemo) return false;
    setIsEnteringDemo(true);
    setDemoFailed(false);

    try {
      const files = await renderSamples();
      clearQueue();
      addImages(files.map((file) => createProcessedImage(file)));
      setIsDemo(true);
      return true;
    } catch {
      setDemoFailed(true);
      setIsDemo(false);
      return false;
    } finally {
      setIsEnteringDemo(false);
    }
  }, [addImages, clearQueue, isEnteringDemo, renderSamples]);

  const exitDemo = useCallback(() => {
    clearQueue();
    setIsDemo(false);
    setDemoFailed(false);
  }, [clearQueue]);

  return {
    isDemo,
    isEnteringDemo,
    demoFailed,
    enterDemo,
    exitDemo
  };
}
