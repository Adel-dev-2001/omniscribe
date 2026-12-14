export interface DemoSampleDefinition {
  readonly id: 'en' | 'ru' | 'ar';
  readonly fileName: `demo-sample-${'en' | 'ru' | 'ar'}.png`;
  readonly text: string;
  readonly direction: 'ltr' | 'rtl';
}

export const DEMO_SAMPLES: readonly DemoSampleDefinition[] = [
  {
    id: 'en',
    fileName: 'demo-sample-en.png',
    text: 'OmniScribe extracts text from images.\nIt keeps line breaks and Unicode symbols.\nExport as TXT, Markdown, JSON or PDF. ✅',
    direction: 'ltr'
  },
  {
    id: 'ru',
    fileName: 'demo-sample-ru.png',
    text: 'OmniScribe извлекает текст из изображений.\nСохраняет переносы строк и символы Unicode.\nЭкспорт в TXT, Markdown, JSON или PDF. ✅',
    direction: 'ltr'
  },
  {
    id: 'ar',
    fileName: 'demo-sample-ar.png',
    text: 'يستخرج OmniScribe النص من الصور.\nيحافظ على فواصل الأسطر ورموز يونيكود.\nالتصدير إلى TXT وMarkdown وJSON وPDF. ✅',
    direction: 'rtl'
  }
] as const;
