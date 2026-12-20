import React from 'react';
import { FlaskConical, LogOut } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { Button } from '../../components/ui/Button';

interface DemoBannerProps {
  headingRef?: React.RefObject<HTMLHeadingElement>;
  onExitDemo: () => void;
}

export const DemoBanner: React.FC<DemoBannerProps> = ({ headingRef, onExitDemo }) => {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      className="w-full p-5 sm:p-6 rounded-2xl border-2 border-indigo-300 dark:border-indigo-700/80 bg-indigo-50/70 dark:bg-indigo-950/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-600/15 dark:bg-indigo-500/20 border border-indigo-300/80 dark:border-indigo-700/60 flex items-center justify-center text-indigo-600 dark:text-indigo-300 flex-shrink-0">
          <FlaskConical aria-hidden="true" className="w-5 h-5" />
        </div>
        <div className="space-y-1 min-w-0">
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="text-sm font-bold text-indigo-950 dark:text-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
          >
            {t.demoBannerTitle}
          </h3>
          <p className="text-xs text-indigo-900/85 dark:text-indigo-200/85 leading-relaxed max-w-2xl">
            {t.demoBannerBody}
          </p>
        </div>
      </div>

      <Button
        variant="secondary"
        onClick={onExitDemo}
        className="flex-shrink-0 whitespace-nowrap gap-2 self-start sm:self-center"
      >
        <LogOut aria-hidden="true" className="w-3.5 h-3.5" />
        <span>{t.demoExitButton}</span>
      </Button>
    </div>
  );
};
