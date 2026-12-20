import React, { useState } from 'react';
import { Sparkles, Save } from 'lucide-react';
import type { ProcessedImage } from '../../types';
import { useTranslation } from '../../i18n/LanguageContext';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import { analyzeExtractedText, extractEmojiGraphemes } from '../../lib/textAnalysis';
import { DEMO_MODEL_ID } from '../demo/demoExtractor';
import { exportSingleImageAsTxt } from '../export/exporters/txt';
import { exportSingleImageAsPdf } from '../export/exporters/pdf';
import { Modal, ModalFooter } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { ResultHeader } from './ResultHeader';
import { ResultStatsBar } from './ResultStatsBar';
import { EmojiPanel } from './EmojiPanel';

interface ResultModalProps {
  image: ProcessedImage | null;
  onClose: () => void;
  onUpdateText?: (id: string, newText: string) => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({ image, onClose, onUpdateText }) => {
  if (!image) return null;
  return (
    <ResultModalContent
      key={image.id}
      image={image}
      onClose={onClose}
      onUpdateText={onUpdateText}
    />
  );
};

interface ResultTextPanelProps {
  activeTab: 'raw' | 'edit';
  extractedText: string;
  editedText: string;
  onEditedTextChange: (value: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
}

const ResultTextPanel: React.FC<ResultTextPanelProps> = ({
  activeTab,
  extractedText,
  editedText,
  onEditedTextChange,
  onCancelEdit,
  onSaveEdit
}) => {
  const { t } = useTranslation();

  return (
    <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 p-4 max-h-[380px] overflow-y-auto">
      {activeTab === 'edit' ? (
        <div className="space-y-3">
          <textarea
            dir="auto"
            aria-label={t.editTextLabel}
            value={editedText}
            onChange={(e) => onEditedTextChange(e.target.value)}
            rows={10}
            className="w-full p-2.5 font-mono text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 resize-none"
            placeholder={t.editPlaceholder}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={onCancelEdit}>
              {t.cancelBtn}
            </Button>
            <Button variant="primary" size="sm" onClick={onSaveEdit} className="shadow-sm">
              <Save aria-hidden="true" className="w-3.5 h-3.5" />
              <span>{t.saveChangesBtn}</span>
            </Button>
          </div>
        </div>
      ) : (
        <pre
          dir="auto"
          className="font-mono text-xs sm:text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words leading-relaxed select-text font-normal"
        >
          {extractedText || t.noTextFound}
        </pre>
      )}
    </div>
  );
};

interface ResultModalContentProps {
  image: ProcessedImage;
  onClose: () => void;
  onUpdateText?: (id: string, newText: string) => void;
}

const ResultModalContent: React.FC<ResultModalContentProps> = ({
  image,
  onClose,
  onUpdateText
}) => {
  const { t, language, formatNumber } = useTranslation();
  const [activeTab, setActiveTab] = useState<'raw' | 'edit'>('raw');
  const [editedText, setEditedText] = useState(image.extractedText || '');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfWarning, setPdfWarning] = useState<string | null>(null);

  const textCopy = useCopyToClipboard();

  const currentDisplayText = activeTab === 'edit' ? editedText : image.extractedText || '';
  const extractedEmojis = Array.from(new Set(extractEmojiGraphemes(currentDisplayText)));

  const handleDownloadSinglePdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setPdfError(null);
    setPdfWarning(null);
    try {
      const res = await exportSingleImageAsPdf(image, currentDisplayText, {
        language,
        errorMessage: t.exportFailWarning,
        scaleWarningMessage: t.pdfScaleWarning
      });
      if (res.warning) setPdfWarning(res.warning);
    } catch (err: unknown) {
      setPdfError(err instanceof Error ? err.message : t.exportFailWarning);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleOpenEdit = () => {
    setEditedText(image.extractedText || '');
    setActiveTab('edit');
  };

  const handleSaveEdit = () => {
    onUpdateText?.(image.id, editedText);
    setActiveTab('raw');
  };

  const liveStats = analyzeExtractedText(currentDisplayText, image.stats?.processingTimeMs || 0);
  const statsSubtitle = `${formatNumber(liveStats.wordCount)} ${t.wordsLabel} / ${formatNumber(liveStats.charCount)} ${t.charsLabel} / ${formatNumber(liveStats.emojiCount)} ${t.emojisLabel}`;
  const isDemoResult = image.modelUsed === DEMO_MODEL_ID;

  return (
    <Modal
      isOpen
      onClose={onClose}
      ariaLabel={image.name}
      maxWidthClassName="max-w-4xl"
      className="max-h-[92vh]"
    >
      <ResultHeader
        imageName={image.name}
        statsSubtitle={statsSubtitle}
        copyStatus={textCopy.status}
        isExportingPdf={isExportingPdf}
        onCopy={() => void textCopy.copy(currentDisplayText)}
        onDownloadTxt={() => exportSingleImageAsTxt(image, currentDisplayText)}
        onDownloadPdf={() => void handleDownloadSinglePdf()}
        onClose={onClose}
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <EmojiPanel emojis={extractedEmojis} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="flex flex-col space-y-2">
            <span className="text-xs font-bold ltr:uppercase ltr:tracking-wider text-slate-400">
              {t.sourceDocumentLabel}
            </span>
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 flex items-center justify-center max-h-[380px]">
              <img
                src={image.previewUrl}
                alt={t.sourceDocumentLabel}
                className="max-h-[380px] w-auto object-contain"
              />
            </div>
          </div>

          <div className="flex flex-col space-y-2">
            <ResultStatsBar
              activeTab={activeTab}
              processingTimeMs={image.stats?.processingTimeMs || 0}
              onSelectRaw={() => setActiveTab('raw')}
              onSelectEdit={handleOpenEdit}
            />
            <ResultTextPanel
              activeTab={activeTab}
              extractedText={image.extractedText || ''}
              editedText={editedText}
              onEditedTextChange={setEditedText}
              onCancelEdit={() => {
                setEditedText(image.extractedText || '');
                setActiveTab('raw');
              }}
              onSaveEdit={handleSaveEdit}
            />
          </div>
        </div>
      </div>

      <ModalFooter className="py-3.5 text-xs text-slate-500">
        {pdfError ? (
          <span role="alert" className="text-rose-600 dark:text-rose-400 font-semibold">
            {pdfError}
          </span>
        ) : pdfWarning ? (
          <span role="status" className="text-amber-600 dark:text-amber-400 font-semibold">
            {pdfWarning}
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
            {isDemoResult
              ? t.processedByDemoFooter
              : `${t.processedByFooter}${image.modelUsed ? ` / ${image.modelUsed}` : ''}`}
          </span>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="px-4 text-slate-700 dark:text-slate-300"
        >
          {t.closeBtn}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
