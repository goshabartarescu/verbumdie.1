import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Sparkles,
  Volume2,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { LANGUAGE_MAP } from '../data/dictionary';
import { AiContextResult, ContextTone, LexiconWord } from '../types/lexicon';
import { speakWord } from '../utils/speech';

interface WordDetailModalProps {
  word: LexiconWord | null;
  isSaved: boolean;
  isLearned: boolean;
  cachedAiContext?: AiContextResult;
  onClose: () => void;
  onToggleSave: (wordId: string) => void;
  onToggleLearned: (wordId: string) => void;
  onSaveAiContext: (wordId: string, context: AiContextResult) => void;
}

const TONES: ContextTone[] = ['Literary', 'Conversational', 'Poetic', 'Editorial'];

export const WordDetailModal: React.FC<WordDetailModalProps> = ({
  word,
  isSaved,
  isLearned,
  cachedAiContext,
  onClose,
  onToggleSave,
  onToggleLearned,
  onSaveAiContext,
}) => {
  const [tone, setTone] = useState<ContextTone>(cachedAiContext?.tone ?? 'Literary');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!word) return null;

  const langMeta = LANGUAGE_MAP[word.language];

  const handleGenerateSentence = async (selectedTone: ContextTone = tone) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/context-sentence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          word: word.word,
          language: langMeta.name,
          meaning: word.meaning,
          tone: selectedTone,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate contextual sentence.');
      }
      onSaveAiContext(word.id, data as AiContextResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach AI context service while offline.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-forest-950/55 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-detail-heading"
    >
      <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-beige-300 bg-beige-50 p-6 sm:p-8 shadow-2xl">
        {/* Mobile grab handle */}
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-beige-300 sm:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-forest-600">
              <span className="font-medium text-forest-900">{langMeta.name}</span>
              <span aria-hidden="true">·</span>
              <span>{word.partOfSpeech}</span>
              <span aria-hidden="true">·</span>
              <span>{word.difficulty}</span>
            </div>
            <h2
              id="word-detail-heading"
              className="font-display text-4xl sm:text-5xl font-semibold text-forest-900 mt-1 tracking-tight"
            >
              {word.word}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-forest-600">
              {word.reading && <span>{word.reading}</span>}
              <span className="font-mono text-xs">{word.ipa}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${word.word} details`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-beige-300 bg-white text-forest-800 hover:bg-beige-200 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Meaning & Nuance */}
        <div className="mt-6 border-t border-beige-200 pt-5">
          <p className="text-lg font-medium text-forest-900 leading-snug">{word.meaning}</p>
          <p className="mt-2 text-sm text-forest-600 leading-relaxed">{word.nuance}</p>
        </div>

        {/* Action Strip */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => speakWord(word.word, word.language)}
            className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-beige-300 bg-white px-4 py-2 text-sm font-medium text-forest-900 hover:bg-beige-200/70 transition-colors"
          >
            <Volume2 className="h-4 w-4 text-forest-700" aria-hidden="true" />
            <span>Pronounce</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(word.id)}
            aria-pressed={isSaved}
            className={`inline-flex items-center gap-2 min-h-[44px] rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
              isSaved
                ? 'border-sakura-300 bg-sakura-200/70 text-forest-900'
                : 'border-beige-300 bg-white text-forest-900 hover:bg-beige-200/70'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? 'fill-sakura-700 text-sakura-700' : 'text-forest-700'}`}
              aria-hidden="true"
            />
            <span>{isSaved ? 'Saved' : 'Save Word'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleLearned(word.id)}
            aria-pressed={isLearned}
            className={`inline-flex items-center gap-2 min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              isLearned
                ? 'bg-forest-900 text-beige-50 hover:bg-forest-800'
                : 'border border-forest-900 bg-transparent text-forest-900 hover:bg-forest-900 hover:text-beige-50'
            }`}
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{isLearned ? 'Learned' : 'Mark Learned'}</span>
          </button>
        </div>

        {/* Offline Dictionary Example */}
        <div className="mt-6 rounded-2xl border border-beige-200 bg-white p-5">
          <p className="text-xs font-medium text-forest-600">Offline Lexicon Citation</p>
          <p className="font-display text-xl italic text-forest-900 mt-1.5 leading-snug">
            “{word.offlineExample}”
          </p>
          <p className="text-sm text-forest-600 mt-1.5">{word.offlineExampleTranslation}</p>
        </div>

        {/* AI Contextual Sentence Companion */}
        <div className="mt-5 rounded-2xl border border-forest-800/15 bg-forest-900 p-5 text-beige-50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-sakura-200">AI Context Studio</p>
              <h3 className="font-display text-xl font-semibold text-beige-50 mt-0.5">
                Use “{word.word}” in a fresh sentence
              </h3>
            </div>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleGenerateSentence(tone)}
              className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-sakura-200 px-4 py-2 text-sm font-semibold text-forest-950 hover:bg-sakura-100 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4 text-sakura-700" aria-hidden="true" />
              )}
              <span>{cachedAiContext ? 'Regenerate Sentence' : 'Generate AI Sentence'}</span>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Sentence tone">
            {TONES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTone(t)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  tone === t
                    ? 'bg-beige-50 text-forest-900'
                    : 'bg-forest-800 text-beige-200 hover:bg-forest-700'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-sakura-300/40 bg-forest-950/60 p-3.5 text-sm text-sakura-100"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-sakura-300" aria-hidden="true" />
              <p>{error}</p>
            </div>
          )}

          {cachedAiContext ? (
            <div className="mt-4 space-y-3 border-t border-forest-700/80 pt-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-display text-2xl leading-snug text-beige-50">
                  {cachedAiContext.sentence}
                </p>
                <button
                  type="button"
                  onClick={() => speakWord(cachedAiContext.sentence, word.language)}
                  aria-label="Listen to AI sentence"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest-800 text-sakura-200 hover:bg-forest-700 transition-colors"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className="text-sm text-beige-200 leading-relaxed">
                {cachedAiContext.translation}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2 pt-1 text-xs text-beige-300">
                <div className="rounded-xl bg-forest-800/70 p-3">
                  <p className="font-semibold text-sakura-200 mb-1">Contextual Grammar</p>
                  <p className="leading-relaxed">{cachedAiContext.grammarNote}</p>
                </div>
                <div className="rounded-xl bg-forest-800/70 p-3">
                  <p className="font-semibold text-sakura-200 mb-1">Cadence &amp; Delivery</p>
                  <p className="leading-relaxed">{cachedAiContext.pronunciationTip}</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-xs text-beige-300 leading-relaxed">
              Select a tone and generate an original sentence crafted around “{word.word}”. Once
              generated, it is saved to your offline device database for later review.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
