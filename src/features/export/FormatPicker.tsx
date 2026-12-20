import React from 'react';
import { Download, FileText, FileCode, FileSpreadsheet } from 'lucide-react';
import type { ExportConfig } from '../../types';
import { useTranslation } from '../../i18n/LanguageContext';
import { FIELD_LABEL_CLASS } from '../../components/ui/fieldClasses';

const FORMATS: Array<{
  id: ExportConfig['format'];
  icon: typeof FileText;
  iconClass: string;
  titleKey: 'formatTxtTitle' | 'formatPdfTitle' | 'formatMdTitle' | 'formatJsonTitle';
  descKey: 'formatTxt' | 'formatPdf' | 'formatMd' | 'formatJson';
}> = [
  {
    id: 'txt',
    icon: FileText,
    iconClass: 'text-sky-500',
    titleKey: 'formatTxtTitle',
    descKey: 'formatTxt'
  },
  {
    id: 'pdf',
    icon: Download,
    iconClass: 'text-indigo-500',
    titleKey: 'formatPdfTitle',
    descKey: 'formatPdf'
  },
  {
    id: 'md',
    icon: FileCode,
    iconClass: 'text-purple-500',
    titleKey: 'formatMdTitle',
    descKey: 'formatMd'
  },
  {
    id: 'json',
    icon: FileSpreadsheet,
    iconClass: 'text-emerald-500',
    titleKey: 'formatJsonTitle',
    descKey: 'formatJson'
  }
];

interface FormatPickerProps {
  value: ExportConfig['format'];
  onChange: (format: ExportConfig['format']) => void;
}

export const FormatPicker: React.FC<FormatPickerProps> = ({ value, onChange }) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-2">
      <span id="export-format-label" className={FIELD_LABEL_CLASS}>
        {t.formatLabel}
      </span>
      <div
        role="radiogroup"
        aria-labelledby="export-format-label"
        className="grid grid-cols-2 gap-2.5"
      >
        {FORMATS.map((fmt) => {
          const Icon = fmt.icon;
          const isSelected = value === fmt.id;
          return (
            <button
              key={fmt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(fmt.id)}
              className={`p-3.5 rounded-2xl border cursor-pointer transition-all text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                isSelected
                  ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/40 ring-2 ring-sky-500/20'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-white dark:bg-slate-950/40'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon aria-hidden="true" className={`w-4 h-4 ${fmt.iconClass}`} />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {t[fmt.titleKey]}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{t[fmt.descKey]}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
