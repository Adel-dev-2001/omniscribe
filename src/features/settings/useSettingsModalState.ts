import { useCallback, useEffect, useRef, useState } from 'react';
import type { FocusEvent } from 'react';
import type { AppSettings } from '../../types';
import { isPlausibleApiKey } from '../../api/gemini/apiKey';
import { checkConnection } from '../../api/gemini/connection';
import { isAbortError } from '../../api/gemini/errors';
import type { GeminiError } from '../../api/gemini/errors';
import type { ConnectionCheckPhase } from './ConnectionStatus';

const MODAL_EXIT_ACTION_SELECTOR =
  '[data-modal-action="save"], [data-modal-action="cancel"], [data-modal-action="close"]';

function isFocusMovingToModalExit(event?: FocusEvent<HTMLInputElement>): boolean {
  const target = event?.relatedTarget;
  if (!(target instanceof Element)) return false;
  const modal = event?.currentTarget.closest('[role="dialog"]');
  if (!modal || !modal.contains(target)) return false;
  return Boolean(target.closest(MODAL_EXIT_ACTION_SELECTOR));
}

interface UseSettingsModalStateOptions {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onClose: () => void;
}

export function useSettingsModalState({
  settings,
  onUpdateSettings,
  onClose
}: UseSettingsModalStateOptions) {
  const [tempSettings, setTempSettings] = useState<AppSettings>({ ...settings });
  const [checkPhase, setCheckPhase] = useState<ConnectionCheckPhase>('idle');
  const [modelAvailable, setModelAvailable] = useState<boolean | null>(null);
  const [checkProblem, setCheckProblem] = useState<GeminiError | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const lastCheckedKeyRef = useRef<string | null>(null);

  const resetCheck = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    lastCheckedKeyRef.current = null;
    setCheckPhase('idle');
    setModelAvailable(null);
    setCheckProblem(null);
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleCheckConnection = useCallback(
    async (keyOverride?: string) => {
      const key = (keyOverride ?? tempSettings.apiKey).trim();
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      lastCheckedKeyRef.current = key;
      setCheckPhase('checking');
      setCheckProblem(null);

      try {
        const result = await checkConnection(key, { signal: controller.signal });
        if (controller.signal.aborted) return;

        if (result.available) {
          setModelAvailable(true);
          setCheckProblem(null);
          setCheckPhase('ok');
        } else {
          setModelAvailable(result.problem?.code === 'model_unavailable' ? false : null);
          setCheckProblem(result.problem ?? null);
          setCheckPhase('problem');
        }
      } catch (err: unknown) {
        if (isAbortError(err)) return;
        setCheckPhase('idle');
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [tempSettings.apiKey]
  );

  const handleApiKeyChange = (val: string) => {
    const trimmed = val.trim();
    setTempSettings((prev) => ({ ...prev, apiKey: val }));
    if (!trimmed) {
      resetCheck();
      return;
    }
    if (trimmed !== lastCheckedKeyRef.current && trimmed !== tempSettings.apiKey.trim()) {
      resetCheck();
    }
  };

  const handleApiKeyPaste = (nextValue: string) => {
    const trimmed = nextValue.trim();
    setTempSettings((prev) => ({ ...prev, apiKey: nextValue }));
    if (!trimmed || !isPlausibleApiKey(trimmed)) {
      resetCheck();
      return;
    }
    if (lastCheckedKeyRef.current !== trimmed) {
      void handleCheckConnection(trimmed);
    }
  };

  const handleApiKeyBlur = (event?: FocusEvent<HTMLInputElement>) => {
    if (isFocusMovingToModalExit(event)) return;
    const trimmed = tempSettings.apiKey.trim();
    if (isPlausibleApiKey(trimmed) && lastCheckedKeyRef.current !== trimmed) {
      void handleCheckConnection(trimmed);
    }
  };

  const handleClearKey = () => {
    setTempSettings((prev) => ({ ...prev, apiKey: '' }));
    resetCheck();
  };

  const handleRememberKeyChange = (rememberKey: boolean) => {
    setTempSettings((prev) => ({ ...prev, rememberKey }));
  };

  const handleSave = () => {
    onUpdateSettings({
      ...tempSettings,
      apiKey: tempSettings.apiKey.trim(),
      preserveFormatting: tempSettings.preserveFormatting ?? true,
      extractEmojis: tempSettings.extractEmojis ?? true
    });
    onClose();
  };

  return {
    tempSettings,
    checkPhase,
    modelAvailable,
    checkProblem,
    handleCheckConnection,
    handleApiKeyChange,
    handleApiKeyPaste,
    handleApiKeyBlur,
    handleClearKey,
    handleRememberKeyChange,
    handleSave
  };
}
