import { useCallback, useEffect, useRef } from 'react';
import type { AppSettings } from '../../types';
import { useDemoMode } from '../demo/useDemoMode';
import { usePasteImages } from '../upload/usePasteImages';
import { useImageQueue } from './useImageQueue';
import { useExtractionRunner } from './useExtractionRunner';

interface UseBatchProcessorOptions {
  settings: AppSettings;
  onMissingApiKey: () => void;
  renderDemoSamples?: () => Promise<File[]>;
}

export function useBatchProcessor({
  settings,
  onMissingApiKey,
  renderDemoSamples
}: UseBatchProcessorOptions) {
  const queue = useImageQueue();
  const abortAllRef = useRef<() => void>(() => {});

  const clearForDemo = useCallback(() => {
    abortAllRef.current();
    queue.clearAll();
  }, [queue]);

  const demo = useDemoMode({
    clearQueue: clearForDemo,
    addImages: queue.addImages,
    renderSamples: renderDemoSamples
  });

  const runner = useExtractionRunner({
    settings,
    imagesRef: queue.imagesRef,
    updateImages: queue.updateImages,
    patchImage: queue.patchImage,
    onMissingApiKey,
    isDemo: demo.isDemo
  });

  useEffect(() => {
    abortAllRef.current = runner.abortAll;
  }, [runner.abortAll]);

  const { pasteToast, pasteWarning } = usePasteImages({
    language: settings.language,
    getImageCount: () => queue.imagesRef.current.length,
    onAddImages: queue.addImages,
    enabled: !demo.isDemo
  });

  const { abortSingleForImage, abortAll } = runner;
  const { removeImage, clearAll } = queue;

  const handleRemoveImage = useCallback(
    (id: string) => {
      abortSingleForImage(id);
      removeImage(id);
    },
    [abortSingleForImage, removeImage]
  );

  const handleClearAll = useCallback(() => {
    abortAll();
    clearAll();
  }, [abortAll, clearAll]);

  return {
    images: queue.images,
    isDemo: demo.isDemo,
    isEnteringDemo: demo.isEnteringDemo,
    demoFailed: demo.demoFailed,
    enterDemo: demo.enterDemo,
    exitDemo: demo.exitDemo,
    isProcessingBatch: runner.isProcessingBatch,
    isProcessingSingle: runner.isProcessingSingle,
    pasteToast,
    pasteWarning,
    problem: runner.problem,
    clearProblem: runner.clearProblem,
    waitingSeconds: runner.waitingSeconds,
    handleAddImages: queue.addImages,
    handleRemoveImage,
    handleClearAll,
    handleUpdateImageText: queue.updateImageText,
    handleExtractSingle: runner.handleExtractSingle,
    handleExtractAll: runner.handleExtractAll,
    handleStopBatch: runner.handleStopBatch
  };
}
