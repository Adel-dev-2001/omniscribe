import React from 'react';
import type { ExportConfig } from '../../types';
import { useTranslation } from '../../i18n/LanguageContext';
import { FIELD_INPUT_CLASS, FIELD_LABEL_CLASS } from '../../components/ui/fieldClasses';

interface ExportOptionsFormProps {
  config: ExportConfig;
  onChange: (patch: Partial<ExportConfig>) => void;
}

export const ExportOptionsForm: React.FC<ExportOptionsFormProps> = ({ config, onChange }) => {
  const { t } = useTranslation();

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label htmlFor="export-doc-title" className={FIELD_LABEL_CLASS}>
            {t.documentTitleLabel}
          </label>
          <input
            id="export-doc-title"
            type="text"
            dir="auto"
            value={config.documentTitle}
            onChange={(e) => onChange({ documentTitle: e.target.value })}
            className={FIELD_INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="export-author-name" className={FIELD_LABEL_CLASS}>
            {t.authorNameLabel}
          </label>
          <input
            id="export-author-name"
            type="text"
            dir="auto"
            value={config.authorName}
            onChange={(e) => onChange({ authorName: e.target.value })}
            placeholder={t.authorNamePlaceholder}
            className={FIELD_INPUT_CLASS}
          />
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={config.includeMetadata}
            onChange={(e) => onChange({ includeMetadata: e.target.checked })}
            className="w-4 h-4 text-sky-600 rounded border-slate-300 dark:border-slate-700 focus:ring-sky-500"
          />
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {t.includeMetadataLabel}
          </span>
        </label>

        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={config.includeStats}
            onChange={(e) => onChange({ includeStats: e.target.checked })}
            className="w-4 h-4 text-sky-600 rounded border-slate-300 dark:border-slate-700 focus:ring-sky-500"
          />
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {t.includeStatsLabel}
          </span>
        </label>
      </div>
    </>
  );
};
