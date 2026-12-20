import React from 'react';
import { FileCode } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import type { CopyStatus } from '../../hooks/useCopyToClipboard';
import { ModalHeader } from '../../components/ui/Modal';
import { ResultActions } from './ResultActions';

interface ResultHeaderProps {
  imageName: string;
  statsSubtitle: string;
  copyStatus: CopyStatus;
  isExportingPdf: boolean;
  onCopy: () => void;
  onDownloadTxt: () => void;
  onDownloadPdf: () => void;
  onClose: () => void;
}

export const ResultHeader: React.FC<ResultHeaderProps> = ({
  imageName,
  statsSubtitle,
  copyStatus,
  isExportingPdf,
  onCopy,
  onDownloadTxt,
  onDownloadPdf,
  onClose
}) => {
  const { t } = useTranslation();

  return (
    <ModalHeader
      icon={<FileCode aria-hidden="true" className="w-5 h-5" />}
      iconClassName="bg-sky-100 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400"
      title={imageName}
      subtitle={statsSubtitle}
      closeLabel={t.closeBtn}
      onClose={onClose}
      actions={
        <ResultActions
          copyStatus={copyStatus}
          isExportingPdf={isExportingPdf}
          onCopy={onCopy}
          onDownloadTxt={onDownloadTxt}
          onDownloadPdf={onDownloadPdf}
        />
      }
    />
  );
};
