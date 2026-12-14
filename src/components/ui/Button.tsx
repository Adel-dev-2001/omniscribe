import React from 'react';

type ButtonVariant =
  | 'primary'
  | 'gradient'
  | 'indigo'
  | 'secondary'
  | 'soft'
  | 'ghost'
  | 'danger'
  | 'dangerOutline'
  | 'dangerSolid'
  | 'amber'
  | 'icon';

type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'font-bold text-white bg-sky-600 hover:bg-sky-500 shadow-md shadow-sky-600/20 disabled:opacity-50 disabled:cursor-not-allowed',
  gradient:
    'font-bold text-white bg-gradient-to-r from-sky-600 via-indigo-600 to-purple-600 hover:from-sky-500 hover:to-purple-500 shadow-md shadow-indigo-600/25 disabled:opacity-40 disabled:cursor-not-allowed',
  indigo:
    'font-bold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/20 disabled:opacity-50 disabled:cursor-not-allowed',
  secondary:
    'font-bold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed',
  soft: 'font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900 border border-sky-200 dark:border-sky-800 disabled:opacity-50 disabled:cursor-not-allowed',
  ghost:
    'font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed',
  danger:
    'font-bold border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:border-rose-900/60 dark:hover:text-rose-300 shadow-sm disabled:opacity-30 disabled:cursor-not-allowed',
  dangerOutline:
    'font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 disabled:opacity-50 disabled:cursor-not-allowed',
  dangerSolid:
    'font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-md shadow-rose-600/20 disabled:opacity-50 disabled:cursor-not-allowed',
  amber:
    'font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed',
  icon: 'p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed'
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'px-2.5 py-1 text-[11px]',
  sm: 'px-3.5 py-1.5 text-xs',
  md: 'px-4 py-2 text-xs',
  lg: 'px-7 py-3 text-sm'
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = 'secondary', size = 'md', type = 'button', className = '', children, ...rest },
    ref
  ) => {
    const sizeClass = variant === 'icon' ? '' : SIZE_CLASSES[size];
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${sizeClass} ${VARIANT_CLASSES[variant]} ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
