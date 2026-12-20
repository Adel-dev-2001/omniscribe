import React, { useEffect, useState, useRef } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { UploadCloud, Image as ImageIcon, FilePlus2 } from 'lucide-react';
import type { ProcessedImage } from '../../types';
import type { TranslationDictionary } from '../../i18n';
import { useTranslation } from '../../i18n/LanguageContext';
import { useTimeout } from '../../hooks/useTimeout';
import { MAX_BATCH_IMAGES, MAX_FILE_SIZE_BYTES } from '../../lib/limits';
import { DemoBanner } from '../demo/DemoBanner';
import { createProcessedImage } from './createProcessedImage';
import { isSupportedImageFile } from './validation';
import { DropzoneNotice } from './DropzoneNotice';

interface BatchDropzoneProps {
  images: ProcessedImage[];
  onAddImages: (newImages: ProcessedImage[]) => void;
  isDemo?: boolean;
  isEnteringDemo?: boolean;
  demoFailed?: boolean;
  onTryDemo?: () => void;
  onExitDemo?: () => void;
}

interface PartitionResult {
  accepted: ProcessedImage[];
  ignoredCount: number;
  oversizedCount: number;
  unsupportedCount: number;
}

function partitionDroppedFiles(fileList: FileList, existing: ProcessedImage[]): PartitionResult {
  const accepted: ProcessedImage[] = [];
  let ignoredCount = 0;
  let oversizedCount = 0;
  let unsupportedCount = 0;

  for (let i = 0; i < fileList.length; i++) {
    const file = fileList[i];
    if (file.size <= 0 || !isSupportedImageFile(file)) {
      unsupportedCount++;
      continue;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      oversizedCount++;
      continue;
    }
    if (existing.length + accepted.length >= MAX_BATCH_IMAGES) {
      ignoredCount++;
      continue;
    }
    const isDuplicate = existing.some((item) => item.name === file.name && item.size === file.size);
    if (!isDuplicate) accepted.push(createProcessedImage(file));
  }

  return { accepted, ignoredCount, oversizedCount, unsupportedCount };
}

function pickDropWarning(counts: PartitionResult, t: TranslationDictionary): string | null {
  if (counts.oversizedCount > 0 && counts.ignoredCount > 0) {
    return `${t.fileTooLargeWarning} ${t.dropzoneMaxFilesReached}`;
  }
  if (counts.oversizedCount > 0) return t.fileTooLargeWarning;
  if (counts.ignoredCount > 0) return t.dropzoneMaxFilesReached;
  if (counts.unsupportedCount > 0) return t.fileReadErrorWarning;
  return null;
}

export const BatchDropzone: React.FC<BatchDropzoneProps> = ({
  images,
  onAddImages,
  isDemo = false,
  isEnteringDemo = false,
  demoFailed = false,
  onTryDemo,
  onExitDemo
}) => {
  const { t, formatNumber } = useTranslation();
  const [isDragOver, setIsDragOver] = useState(false);
  const [limitWarning, setLimitWarning] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const demoHeadingRef = useRef<HTMLHeadingElement>(null);
  const tryDemoButtonRef = useRef<HTMLButtonElement>(null);
  const prevIsDemoRef = useRef(isDemo);
  const warningTimeout = useTimeout();

  useEffect(() => {
    if (!prevIsDemoRef.current && isDemo) {
      demoHeadingRef.current?.focus();
    } else if (prevIsDemoRef.current && !isDemo) {
      tryDemoButtonRef.current?.focus();
    }
    prevIsDemoRef.current = isDemo;
  }, [isDemo]);

  if (isDemo && onExitDemo) {
    return (
      <div className="w-full">
        <DemoBanner headingRef={demoHeadingRef} onExitDemo={onExitDemo} />
      </div>
    );
  }

  const processFileList = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    setLimitWarning(null);
    const result = partitionDroppedFiles(fileList, images);
    const warning = pickDropWarning(result, t);
    if (warning) {
      setLimitWarning(warning);
      warningTimeout.schedule(() => setLimitWarning(null), 4000);
    }
    if (result.accepted.length > 0) onAddImages(result.accepted);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return;
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    processFileList(e.dataTransfer.files);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    processFileList(e.target.files);
  };

  const remainingSlots = Math.max(0, MAX_BATCH_IMAGES - images.length);

  return (
    <div className="w-full">
      <label
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`block relative group cursor-pointer border-2 border-dashed rounded-2xl p-8 sm:p-10 transition-all duration-300 text-center focus-within:ring-2 focus-within:ring-sky-500 ${
          isDragOver
            ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/20 scale-[1.008]'
            : 'border-slate-300 dark:border-slate-700/80 bg-white/70 dark:bg-slate-900/40 hover:border-sky-400 dark:hover:border-sky-600 hover:bg-slate-50/70 dark:hover:bg-slate-900/70'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/bmp,image/gif"
          onChange={handleFileInputChange}
          className="sr-only"
        />

        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-sky-500/10 to-indigo-500/20 dark:from-sky-500/20 dark:to-indigo-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 group-hover:scale-110 transition-transform duration-300 border border-sky-200 dark:border-sky-800/40">
              <UploadCloud aria-hidden="true" className="w-8 h-8" />
            </div>
            <span className="absolute -top-1 -right-1 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-4 w-4 bg-sky-500" />
            </span>
          </div>

          <div>
            <span className="block text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
              {t.dropzoneTitle}
            </span>
            <span className="block mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {t.dropzoneSubtitle}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <ImageIcon aria-hidden="true" className="w-3.5 h-3.5 me-1 text-sky-500" />
              {formatNumber(images.length)} / {formatNumber(MAX_BATCH_IMAGES)} {t.queueImagesCount}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
              <FilePlus2 aria-hidden="true" className="w-3.5 h-3.5 me-1" />
              {formatNumber(remainingSlots)} {t.queueSlotsAvailable}
            </span>
          </div>

          <span className="block text-[11px] text-slate-400 dark:text-slate-500 max-w-xl">
            {t.dropzoneFormatsNotice}
          </span>
        </div>
      </label>

      <DropzoneNotice
        limitWarning={limitWarning}
        demoFailed={demoFailed}
        showDemoButton={images.length === 0 && !isDemo}
        isEnteringDemo={isEnteringDemo}
        onTryDemo={onTryDemo}
        tryDemoButtonRef={tryDemoButtonRef}
      />
    </div>
  );
};
