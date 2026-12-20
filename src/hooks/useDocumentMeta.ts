import { useEffect } from 'react';
import type { SupportedLanguage } from '../types';
import { translations } from '../i18n';
import { APP_NAME } from '../lib/siteMeta';

const OG_LOCALE_BY_LANG: Record<SupportedLanguage, string> = {
  en: 'en_US',
  ru: 'ru_RU',
  ar: 'ar_AR'
};

function setMetaContent(selector: string, content: string): void {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el) {
    el.setAttribute('content', content);
  }
}

export function useDocumentMeta(language: SupportedLanguage): void {
  useEffect(() => {
    const t = translations[language];
    document.title = APP_NAME;
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';

    setMetaContent('meta[name="description"]', t.metaDescription);
    setMetaContent('meta[property="og:title"]', t.metaTitle);
    setMetaContent('meta[property="og:description"]', t.metaDescription);
    setMetaContent('meta[property="og:locale"]', OG_LOCALE_BY_LANG[language]);
    setMetaContent('meta[name="twitter:title"]', t.metaTitle);
    setMetaContent('meta[name="twitter:description"]', t.metaDescription);
  }, [language]);
}
