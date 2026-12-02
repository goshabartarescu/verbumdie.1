import React, { useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Loader2,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { LANGUAGE_MAP } from '../data/dictionary';
import { LexiconWord } from '../types/lexicon';
import { speakWord } from '../utils/speech';

interface SavedViewProps {
  dictionary: LexiconWord[];
  savedIds: string[];
  onToggleSave: (wordId: string) => void;
  onInspectWord: (word: LexiconWord) => void;
  onPracticeSaved: () => void;
  onBrowseDictionary: () => void;
}

interface ContextStoryResponse {
  title: string;
  passage: string;
  curatorNote: string;
}

export const SavedView: React.FC<SavedViewProps> = ({
  dictionary,
  savedIds,
  onToggleSave,
  onInspectWord,
  onPracticeSaved,
  onBrowseDictionary,
}) => {
  const [story, setStory] = useState<ContextStoryResponse | null>(null);
  const [loadingStory, setLoadingStory] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);

  const savedSet = new Set(savedIds);
  const savedWords = dictionary.filter((w) => savedSet.has(w.id));

  const handleWeaveContext = async () => {
    if (savedWords.length === 0) return;
    setLoadingStory(true);
    setStoryError(null);
    try {
      const payload = savedWords.slice(0, 5).map((w) => ({
        word: w.word,
        language: LANGUAGE_MAP[w.language].name,
        meaning: w.meaning,
      }));
      const res = await fetch('/api/context-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ words: payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not weave saved words into context.');
      }
      setStory(data as ContextStoryResponse);
    } catch (err) {
      setStoryError(
        err instanceof Error ? err.message : 'Unable to reach AI context service.'
      );
    } finally {
      setLoadingStory(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-beige-300 pb-6">
        <div>
          <p className="text-xs font-medium text-forest-600">
            Personal Folio · {savedWords.length} saved {savedWords.length === 1 ? 'word' : 'words'}
          </p>
          <h1 className="font-display text-4xl font-semibold text-forest-900 mt-1">
            Saved Lexicon
          </h1>
          <p className="mt-2 text-sm text-forest-600 max-w-xl leading-relaxed">
            Words you bookmark across any language stay archived offline for focused review,
            scheduled testing, and AI prose weaving.
          </p>
        </div>

        {savedWords.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={loadingStory}
              onClick={handleWeaveContext}
              className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-sakura-200 px-4 py-2 text-sm font-semibold text-forest-950 hover:bg-sakura-300/70 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {loadingStory ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4 text-sakura-700" aria-hidden="true" />
              )}
              <span>Weave in AI Context</span>
            </button>
            <button
              type="button"
              onClick={onPracticeSaved}
              className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-forest-900 px-4 py-2 text-sm font-medium text-beige-50 hover:bg-forest-800 transition-colors whitespace-nowrap"
            >
              <span>Test Saved Words</span>
            </button>
          </div>
        )}
      </div>

      {storyError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-sakura-300 bg-sakura-50 p-4 text-sm text-forest-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-sakura-700" aria-hidden="true" />
          <p>{storyError}</p>
        </div>
      )}

      {story && (
        <section className="rounded-3xl bg-forest-900 p-6 sm:p-8 text-beige-50">
          <p className="text-xs font-medium text-sakura-200">AI Contextual Vignette</p>
          <h2 className="font-display text-3xl font-semibold text-beige-50 mt-1">
            {story.title}
          </h2>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-beige-100">
            {story.passage}
          </p>
          <p className="mt-4 pt-4 border-t border-forest-700 text-xs text-beige-300 leading-relaxed">
            {story.curatorNote}
          </p>
        </section>
      )}

      {savedWords.length === 0 ? (
        <div className="rounded-3xl border border-beige-300 bg-white p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sakura-100 text-sakura-700">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-3xl font-semibold text-forest-900 mt-4">
            Your saved folio is empty
          </h2>
          <p className="mt-2 text-sm text-forest-600 max-w-md mx-auto leading-relaxed">
            Bookmark words from Today’s Edition or the Multi-Language Lexicon to gather them here.
          </p>
          <button
            type="button"
            onClick={onBrowseDictionary}
            className="mt-5 min-h-[44px] rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-medium text-beige-50 hover:bg-forest-800 transition-colors"
          >
            Browse Dictionary
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedWords.map((item) => {
            const lang = LANGUAGE_MAP[item.language];
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-beige-300 bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-forest-600">
                      <span className="font-medium text-forest-900">{lang.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.partOfSpeech}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => speakWord(item.word, item.language)}
                        aria-label={`Pronounce ${item.word}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-forest-700 hover:bg-beige-100 transition-colors"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSave(item.id)}
                        aria-label={`Remove ${item.word} from saved`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-sakura-100 text-sakura-700 hover:bg-sakura-200 transition-colors"
                      >
                        <Bookmark className="h-4 w-4 fill-sakura-700" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectWord(item)}
                    className="mt-2 block w-full text-left group"
                  >
                    <h2 className="font-display text-3xl font-semibold text-forest-900 group-hover:text-forest-700 transition-colors">
                      {item.word}
                    </h2>
                    <p className="font-mono text-xs text-forest-500 mt-1">{item.ipa}</p>
                    <p className="mt-2.5 text-sm font-medium text-forest-900">{item.meaning}</p>
                    <p className="mt-1.5 text-xs text-forest-600 italic">“{item.offlineExample}”</p>
                  </button>
                </div>

                <div className="mt-4 pt-3.5 border-t border-beige-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => onInspectWord(item)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] text-xs font-medium text-forest-800 hover:text-forest-950"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-sakura-700" aria-hidden="true" />
                    <span>View AI Context</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
