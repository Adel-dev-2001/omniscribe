import React, { useState } from 'react';
import { Download, CheckCircle2, Layers, Loader2 } from 'lucide-react';
import type { ExportConfig, ProcessedImage } from '../../types';
import { isExportableImage } from '../../lib/images';
import { useTranslation } from '../../i18n/LanguageContext';
import { useTimeout } from '../../hooks/useTimeout';
import { exportExtractedData } from './exportData';
import { Modal, ModalFooter, ModalHeader } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { FormatPicker } from './FormatPicker';
import { ExportOptionsForm } from './ExportOptionsForm';

interface ExportModalProps {
  images: ProcessedImage[];
  isOpen: boolean;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ images, isOpen, onClose }) => {
  if (!isOpen) return null;
  return <ExportModalContent images={images} onClose={onClose} />;
};

interface ExportModalContentProps {
  images: ProcessedImage[];
  onClose: () => void;
}

const ExportModalContent: React.FC<ExportModalContentProps> = ({ images, onClose }) => {
  const { t, language, formatNumber } = useTranslation();
  const [config, setConfig] = useState<ExportConfig>({
    format: 'txt',
    includeMetadata: true,
    includeStats: true,
    documentTitle: t.defaultDocumentTitle,
    authorName: ''
  });
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportWarning, setExportWarning] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const closeTimeout = useTimeout();

  const exportableImages = images.filter(isExportableImage);

  const updateConfig = (patch: Partial<ExportConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleDownload = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportError(null);
    setExportWarning(null);
    try {
      const res = await exportExtractedData(images, config, {
        language,
        errorMessage: t.exportFailWarning,
        scaleWarningMessage: t.pdfScaleWarning,
        splitWarningTemplate: t.pdfSplitWarning
      });
      if (res.warning) setExportWarning(res.warning);
      setDownloadSuccess(true);
      closeTimeout.schedule(
        () => {
          setDownloadSuccess(false);
          onClose();
        },
        res.warning ? 3200 : 1600
      );
    } catch (err: unknown) {
      setExportError(err instanceof Error ? err.message : t.exportFailWarning);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      ariaLabel={t.exportModalTitle}
      maxWidthClassName="max-w-xl"
      className="max-h-[90vh]"
    >
      <ModalHeader
        icon={<Layers aria-hidden="true" className="w-5 h-5" />}
        iconClassName="bg-sky-100 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400"
        title={t.exportModalTitle}
        subtitle={`${formatNumber(exportableImages.length)} ${
          exportableImages.length === 1 ? t.readyForMergeDescOne : t.readyForMergeDesc
        }`}
        closeLabel={t.closeBtn}
        onClose={onClose}
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <FormatPicker value={config.format} onChange={(format) => updateConfig({ format })} />
        <ExportOptionsForm config={config} onChange={updateConfig} />
      </div>

      <ModalFooter>
        <div className="text-xs text-slate-400">
          {exportError ? (
            <span
              role="alert"
              className="text-rose-600 dark:text-rose-400 font-semibold animate-fade-in"
            >
              {exportError}
            </span>
          ) : exportWarning ? (
            <span
              role="status"
              className="text-amber-600 dark:text-amber-400 font-semibold animate-fade-in"
            >
              {exportWarning}
            </span>
          ) : downloadSuccess ? (
            <span className="flex items-center gap-1 text-emerald-600 font-semibold animate-fade-in">
              <CheckCircle2 aria-hidden="true" className="w-4 h-4" />
              {t.exportSuccess}
            </span>
          ) : (
            <span>
              {(exportableImages.length === 1
                ? t.readyToConsolidateDescOne
                : t.readyToConsolidateDesc
              ).replace('{count}', formatNumber(exportableImages.length))}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t.closeBtn}
          </Button>
          <Button
            variant="primary"
            onClick={() => void handleDownload()}
            disabled={isExporting || exportableImages.length === 0}
            className="gap-2 px-5"
          >
            {isExporting ? (
              <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
            ) : (
              <Download aria-hidden="true" className="w-4 h-4" />
            )}
            <span>{isExporting ? t.generatingLabel : t.downloadBtn}</span>
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
};
