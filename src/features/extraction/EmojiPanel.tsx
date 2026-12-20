import React, { useState } from 'react';
import { Check, Smile, AlertCircle } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';

interface EmojiPanelProps {
  emojis: string[];
}

function formatEmojiCodePoints(emoji: string): string {
  return Array.from(emoji)
    .map((cp) => `U+${(cp.codePointAt(0) ?? 0).toString(16).toUpperCase()}`)
    .join(' ');
}

export const EmojiPanel: React.FC<EmojiPanelProps> = ({ emojis }) => {
  const { t, formatNumber } = useTranslation();
  const emojiCopy = useCopyToClipboard(2500);
  const [selectedEmojiInfo, setSelectedEmojiInfo] = useState<{
    char: string;
    codePoint: string;
    failed: boolean;
  } | null>(null);

  if (emojis.length === 0) return null;

  const handleEmojiClick = async (emoji: string) => {
    const codePoint = formatEmojiCodePoints(emoji);
    const ok = await emojiCopy.copy(emoji, emoji);
    setSelectedEmojiInfo({ char: emoji, codePoint, failed: !ok });
  };

  return (
    <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
      <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-bold text-amber-800 dark:text-amber-300 mb-2">
        <div className="flex items-center gap-1.5">
          <Smile aria-hidden="true" className="w-4 h-4" />
          <span>
            {t.emojisStreamTitle} ({formatNumber(emojis.length)} {t.uniqueLabel})
          </span>
        </div>
        {selectedEmojiInfo && emojiCopy.status !== 'idle' && (
          <span
            role="status"
            className="text-[11px] font-mono bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-amber-300 text-amber-900 dark:text-amber-200 animate-fade-in flex items-center gap-1"
          >
            {selectedEmojiInfo.failed ? (
              <AlertCircle aria-hidden="true" className="w-3 h-3 text-rose-500" />
            ) : (
              <Check aria-hidden="true" className="w-3 h-3 text-emerald-500" />
            )}
            {selectedEmojiInfo.failed ? t.emojiCopyFailedShort : t.emojiCopiedShort}{' '}
            {selectedEmojiInfo.char} ({selectedEmojiInfo.codePoint})
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2 text-xl select-none">
        {emojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => void handleEmojiClick(emoji)}
            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-100 dark:border-amber-900/60 shadow-sm hover:scale-125 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            title={`${t.emojiTooltipPrefix}: ${formatEmojiCodePoints(emoji)}`}
            aria-label={`${emoji} (${formatEmojiCodePoints(emoji)})`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
};
