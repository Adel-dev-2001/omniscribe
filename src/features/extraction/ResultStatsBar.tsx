import React from 'react';
import { AlignLeft, Edit3 } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

interface ResultStatsBarProps {
  activeTab: 'raw' | 'edit';
  processingTimeMs: number;
  onSelectRaw: () => void;
  onSelectEdit: () => void;
}

const TAB_BASE =
  'flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500';
const TAB_ACTIVE = 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-sm';
const TAB_INACTIVE = 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200';

export const ResultStatsBar: React.FC<ResultStatsBarProps> = ({
  activeTab,
  processingTimeMs,
  onSelectRaw,
  onSelectEdit
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex items-center justify-between">
      <div
        role="group"
        aria-label={t.textViewModeLabel}
        className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-xs"
      >
        <button
          type="button"
          aria-pressed={activeTab === 'raw'}
          onClick={onSelectRaw}
          className={`${TAB_BASE} ${activeTab === 'raw' ? TAB_ACTIVE : TAB_INACTIVE}`}
        >
          <AlignLeft aria-hidden="true" className="w-3 h-3" />
          <span>{t.rawTextTab}</span>
        </button>
        <button
          type="button"
          aria-pressed={activeTab === 'edit'}
          onClick={onSelectEdit}
          className={`${TAB_BASE} ${activeTab === 'edit' ? TAB_ACTIVE : TAB_INACTIVE}`}
        >
          <Edit3 aria-hidden="true" className="w-3 h-3" />
          <span>{t.editTextTab}</span>
        </button>
      </div>

      <span className="text-xs text-slate-400 font-mono">
        {(processingTimeMs / 1000).toFixed(2)} {t.unitSeconds} {t.latencyUnit}
      </span>
    </div>
  );
};
