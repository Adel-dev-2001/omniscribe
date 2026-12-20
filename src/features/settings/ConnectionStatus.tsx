import React from 'react';
import { RefreshCw, CheckCircle2, AlertCircle, Copy, Check, Play } from 'lucide-react';
import { formatDiagnostics } from '../../api/gemini/diagnostics';
import type { GeminiError } from '../../api/gemini/errors';
import { GEMINI_MODEL_NAME } from '../../api/gemini/model';
import { getProblemText } from '../../i18n';
import { useTranslation } from '../../i18n/LanguageContext';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import { Button } from '../../components/ui/Button';

export type ConnectionCheckPhase = 'idle' | 'checking' | 'ok' | 'problem';

interface ConnectionStatusProps {
  phase: ConnectionCheckPhase;
  problem: GeminiError | null;
  apiKey: string;
  onTryDemo?: () => void;
  demoButtonLabel?: string;
  demoHint?: string;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  phase,
  problem,
  apiKey,
  onTryDemo,
  demoButtonLabel,
  demoHint
}) => {
  const { t } = useTranslation();
  const diagCopy = useCopyToClipboard();

  if (phase === 'idle') return null;

  if (phase === 'checking') {
    return (
      <div
        aria-busy="true"
        className="p-3.5 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/30 flex items-center gap-2.5 text-xs text-indigo-800 dark:text-indigo-200"
      >
        <RefreshCw
          aria-hidden="true"
          className="w-4 h-4 text-indigo-500 animate-spin flex-shrink-0"
        />
        <span className="font-medium">{t.checkingConnection}</span>
      </div>
    );
  }

  if (phase === 'ok') {
    return (
      <div
        aria-live="polite"
        className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 space-y-2.5 text-xs"
      >
        <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-emerald-500 flex-shrink-0" />
          <span>{t.connectionOkTitle}</span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-700 dark:text-slate-300">
          <span className="font-medium">{GEMINI_MODEL_NAME}</span>
          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
            {t.modelAvailable}
          </span>
        </div>

        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
          {t.connectionOkNote}
        </p>
      </div>
    );
  }

  if (!problem) return null;

  const info = getProblemText(t, problem);
  const handleCopyDiagnostics = () => {
    void diagCopy.copy(formatDiagnostics({ error: problem, secret: apiKey }));
  };

  return (
    <div
      role="alert"
      className="p-4 rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/40 space-y-2 text-xs text-rose-900 dark:text-rose-100"
    >
      <div className="flex items-start gap-2">
        <AlertCircle aria-hidden="true" className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
        <div className="space-y-1 min-w-0">
          <p className="font-bold">{info.title}</p>
          <p>{info.cause}</p>
          <p className="text-rose-800/80 dark:text-rose-200/80">{info.fix}</p>
          {problem.detail && (
            <p className="text-[11px] font-mono opacity-80 break-words">{problem.detail}</p>
          )}
        </div>
      </div>

      {onTryDemo && demoHint && (
        <p className="text-[11px] text-rose-800/80 dark:text-rose-200/80 ps-6">{demoHint}</p>
      )}

      <div className="flex items-center gap-2 flex-wrap pt-1 ps-6">
        {onTryDemo && (
          <Button variant="secondary" size="sm" onClick={onTryDemo}>
            <Play aria-hidden="true" className="w-3 h-3" />
            <span>{demoButtonLabel || t.tryDemoNoKey}</span>
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={handleCopyDiagnostics}>
          {diagCopy.status === 'copied' ? (
            <>
              <Check aria-hidden="true" className="w-3.5 h-3.5 text-emerald-500" />
              <span>{t.copiedBtn}</span>
            </>
          ) : diagCopy.status === 'failed' ? (
            <span>{t.copyFailedBtn}</span>
          ) : (
            <>
              <Copy aria-hidden="true" className="w-3.5 h-3.5" />
              <span>{t.copyDiagnostics}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
