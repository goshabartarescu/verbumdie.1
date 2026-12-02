import React from 'react';
import { Bookmark, Check, ChevronRight, Volume2, X } from 'lucide-react';
import { LANGUAGE_MAP } from '../data/dictionary';
import { LexiconWord } from '../types/lexicon';
import { speakWord } from '../utils/speech';

interface WidgetPopupToastProps {
  word: LexiconWord | null;
  isSaved: boolean;
  isLearned: boolean;
  onDismiss: () => void;
  onNextWord: () => void;
  onToggleSave: (wordId: string) => void;
  onMarkLearned: (wordId: string) => void;
  onInspect: (word: LexiconWord) => void;
}

export const WidgetPopupToast: React.FC<WidgetPopupToastProps> = ({
  word,
  isSaved,
  isLearned,
  onDismiss,
  onNextWord,
  onToggleSave,
  onMarkLearned,
  onInspect,
}) => {
  if (!word) return null;

  const lang = LANGUAGE_MAP[word.language];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 md:top-20 right-4 left-4 sm:left-auto sm:w-[400px] z-50 rounded-3xl border border-sakura-200/40 bg-forest-950/95 backdrop-blur-md p-4 text-beige-50 shadow-2xl transition-transform duration-200"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/pwa-192x192.png"
            alt="VerbumDie widget badge"
            className="h-9 w-9 rounded-xl object-cover border border-sakura-200/30"
          />
          <div>
            <p className="text-xs font-medium text-sakura-200">
              VerbumDie Widget · {lang.name}
            </p>
            <p className="font-mono text-[11px] text-beige-300">{word.ipa}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss word pop-up"
          className="flex h-9 w-9 items-center justify-center rounded-full text-beige-300 hover:bg-forest-800 hover:text-beige-50 transition-colors"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onInspect(word)}
        className="mt-3 block w-full text-left rounded-2xl bg-forest-900/90 border border-forest-800 p-3.5 hover:border-sakura-300/40 transition-colors"
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-2xl font-semibold text-beige-50">{word.word}</span>
          <span className="text-xs text-sakura-200">{word.partOfSpeech}</span>
        </div>
        <p className="mt-1 text-sm text-beige-200 leading-snug">{word.meaning}</p>
      </button>

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => speakWord(word.word, word.language)}
            aria-label={`Pronounce ${word.word}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-800 text-beige-100 hover:bg-forest-700 transition-colors"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(word.id)}
            aria-label={isSaved ? `Unsave ${word.word}` : `Save ${word.word}`}
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
              isSaved
                ? 'bg-sakura-200 text-forest-950'
                : 'bg-forest-800 text-beige-100 hover:bg-forest-700'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-forest-950' : ''}`} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMarkLearned(word.id)}
            className={`inline-flex items-center gap-1.5 h-10 rounded-xl px-3 text-xs font-medium transition-colors ${
              isLearned
                ? 'bg-sakura-300 text-forest-950'
                : 'bg-forest-800 text-beige-100 hover:bg-forest-700'
            }`}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isLearned ? 'Learned' : 'Mark Learned'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onNextWord}
          className="inline-flex items-center gap-1 h-10 rounded-xl bg-beige-50 px-3 text-xs font-semibold text-forest-900 hover:bg-sakura-100 transition-colors whitespace-nowrap"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
