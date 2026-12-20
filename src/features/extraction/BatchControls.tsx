import React from 'react';
import {
  Play,
  Download,
  Trash2,
  StopCircle,
  Type,
  Smile,
  Sparkles,
  Layers,
  Clock
} from 'lucide-react';
import type { ProcessedImage } from '../../types';
import { isExportableImage } from '../../lib/images';
import { computeAggregateStats } from '../../lib/textAnalysis';
import { useTranslation } from '../../i18n/LanguageContext';
import { Button } from '../../components/ui/Button';
import { StatCard } from '../../components/ui/StatCard';

interface BatchControlsProps {
  images: ProcessedImage[];
  isProcessingBatch: boolean;
  waitingSeconds?: number | null;
  onExtractAll: () => void;
  onStopBatch: () => void;
  onClearAll: () => void;
  onOpenExportModal: () => void;
}

export const BatchControls: React.FC<BatchControlsProps> = ({
  images,
  isProcessingBatch,
  waitingSeconds = null,
  onExtractAll,
  onStopBatch,
  onClearAll,
  onOpenExportModal
}) => {
  const { t, formatNumber } = useTranslation();

  if (images.length === 0) return null;

  const exportableCount = images.filter(isExportableImage).length;
  const pendingCount = images.filter(
    (img) => img.status === 'idle' || img.status === 'error'
  ).length;
  const activeProcessingCount = images.filter(
    (img) => img.status === 'processing' || img.status === 'queued'
  ).length;

  const { totalChars, totalWords, totalEmojis } = computeAggregateStats(images);

  return (
    <div className="w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm space-y-4 transition-all">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          tone="slate"
          icon={<Layers aria-hidden="true" className="w-3.5 h-3.5 text-slate-500" />}
          label={t.totalImages}
          value={formatNumber(images.length)}
          suffix={`(${formatNumber(exportableCount)} ${t.queueDoneCount})`}
        />
        <StatCard
          tone="sky"
          icon={<Type aria-hidden="true" className="w-3.5 h-3.5 text-sky-500" />}
          label={t.wordsLabel}
          value={formatNumber(totalWords)}
        />
        <StatCard
          tone="purple"
          icon={<Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-purple-500" />}
          label={t.charsLabel}
          value={formatNumber(totalChars)}
        />
        <StatCard
          tone="amber"
          icon={<Smile aria-hidden="true" className="w-3.5 h-3.5 text-amber-500" />}
          label={t.emojisLabel}
          value={formatNumber(totalEmojis)}
        />
      </div>

      {waitingSeconds !== null && (
        <div
          role="status"
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-800 dark:text-amber-200"
        >
          <Clock
            aria-hidden="true"
            className="w-3.5 h-3.5 flex-shrink-0 text-amber-600 dark:text-amber-400"
          />
          <span>{t.rateLimitWaitingNotice.replace('{seconds}', formatNumber(waitingSeconds))}</span>
        </div>
      )}

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              activeProcessingCount > 0 || pendingCount > 0
                ? 'bg-sky-500 animate-pulse'
                : 'bg-emerald-500'
            }`}
          />
          <span>
            {activeProcessingCount > 0
              ? `${formatNumber(activeProcessingCount)} ${
                  activeProcessingCount === 1 ? t.queueProcessingCountOne : t.queueProcessingCount
                }`
              : pendingCount > 0
                ? `${formatNumber(pendingCount)} ${
                    pendingCount === 1 ? t.queueReadyCountOne : t.queueReadyCount
                  }`
                : t.queueAllDone}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2.5 flex-wrap sm:flex-nowrap">
          <Button
            variant="dangerOutline"
            onClick={onClearAll}
            disabled={isProcessingBatch}
            className="flex-shrink-0 whitespace-nowrap"
          >
            <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
            <span>{t.clearAllBtn}</span>
          </Button>

          <Button
            variant="secondary"
            onClick={onOpenExportModal}
            disabled={exportableCount === 0}
            className="flex-shrink-0 whitespace-nowrap"
          >
            <Download aria-hidden="true" className="w-4 h-4 text-sky-500" />
            <span>{t.exportMergedBtn}</span>
            {exportableCount > 0 && (
              <span className="ms-1 px-1.5 py-0.5 text-[10px] bg-sky-500 text-white rounded-full font-mono">
                {formatNumber(exportableCount)}
              </span>
            )}
          </Button>

          {isProcessingBatch ? (
            <Button
              variant="dangerSolid"
              onClick={onStopBatch}
              className="px-5 gap-2 flex-shrink-0 whitespace-nowrap"
            >
              <StopCircle aria-hidden="true" className="w-4 h-4 animate-pulse" />
              <span>{t.stopBtn}</span>
            </Button>
          ) : (
            <Button
              variant="gradient"
              onClick={onExtractAll}
              disabled={pendingCount === 0}
              className="px-5 gap-2 flex-shrink-0 whitespace-nowrap"
            >
              <Play aria-hidden="true" className="w-3.5 h-3.5 fill-white" />
              <span>{t.extractAllBtn}</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] bg-white/20 text-white rounded-full font-mono">
                  {formatNumber(pendingCount)}
                </span>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
