import React from 'react';

type StatTone = 'slate' | 'sky' | 'purple' | 'amber';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  suffix?: string;
  tone: StatTone;
}

const TONE_CLASSES: Record<StatTone, { box: string; label: string; value: string }> = {
  slate: {
    box: 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60',
    label: 'text-slate-500 dark:text-slate-400',
    value: 'text-slate-900 dark:text-slate-100'
  },
  sky: {
    box: 'bg-sky-50/60 dark:bg-sky-950/30 border-sky-100 dark:border-sky-900/50',
    label: 'text-sky-600 dark:text-sky-400',
    value: 'text-sky-700 dark:text-sky-300'
  },
  purple: {
    box: 'bg-purple-50/60 dark:bg-purple-950/30 border-purple-100 dark:border-purple-900/50',
    label: 'text-purple-600 dark:text-purple-400',
    value: 'text-purple-700 dark:text-purple-300'
  },
  amber: {
    box: 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900/50',
    label: 'text-amber-600 dark:text-amber-400',
    value: 'text-amber-700 dark:text-amber-300'
  }
};

export const StatCard: React.FC<StatCardProps> = ({ icon, label, value, suffix, tone }) => {
  const styles = TONE_CLASSES[tone];
  return (
    <div className={`p-3 rounded-xl border ${styles.box}`}>
      <span
        className={`text-[11px] font-bold ltr:uppercase ltr:tracking-wider flex items-center gap-1.5 ${styles.label}`}
      >
        {icon}
        {label}
      </span>
      <div className="flex items-baseline gap-1.5 mt-1">
        <span className={`text-xl font-black font-mono ${styles.value}`}>{value}</span>
        {suffix && <span className="text-xs text-slate-400">{suffix}</span>}
      </div>
    </div>
  );
};
