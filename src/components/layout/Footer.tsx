import React from 'react';
import { useTranslation } from '../../i18n/LanguageContext';
import { APP_AUTHOR, APP_NAME, REPO_URL } from '../../lib/siteMeta';

export const Footer: React.FC = () => {
  const { t } = useTranslation();

  return (
    <footer className="w-full pb-8 pt-2 transition-colors">
      <div className="px-6 mb-7">
        <div className="section-divider" />
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-700 dark:text-slate-300">{APP_NAME}</span>
          <span aria-hidden="true">/</span>
          <span>{t.footerLicense}</span>
        </div>
        <div className="flex items-center gap-2 font-medium">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className="text-slate-700 dark:text-slate-200 font-semibold hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
          >
            {APP_AUTHOR}
          </a>
        </div>
      </div>
    </footer>
  );
};
