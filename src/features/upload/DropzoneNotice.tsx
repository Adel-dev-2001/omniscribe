import React from 'react';
import { AlertCircle, FlaskConical } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { REPO_URL } from '../../lib/siteMeta';
import { Button } from '../../components/ui/Button';

interface DropzoneNoticeProps {
  limitWarning: string | null;
  demoFailed?: boolean;
  showDemoButton?: boolean;
  isEnteringDemo?: boolean;
  onTryDemo?: () => void;
  tryDemoButtonRef?: React.RefObject<HTMLButtonElement>;
}

export const DropzoneNotice: React.FC<DropzoneNoticeProps> = ({
  limitWarning,
  demoFailed = false,
  showDemoButton = false,
  isEnteringDemo = false,
  onTryDemo,
  tryDemoButtonRef
}) => {
  const { t } = useTranslation();
  const activeAlert = limitWarning || (demoFailed ? t.demoSamplesFailed : null);

  return (
    <>
      {showDemoButton && onTryDemo && (
        <div className="mt-3 flex justify-center">
          <Button
            ref={tryDemoButtonRef}
            variant="secondary"
            size="sm"
            disabled={isEnteringDemo}
            onClick={onTryDemo}
            className="gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <FlaskConical aria-hidden="true" className="w-3.5 h-3.5 text-indigo-500" />
            <span>{t.demoTryButton}</span>
          </Button>
        </div>
      )}

      <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400 text-center">
        {t.dropzonePrivacyNotice}{' '}
        <a
          href={`${REPO_URL}#security-and-privacy`}
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="no-referrer"
          className="text-sky-600 dark:text-sky-400 hover:underline font-medium"
        >
          {t.dropzonePrivacyLink}
        </a>
      </p>

      {activeAlert && (
        <div
          role="alert"
          className="mt-3 flex items-center p-3 text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 rounded-xl border border-amber-200 dark:border-amber-800 animate-fade-in"
        >
          <AlertCircle
            aria-hidden="true"
            className="w-4 h-4 me-2 flex-shrink-0 text-amber-600 dark:text-amber-400"
          />
          <span>{activeAlert}</span>
        </div>
      )}
    </>
  );
};
