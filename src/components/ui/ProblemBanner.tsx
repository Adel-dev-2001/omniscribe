import React, { useEffect, useRef } from 'react';
import { AlertTriangle, X, Settings, Play } from 'lucide-react';
import type { GeminiError, GeminiErrorCode } from '../../api/gemini/errors';
import { getProblemText } from '../../i18n';
import { useTranslation } from '../../i18n/LanguageContext';
import { Button } from './Button';

const SETTINGS_ACTION_CODES: ReadonlySet<GeminiErrorCode> = new Set([
  'invalid_key',
  'permission_denied',
  'model_unavailable'
]);

const DEMO_ACTION_CODES: ReadonlySet<GeminiErrorCode> = new Set([
  'invalid_key',
  'permission_denied',
  'region_unavailable',
  'model_unavailable',
  'quota',
  'network',
  'timeout'
]);

interface ProblemBannerProps {
  error: GeminiError;
  onDismiss: () => void;
  onOpenSettings: () => void;
  onTryDemo?: () => void;
  demoButtonLabel?: string;
  demoHint?: string;
}

export const ProblemBanner: React.FC<ProblemBannerProps> = ({
  error,
  onDismiss,
  onOpenSettings,
  onTryDemo,
  demoButtonLabel,
  demoHint
}) => {
  const { t } = useTranslation();
  const bannerRef = useRef<HTMLDivElement>(null);
  const problem = getProblemText(t, error);
  const showSettings = SETTINGS_ACTION_CODES.has(error.code);
  const showDemo = Boolean(onTryDemo) && DEMO_ACTION_CODES.has(error.code);
  const hasTechnicalDetails = Boolean(error.detail || error.status || error.model);

  useEffect(() => {
    bannerRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [error]);

  return (
    <div ref={bannerRef} role="alert" className="w-full animate-fade-in">
      <div className="p-4 rounded-2xl bg-amber-50/95 dark:bg-slate-950/95 border border-amber-300 dark:border-amber-500/40 flex items-start gap-3.5 text-slate-900 dark:text-slate-100 shadow-sm">
        <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5">
          <AlertTriangle aria-hidden="true" className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0 pe-1 space-y-1.5">
          <h3 className="text-xs font-bold ltr:uppercase ltr:tracking-wider text-amber-800 dark:text-amber-400">
            {problem.title}
          </h3>
          <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
            {problem.cause}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {problem.fix}
          </p>

          {hasTechnicalDetails && (
            <details className="pt-1 text-[11px] text-slate-600 dark:text-slate-400">
              <summary className="cursor-pointer font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white select-none">
                {t.technicalDetails}
              </summary>
              <div className="mt-1.5 p-2 rounded-lg bg-white/80 dark:bg-slate-900 border border-amber-200/80 dark:border-slate-800 font-mono text-[10px] space-y-0.5 break-words">
                <div>code: {error.code}</div>
                {error.status !== undefined && <div>status: {error.status}</div>}
                {error.model && <div>model: {error.model}</div>}
                {error.detail && <div>detail: {error.detail}</div>}
              </div>
            </details>
          )}

          {showDemo && demoHint && (
            <p className="text-[11px] text-slate-600 dark:text-slate-400 pt-0.5">{demoHint}</p>
          )}

          <div className="pt-1.5 flex items-center gap-2 flex-wrap">
            {showSettings && (
              <Button variant="amber" size="sm" onClick={onOpenSettings}>
                <Settings aria-hidden="true" className="w-3.5 h-3.5" />
                <span>{t.openSettings}</span>
              </Button>
            )}
            {showDemo && onTryDemo && (
              <Button variant="secondary" size="sm" onClick={onTryDemo}>
                <Play aria-hidden="true" className="w-3 h-3" />
                <span>{demoButtonLabel || t.tryDemoNoKey}</span>
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={onDismiss}>
              {t.dismiss}
            </Button>
          </div>
        </div>

        <Button
          variant="icon"
          onClick={onDismiss}
          aria-label={t.dismiss}
          className="p-1 rounded-lg flex-shrink-0"
        >
          <X aria-hidden="true" className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
