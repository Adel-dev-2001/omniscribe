import React from 'react';
import {
  Trash2,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  Loader2,
  Smile,
  Type,
  Maximize2
} from 'lucide-react';
import type { ProcessedImage } from '../../types';
import { isExportableImage } from '../../lib/images';
import { useTranslation } from '../../i18n/LanguageContext';
import { Button } from '../../components/ui/Button';

interface ImageCardProps {
  image: ProcessedImage;
  index: number;
  disableExtract: boolean;
  isCopied: boolean;
  isCopyFailed: boolean;
  onCopyText: (id: string, text: string, e: React.MouseEvent) => void;
  onRemoveImage: (id: string) => void;
  onExtractSingle: (id: string) => void;
  onViewResult: (image: ProcessedImage) => void;
}

interface ImageCardThumbnailProps {
  image: ProcessedImage;
  index: number;
  hasExtractedText: boolean;
  onViewResult: (image: ProcessedImage) => void;
}

function getCardBorderClass(status: ProcessedImage['status']): string {
  if (status === 'completed') {
    return 'border-emerald-300 dark:border-emerald-900/60 ring-1 ring-emerald-500/10';
  }
  if (status === 'processing' || status === 'queued') {
    return 'border-sky-400 dark:border-sky-600 ring-2 ring-sky-500/20';
  }
  if (status === 'warning') return 'border-amber-300 dark:border-amber-800/70';
  if (status === 'error') return 'border-rose-300 dark:border-rose-900/60';
  return 'border-slate-200 dark:border-slate-800';
}

const ImageCardThumbnail: React.FC<ImageCardThumbnailProps> = ({
  image,
  index,
  hasExtractedText,
  onViewResult
}) => {
  const { t } = useTranslation();
  const isProcessing = image.status === 'processing' || image.status === 'queued';

  return (
    <div className="relative aspect-video w-full bg-slate-100 dark:bg-slate-950 overflow-hidden">
      <img
        src={image.previewUrl}
        alt={t.sourceImageAlt.replace('{n}', String(index + 1))}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      />

      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/80 backdrop-blur-md text-[10px] font-mono font-bold text-white border border-white/10">
        #{index + 1}
      </div>

      <div className="absolute top-2 right-2">
        {isProcessing && (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-600/90 backdrop-blur-md text-[10px] font-semibold text-white animate-pulse">
            <Loader2 aria-hidden="true" className="w-3 h-3 animate-spin" />
            {t.statusProcessing}
          </span>
        )}
        {image.status === 'completed' && (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600/90 backdrop-blur-md text-[10px] font-semibold text-white">
            <Check aria-hidden="true" className="w-3 h-3" />
            {t.statusCompleted}
          </span>
        )}
        {image.status === 'warning' && (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-600/90 backdrop-blur-md text-[10px] font-semibold text-white">
            <AlertTriangle aria-hidden="true" className="w-3 h-3" />
            {t.statusWarning}
          </span>
        )}
        {image.status === 'error' && (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600/90 backdrop-blur-md text-[10px] font-semibold text-white">
            <AlertTriangle aria-hidden="true" className="w-3 h-3" />
            {t.statusError}
          </span>
        )}
        {image.status === 'idle' && (
          <span className="px-2 py-0.5 rounded-md bg-slate-800/80 backdrop-blur-md text-[10px] font-medium text-slate-300">
            {t.statusIdle}
          </span>
        )}
      </div>

      {hasExtractedText && (
        <button
          type="button"
          aria-label={t.viewResultBtn}
          onClick={() => onViewResult(image)}
          className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400 transition-opacity flex items-center justify-center text-white gap-1.5 text-xs font-semibold backdrop-blur-[2px]"
        >
          <Maximize2 aria-hidden="true" className="w-4 h-4" />
          <span>{t.viewResultBtn}</span>
        </button>
      )}

      {isProcessing && (
        <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/15 via-transparent to-cyan-500/15 animate-scanner-glow" />
          <div className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_14px_3px_rgba(6,182,212,0.95)] animate-scanner-sweep">
            <div className="w-full h-10 -translate-y-full bg-gradient-to-t from-cyan-400/25 to-transparent" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/85 backdrop-blur-md border border-cyan-400/50 text-[10px] font-mono font-bold text-cyan-300 shadow-lg shadow-cyan-950/60">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
              <span>{t.statusProcessing}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ImageCard: React.FC<ImageCardProps> = ({
  image,
  index,
  disableExtract,
  isCopied,
  isCopyFailed,
  onCopyText,
  onRemoveImage,
  onExtractSingle,
  onViewResult
}) => {
  const { t, formatNumber } = useTranslation();
  const isProcessing = image.status === 'processing' || image.status === 'queued';
  const hasExtractedText = isExportableImage(image);

  return (
    <div
      className={`group relative flex flex-col rounded-2xl border transition-all duration-200 overflow-hidden bg-white dark:bg-slate-900 shadow-sm hover:shadow-md ${getCardBorderClass(image.status)}`}
    >
      <ImageCardThumbnail
        image={image}
        index={index}
        hasExtractedText={hasExtractedText}
        onViewResult={onViewResult}
      />

      <div className="p-3.5 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3
              className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate flex-1"
              title={image.name}
            >
              {image.name}
            </h3>
            <Button
              variant="icon"
              onClick={() => onRemoveImage(image.id)}
              className="p-0.5 hover:text-rose-500 hover:bg-transparent dark:hover:bg-transparent"
              title={t.removeImageBtn}
              aria-label={t.removeImageBtn}
            >
              <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
            </Button>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono truncate">
            {(image.size / 1024).toFixed(1)} {t.unitKb} /{' '}
            {image.mimeType.replace('image/', '').toUpperCase()}
            {image.modelUsed ? ` / ${image.modelUsed}` : ''}
          </p>
        </div>

        {hasExtractedText && (
          <div className="bg-slate-50 dark:bg-slate-950/70 rounded-xl p-2.5 border border-slate-100 dark:border-slate-800 text-[11px]">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 pb-1.5 mb-1.5 border-b border-slate-200/60 dark:border-slate-800 font-medium">
              <span className="flex items-center gap-1 text-sky-600 dark:text-sky-400">
                <Type aria-hidden="true" className="w-3 h-3" />
                {formatNumber(image.stats?.wordCount || 0)} {t.wordsLabel}
              </span>
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Smile aria-hidden="true" className="w-3 h-3" />
                {formatNumber(image.stats?.emojiCount || 0)} {t.emojisLabel}
              </span>
            </div>
            <p
              dir="auto"
              className="font-mono text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed"
            >
              {image.extractedText || t.noTextFound}
            </p>
          </div>
        )}

        {image.status === 'warning' && (
          <div className="bg-amber-50 dark:bg-amber-950/40 rounded-xl p-2.5 border border-amber-200 dark:border-amber-900/60 text-[11px] text-amber-800 dark:text-amber-300">
            <p dir="auto" className="line-clamp-2">
              {image.errorMsg || t.noTextFound}
            </p>
          </div>
        )}

        {image.status === 'error' && (
          <div className="bg-rose-50 dark:bg-rose-950/40 rounded-xl p-2.5 border border-rose-200 dark:border-rose-900/60 text-[11px] text-rose-700 dark:text-rose-300 space-y-1">
            <p dir="auto" className="line-clamp-2">
              {image.errorMsg || t.statusError}
            </p>
            {image.errorDetail && (
              <p className="text-[10px] font-mono opacity-80 line-clamp-2 break-words">
                {image.errorDetail}
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
          {hasExtractedText ? (
            <>
              <Button
                variant="secondary"
                size="xs"
                onClick={(e) => onCopyText(image.id, image.extractedText, e)}
                className="rounded-lg border-0"
              >
                {isCopied ? (
                  <>
                    <Check aria-hidden="true" className="w-3 h-3 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">{t.copiedBtn}</span>
                  </>
                ) : isCopyFailed ? (
                  <span className="text-rose-600 dark:text-rose-400">{t.copyFailedBtn}</span>
                ) : (
                  <>
                    <Copy aria-hidden="true" className="w-3 h-3" />
                    <span>{t.copyTextBtn}</span>
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={() => onViewResult(image)}
                className="flex items-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <span>{t.viewResultBtn}</span>
                <ExternalLink aria-hidden="true" className="w-3 h-3" />
              </button>
            </>
          ) : (
            <Button
              variant="soft"
              size="sm"
              onClick={() => onExtractSingle(image.id)}
              disabled={isProcessing || disableExtract}
              className="w-full rounded-lg hover:bg-sky-600 hover:text-white dark:hover:bg-sky-600"
            >
              <RefreshCw
                aria-hidden="true"
                className={`w-3 h-3 ${isProcessing ? 'animate-spin' : ''}`}
              />
              <span>{t.extractSingleBtn}</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
