import React from 'react';
import { Trash2 } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { Button } from '../../components/ui/Button';
import { FIELD_LABEL_CLASS, FIELD_MONO_INPUT_CLASS } from '../../components/ui/fieldClasses';

interface ApiKeyFieldProps {
  apiKey: string;
  rememberKey: boolean;
  onApiKeyChange: (value: string) => void;
  onApiKeyPaste?: (nextValue: string) => void;
  onApiKeyBlur?: (event: React.FocusEvent<HTMLInputElement>) => void;
  onRememberKeyChange: (checked: boolean) => void;
  onClearKey: () => void;
}

export const ApiKeyField: React.FC<ApiKeyFieldProps> = ({
  apiKey,
  rememberKey,
  onApiKeyChange,
  onApiKeyPaste,
  onApiKeyBlur,
  onRememberKeyChange,
  onClearKey
}) => {
  const { t } = useTranslation();

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (!onApiKeyPaste) return;
    const pasted = e.clipboardData?.getData('text');
    if (typeof pasted !== 'string') return;
    // Prevent native insertion so controlled state update does not paste the key twice.
    e.preventDefault();
    const target = e.currentTarget;
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    const nextValue = target.value.slice(0, start) + pasted + target.value.slice(end);
    onApiKeyPaste(nextValue);
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor="gemini-api-key-input" className={FIELD_LABEL_CLASS}>
        {t.apiKeyLabel}
      </label>
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <input
            id="gemini-api-key-input"
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={apiKey}
            onChange={(e) => onApiKeyChange(e.target.value)}
            onPaste={handlePaste}
            onBlur={onApiKeyBlur}
            placeholder={t.apiKeyPlaceholder}
            className={FIELD_MONO_INPUT_CLASS}
          />
        </div>
        <Button
          variant="danger"
          onClick={onClearKey}
          disabled={!apiKey.trim()}
          className="px-3.5 py-2.5 flex-shrink-0"
          title={t.clearKeyBtn}
          aria-label={t.clearKeyBtn}
        >
          <Trash2 aria-hidden="true" className="w-3.5 h-3.5 text-rose-500" />
          <span>{t.clearKeyBtn}</span>
        </Button>
      </div>
      <p className="text-[11px] text-slate-400">{t.apiKeyHelp}</p>
      <label className="flex items-start gap-2 pt-1.5 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
        <input
          type="checkbox"
          checked={rememberKey}
          onChange={(e) => onRememberKeyChange(e.target.checked)}
          className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300 dark:border-slate-700 focus:ring-indigo-500"
        />
        <span>
          <span className="font-medium block">{t.rememberKeyLabel}</span>
          <span className="text-[11px] text-slate-400 block">{t.rememberKeyHint}</span>
        </span>
      </label>
    </div>
  );
};
