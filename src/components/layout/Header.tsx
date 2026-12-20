import React from 'react';
import { KeyRound, Moon, Sun, CheckCircle2 } from 'lucide-react';
import type { AppSettings, SupportedLanguage } from '../../types';
import { GEMINI_MODEL_NAME } from '../../api/gemini/model';
import { useTranslation } from '../../i18n/LanguageContext';
import { APP_NAME } from '../../lib/siteMeta';
import { Logo } from '../ui/Logo';
import { Button } from '../ui/Button';

interface HeaderProps {
  settings: AppSettings;
  onSelectLanguage: (lang: SupportedLanguage) => void;
  onToggleDarkMode: () => void;
  onOpenModelModal: () => void;
}

const LANGUAGE_OPTIONS: Array<{
  code: SupportedLanguage;
  label: string;
  nativeName: string;
}> = [
  { code: 'en', label: 'EN', nativeName: 'English' },
  { code: 'ru', label: 'RU', nativeName: 'Русский' },
  { code: 'ar', label: 'AR', nativeName: 'العربية' }
];

export const Header: React.FC<HeaderProps> = ({
  settings,
  onSelectLanguage,
  onToggleDarkMode,
  onOpenModelModal
}) => {
  const { t, language } = useTranslation();

  const hasApiKey = Boolean(settings.apiKey.trim());

  return (
    <header className="sticky top-0 z-40 w-full bg-white/80 dark:bg-[#070A11]/80 backdrop-blur-xl transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <a href="#top" className="flex items-center gap-2.5 group">
              <Logo size={32} />
              <span className="text-lg font-black ltr:tracking-tight bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-500 bg-clip-text text-transparent">
                {APP_NAME}
              </span>
            </a>
          </div>

          <nav
            aria-label={t.navMainLabel}
            className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            <a
              href="#studio"
              className="whitespace-nowrap hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
            >
              {t.navWorkspace}
            </a>
            <a
              href="#features"
              className="whitespace-nowrap hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
            >
              {t.navFeatures}
            </a>
            <a
              href="#faq"
              className="whitespace-nowrap hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
            >
              {t.navFaq}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenModelModal}
              aria-label={t.modelConfigTitle}
              title={t.modelConfigTitle}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all shadow-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                hasApiKey
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
              }`}
            >
              {hasApiKey ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                  <span className="hidden sm:inline font-mono font-bold">{GEMINI_MODEL_NAME}</span>
                  <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5 text-emerald-500" />
                </>
              ) : (
                <>
                  <KeyRound
                    aria-hidden="true"
                    className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0"
                  />
                  <span className="hidden sm:inline">{t.setApiKeyBtn}</span>
                </>
              )}
            </button>

            <div
              role="group"
              aria-label={t.selectLanguageLabel}
              className="flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-800/80"
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const isSelected = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    lang={opt.code}
                    aria-label={`${opt.label} - ${opt.nativeName}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectLanguage(opt.code)}
                    className={`px-2 py-1 text-[11px] font-mono font-bold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      isSelected
                        ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <Button
              variant="icon"
              onClick={onToggleDarkMode}
              aria-label={t.toggleThemeLabel}
              aria-pressed={settings.darkMode}
              title={t.toggleThemeLabel}
              className="border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
            >
              {settings.darkMode ? (
                <Sun aria-hidden="true" className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon aria-hidden="true" className="w-4 h-4 text-slate-600" />
              )}
            </Button>
          </div>
        </div>
      </div>
      <div className="px-6">
        <div className="section-divider" />
      </div>
    </header>
  );
};
