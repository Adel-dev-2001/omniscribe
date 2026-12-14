import { useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import type { AppSettings, ProcessedImage } from '../../types';
import { translations } from '../../i18n';
import { isPlausibleApiKey } from '../../api/gemini/apiKey';
import type { GeminiError } from '../../api/gemini/errors';
import { markMissingApiKey } from './applyOutcome';
import type { ExtractionEnv, PatchImageFn } from './applyOutcome';
import { markImagesQueued, resetQueuedImages, runBatchLoop, runImageById } from './batchLoop';

export interface ActiveProblem {
  error: GeminiError;
}

interface UseExtractionRunnerOptions {
  settings: AppSettings;
  imagesRef: MutableRefObject<ProcessedImage[]>;
  updateImages: (updater: (prev: ProcessedImage[]) => ProcessedImage[]) => ProcessedImage[];
  patchImage: PatchImageFn;
  onMissingApiKey: () => void;
  isDemo?: boolean;
}

function useRunnerAbortRefs() {
  const batchRef = useRef<AbortController | null>(null);
  const singleRef = useRef<{ id: string; controller: AbortController } | null>(null);

  const abortSingleForImage = useCallback((id: string) => {
    if (singleRef.current?.id === id) {
      singleRef.current.controller.abort();
      singleRef.current = null;
    }
  }, []);

  const abortAllControllers = useCallback(() => {
    batchRef.current?.abort();
    singleRef.current?.controller.abort();
    singleRef.current = null;
  }, []);

  useEffect(() => abortAllControllers, [abortAllControllers]);

  return { batchRef, singleRef, abortSingleForImage, abortAllControllers };
}

export function useExtractionRunner({
  settings,
  imagesRef,
  updateImages,
  patchImage,
  onMissingApiKey,
  isDemo = false
}: UseExtractionRunnerOptions) {
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [activeSingleId, setActiveSingleId] = useState<string | null>(null);
  const [problem, setProblem] = useState<ActiveProblem | null>(null);
  const [waitingSeconds, setWaitingSeconds] = useState<number | null>(null);

  const settingsRef = useRef(settings);
  const isDemoRef = useRef(isDemo);
  const { batchRef, singleRef, abortSingleForImage, abortAllControllers } = useRunnerAbortRefs();

  useEffect(() => {
    settingsRef.current = settings;
    isDemoRef.current = isDemo;
  }, [isDemo, settings]);

  const clearProblem = useCallback(() => setProblem(null), []);

  const buildEnv = useCallback(
    (): ExtractionEnv => ({
      t: translations[settingsRef.current.language],
      patchImage,
      onProblem: (error) => setProblem({ error }),
      onMissingKey: onMissingApiKey
    }),
    [onMissingApiKey, patchImage]
  );

  const runOne = useCallback(
    (imgId: string, signal?: AbortSignal) =>
      runImageById({
        imgId,
        images: imagesRef.current,
        settings: settingsRef.current,
        signal,
        env: buildEnv(),
        isDemo: isDemoRef.current
      }),
    [buildEnv, imagesRef]
  );

  const handleExtractSingle = useCallback(
    async (imgId: string): Promise<boolean> => {
      if (batchRef.current || singleRef.current) return false;
      if (!isDemoRef.current && !isPlausibleApiKey(settingsRef.current.apiKey)) {
        markMissingApiKey(imgId, buildEnv());
        return false;
      }

      setProblem(null);
      const controller = new AbortController();
      singleRef.current = { id: imgId, controller };
      setActiveSingleId(imgId);
      try {
        const outcome = await runOne(imgId, controller.signal);
        if (outcome.fatal && outcome.error) {
          buildEnv().onProblem(outcome.error);
        }
        return outcome.ok;
      } finally {
        if (singleRef.current?.controller === controller) singleRef.current = null;
        setActiveSingleId((curr) => (curr === imgId ? null : curr));
      }
    },
    [batchRef, buildEnv, runOne, singleRef]
  );

  const handleExtractAll = useCallback(async () => {
    if (isProcessingBatch || batchRef.current || singleRef.current) return;
    const targets = imagesRef.current.filter(
      (img) => img.status === 'idle' || img.status === 'error'
    );
    if (targets.length === 0) return;
    if (!isDemoRef.current && !isPlausibleApiKey(settingsRef.current.apiKey)) {
      onMissingApiKey();
      return;
    }

    const controller = new AbortController();
    batchRef.current = controller;
    setProblem(null);
    updateImages((prev) => markImagesQueued(prev, new Set(targets.map((img) => img.id))));
    setIsProcessingBatch(true);

    try {
      await runBatchLoop({
        targets,
        signal: controller.signal,
        getEnv: buildEnv,
        runOne,
        onWaitTick: setWaitingSeconds
      });
    } finally {
      batchRef.current = null;
      setWaitingSeconds(null);
      updateImages(resetQueuedImages);
      setIsProcessingBatch(false);
    }
  }, [
    batchRef,
    buildEnv,
    imagesRef,
    isProcessingBatch,
    onMissingApiKey,
    runOne,
    singleRef,
    updateImages
  ]);

  const handleStopBatch = useCallback(() => {
    batchRef.current?.abort();
    setWaitingSeconds(null);
    updateImages(resetQueuedImages);
  }, [batchRef, updateImages]);

  const abortAll = useCallback(() => {
    abortAllControllers();
    setWaitingSeconds(null);
    setProblem(null);
  }, [abortAllControllers]);

  return {
    isProcessingBatch,
    isProcessingSingle: activeSingleId !== null,
    problem,
    clearProblem,
    waitingSeconds,
    handleExtractSingle,
    handleExtractAll,
    handleStopBatch,
    abortSingleForImage,
    abortAll
  };
}
