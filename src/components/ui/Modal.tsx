import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { Button } from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel: string;
  maxWidthClassName?: string;
  className?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  ariaLabel,
  maxWidthClassName = 'max-w-2xl',
  className = '',
  children
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const backdropPressedRef = useRef(false);

  useFocusTrap(dialogRef, isOpen);

  useEffect(() => {
    if (!isOpen) return;

    document.body.classList.add('overflow-hidden');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.classList.remove('overflow-hidden');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleBackdropMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    backdropPressedRef.current = e.target === e.currentTarget;
  };

  const handleBackdropMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only dismiss when both mousedown and mouseup occur on the backdrop so drag-selection stays open.
    if (backdropPressedRef.current && e.target === e.currentTarget) {
      onClose();
    }
    backdropPressedRef.current = false;
  };

  return (
    <div
      onMouseDown={handleBackdropMouseDown}
      onMouseUp={handleBackdropMouseUp}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-sm animate-fade-in overscroll-contain"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className={`relative w-full ${maxWidthClassName} bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden overscroll-contain focus:outline-none ${className}`}
      >
        {children}
      </div>
    </div>
  );
};

interface ModalHeaderProps {
  icon: React.ReactNode;
  iconClassName: string;
  title: string;
  subtitle?: string;
  closeLabel: string;
  onClose: () => void;
  actions?: React.ReactNode;
}

export const ModalHeader: React.FC<ModalHeaderProps> = ({
  icon,
  iconClassName,
  title,
  subtitle,
  closeLabel,
  onClose,
  actions
}) => (
  <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${iconClassName}`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 truncate">{title}</h3>
        {subtitle && <p className="text-xs text-slate-400 truncate">{subtitle}</p>}
      </div>
    </div>
    <div className="flex items-center gap-2 flex-shrink-0">
      {actions}
      <Button variant="icon" onClick={onClose} aria-label={closeLabel} data-modal-action="close">
        <X aria-hidden="true" className="w-5 h-5" />
      </Button>
    </div>
  </div>
);

interface ModalFooterProps {
  children: React.ReactNode;
  className?: string;
}

export const ModalFooter: React.FC<ModalFooterProps> = ({ children, className = '' }) => (
  <div
    className={`px-6 py-4 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 ${className}`}
  >
    {children}
  </div>
);
