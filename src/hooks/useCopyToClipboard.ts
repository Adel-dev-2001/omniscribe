import { useCallback, useState } from 'react';
import { useTimeout } from './useTimeout';

export type CopyStatus = 'idle' | 'copied' | 'failed';

export function useCopyToClipboard(resetMs = 2000) {
  const [status, setStatus] = useState<CopyStatus>('idle');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { schedule, clear } = useTimeout();

  const finish = useCallback(
    (nextStatus: CopyStatus, key?: string) => {
      setStatus(nextStatus);
      setCopiedKey(key ?? null);
      schedule(() => {
        setStatus('idle');
        setCopiedKey(null);
      }, resetMs);
    },
    [resetMs, schedule]
  );

  const copy = useCallback(
    async (text: string, key?: string): Promise<boolean> => {
      clear();
      if (!navigator.clipboard?.writeText) {
        finish('failed', key);
        return false;
      }

      try {
        await navigator.clipboard.writeText(text);
        finish('copied', key);
        return true;
      } catch {
        finish('failed', key);
        return false;
      }
    },
    [clear, finish]
  );

  const reset = useCallback(() => {
    clear();
    setStatus('idle');
    setCopiedKey(null);
  }, [clear]);

  return { copy, status, copiedKey, reset };
}
