import React from 'react';
import { GEMINI_MODEL_ID, GEMINI_MODEL_NAME } from '../../api/gemini/model';
import { useTranslation } from '../../i18n/LanguageContext';

interface ModelInfoCardProps {
  modelAvailable: boolean | null;
}

export const ModelInfoCard: React.FC<ModelInfoCardProps> = ({ modelAvailable }) => {
  const { t } = useTranslation();

  return (
    <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-1.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-xs font-bold text-slate-900 dark:text-white">
          {t.modelCardTitle}: {GEMINI_MODEL_NAME}{' '}
          <span className="font-mono font-normal text-[11px] text-slate-400">
            ({GEMINI_MODEL_ID})
          </span>
        </p>

        {modelAvailable !== null && (
          <span
            className={
              modelAvailable
                ? 'text-[11px] font-semibold text-emerald-700 dark:text-emerald-400'
                : 'text-[11px] font-semibold text-amber-700 dark:text-amber-400'
            }
          >
            {modelAvailable ? t.modelAvailable : t.modelNotAvailable}
          </span>
        )}
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
        {t.modelFixedNote}
      </p>
    </div>
  );
};
