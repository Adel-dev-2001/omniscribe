import React from 'react';
import { Copy, Check, Download, Loader2, AlertCircle } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import type { CopyStatus } from '../../hooks/useCopyToClipboard';
import { Button } from '../../components/ui/Button';

interface ResultActionsProps {
  copyStatus: CopyStatus;
  isExportingPdf: boolean;
  onCopy: () => void;
  onDownloadTxt: () => void;
  onDownloadPdf: () => void;
}

export const ResultActions: React.FC<ResultActionsProps> = ({
  copyStatus,
  isExportingPdf,
  onCopy,
  onDownloadTxt,
  onDownloadPdf
}) => {
  const { t } = useTranslation();

  return (
    <>
      <Button variant="soft" size="sm" onClick={onCopy}>
        {copyStatus === 'copied' ? (
          <>
            <Check aria-hidden="true" className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-emerald-600 dark:text-emerald-400">{t.copiedBtn}</span>
          </>
        ) : copyStatus === 'failed' ? (
          <>
            <AlertCircle aria-hidden="true" className="w-3.5 h-3.5 text-rose-500" />
            <span className="text-rose-600 dark:text-rose-400">{t.copyFailedBtn}</span>
          </>
        ) : (
          <>
            <Copy aria-hidden="true" className="w-3.5 h-3.5" />
            <span>{t.copyTextBtn}</span>
          </>
        )}
      </Button>

      <Button
        variant="secondary"
        size="sm"
        onClick={onDownloadTxt}
        className="px-3"
        title={t.downloadTxtTitle}
        aria-label={t.downloadTxtTitle}
      >
        <Download aria-hidden="true" className="w-3.5 h-3.5 text-sky-500" />
        <span>TXT</span>
      </Button>

      <Button
        variant="secondary"
        size="sm"
        onClick={onDownloadPdf}
        disabled={isExportingPdf}
        className="px-3"
        title={t.downloadPdfTitle}
        aria-label={t.downloadPdfTitle}
      >
        {isExportingPdf ? (
          <Loader2 aria-hidden="true" className="w-3.5 h-3.5 text-indigo-500 animate-spin" />
        ) : (
          <Download aria-hidden="true" className="w-3.5 h-3.5 text-indigo-500" />
        )}
        <span>{isExportingPdf ? t.exportGeneratingPdfShort : 'PDF'}</span>
      </Button>
    </>
  );
};
