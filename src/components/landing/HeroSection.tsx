import React from 'react';
import { ArrowRight, Layers, Smile, Zap, ShieldCheck } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { Button } from '../ui/Button';

interface HeroSectionProps {
  onLaunchWorkspace: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onLaunchWorkspace }) => {
  const { t } = useTranslation();

  const highlights = [
    {
      icon: Layers,
      iconClass: 'bg-sky-100 dark:bg-sky-950/80 text-sky-600 dark:text-sky-400',
      hoverBorder: 'hover:border-sky-500/50 hover:shadow-sky-500/10',
      hoverText: 'group-hover:text-sky-600 dark:group-hover:text-sky-400',
      glow: 'from-sky-500/5',
      title: t.heroMetricImages,
      sub: t.heroMetricImagesSub
    },
    {
      icon: Smile,
      iconClass: 'bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400',
      hoverBorder: 'hover:border-amber-500/50 hover:shadow-amber-500/10',
      hoverText: 'group-hover:text-amber-600 dark:group-hover:text-amber-400',
      glow: 'from-amber-500/5',
      title: t.heroMetricEmoji,
      sub: t.heroMetricEmojiSub
    },
    {
      icon: Zap,
      iconClass: 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400',
      hoverBorder: 'hover:border-emerald-500/50 hover:shadow-emerald-500/10',
      hoverText: 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
      glow: 'from-emerald-500/5',
      title: t.heroMetricModel,
      sub: t.heroMetricModelSub
    },
    {
      icon: ShieldCheck,
      iconClass: 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400',
      hoverBorder: 'hover:border-indigo-500/50 hover:shadow-indigo-500/10',
      hoverText: 'group-hover:text-indigo-600 dark:group-hover:text-indigo-400',
      glow: 'from-indigo-500/5',
      title: t.heroMetricDemo,
      sub: t.heroMetricDemoSub
    }
  ];

  return (
    <section className="relative overflow-hidden pt-10 pb-10 lg:pt-14 lg:pb-12">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[250px] bg-gradient-to-tr from-sky-500/10 via-indigo-500/10 to-purple-500/10 blur-[100px] pointer-events-none rounded-full" />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 className="text-3xl sm:text-5xl font-black ltr:tracking-tight text-slate-900 dark:text-white max-w-3xl mx-auto leading-tight">
          <span>{t.heroTitle1} </span>
          <span className="bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-500 bg-clip-text text-transparent">
            {t.heroTitleGradient}
          </span>
        </h1>

        <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
          {t.heroSubtitle}
        </p>

        <div className="mt-6 flex items-center justify-center">
          <Button
            variant="gradient"
            size="lg"
            onClick={onLaunchWorkspace}
            className="gap-2 hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>{t.heroCtaUpload}</span>
            <ArrowRight aria-hidden="true" className="w-4 h-4 rtl:rotate-180" />
          </Button>
        </div>

        <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`group relative p-4 rounded-2xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 backdrop-blur-md transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${item.hoverBorder} overflow-hidden cursor-default`}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${item.glow} via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
                />
                <div className="relative">
                  <div
                    className={`w-8 h-8 rounded-xl ${item.iconClass} flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform duration-300 shadow-sm`}
                  >
                    <Icon aria-hidden="true" className="w-4 h-4" />
                  </div>
                  <div
                    className={`text-base md:text-[15px] font-black ltr:tracking-tight lg:whitespace-nowrap leading-snug text-slate-900 dark:text-white ${item.hoverText} transition-colors`}
                  >
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.sub}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
