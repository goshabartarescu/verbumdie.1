import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Database, Search, Sparkles, Volume2 } from 'lucide-react';
import { LANGUAGE_MAP, LANGUAGES } from '../data/dictionary';
import { LanguageCode, LexiconWord } from '../types/lexicon';
import { filterDictionary } from '../utils/learningEngine';
import { speakWord } from '../utils/speech';

interface DictionaryViewProps {
  dictionary: LexiconWord[];
  storageEngine: 'IndexedDB' | 'LocalStorage';
  savedIds: string[];
  learnedIds: string[];
  selectedLanguages: LanguageCode[];
  onToggleLanguage: (lang: LanguageCode) => void;
  onToggleSave: (wordId: string) => void;
  onToggleLearned: (wordId: string) => void;
  onInspectWord: (word: LexiconWord) => void;
}

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  dictionary,
  storageEngine,
  savedIds,
  learnedIds,
  selectedLanguages,
  onToggleLanguage,
  onToggleSave,
  onToggleLearned,
  onInspectWord,
}) => {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<LanguageCode | 'all'>('all');

  const filtered = useMemo(
    () => filterDictionary(dictionary, query, activeFilter, false, savedIds),
    [dictionary, query, activeFilter, savedIds]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-beige-300 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-forest-600">
            <Database className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            <span>
              Unified Offline Database · {dictionary.length} entries · 6 languages · {storageEngine}
            </span>
          </div>
          <h1 className="font-display text-4xl font-semibold text-forest-900 mt-1.5">
            Multi-Language Lexicon
          </h1>
          <p className="mt-2 text-sm text-forest-600 max-w-2xl leading-relaxed">
            Every dictionary entry, pronunciation, and etymological note lives in a single offline
            database on your device. Tap any word to generate an AI contextual sentence.
          </p>
        </div>

        {/* Search Input */}
        <div className="w-full lg:w-80">
          <label htmlFor="lexicon-search" className="sr-only">
            Search all languages
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-forest-500"
              aria-hidden="true"
            />
            <input
              id="lexicon-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search words, meanings, roots..."
              className="w-full min-h-[44px] rounded-xl border border-beige-300 bg-white pl-10 pr-4 py-2 text-sm text-forest-900 placeholder:text-forest-500 focus:border-forest-900 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Language Filter Tabs + Active Daily Languages */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-beige-200/75 p-1.5"
          role="tablist"
          aria-label="Filter dictionary by language"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
            className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeFilter === 'all'
                ? 'bg-forest-900 text-beige-50'
                : 'text-forest-700 hover:bg-white'
            }`}
          >
            All ({dictionary.length})
          </button>
          {LANGUAGES.map((lang) => {
            const count = dictionary.filter((w) => w.language === lang.code).length;
            return (
              <button
                key={lang.code}
                type="button"
                role="tab"
                aria-selected={activeFilter === lang.code}
                onClick={() => setActiveFilter(lang.code)}
                className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeFilter === lang.code
                    ? 'bg-forest-900 text-beige-50'
                    : 'text-forest-700 hover:bg-white'
                }`}
              >
                {lang.name} ({count})
              </button>
            );
          })}
        </div>

        {activeFilter !== 'all' && (
          <button
            type="button"
            onClick={() => onToggleLanguage(activeFilter)}
            className="inline-flex items-center gap-2 min-h-[40px] rounded-xl border border-beige-300 bg-white px-3.5 py-1.5 text-xs font-medium text-forest-900 hover:bg-beige-100 transition-colors whitespace-nowrap self-start"
          >
            <Check
              className={`h-3.5 w-3.5 ${
                selectedLanguages.includes(activeFilter) ? 'text-forest-900' : 'opacity-25'
              }`}
              aria-hidden="true"
            />
            <span>
              {selectedLanguages.includes(activeFilter)
                ? `Included in Daily Plan`
                : `Include ${LANGUAGE_MAP[activeFilter].name} in Daily Plan`}
            </span>
          </button>
        )}
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-beige-300 bg-white p-10 text-center">
          <p className="font-display text-2xl text-forest-900">No matching entries found.</p>
          <p className="mt-1.5 text-sm text-forest-600">
            Try clearing your search filter or switching to All languages.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveFilter('all');
            }}
            className="mt-4 min-h-[44px] rounded-xl bg-forest-900 px-5 py-2 text-sm font-medium text-beige-50 hover:bg-forest-800 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const lang = LANGUAGE_MAP[item.language];
            const isSaved = savedIds.includes(item.id);
            const isLearned = learnedIds.includes(item.id);

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-beige-300 bg-white p-5 hover:border-forest-700/40 transition-colors"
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
                        aria-label={isSaved ? `Unsave ${item.word}` : `Save ${item.word}`}
                        aria-pressed={isSaved}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-forest-700 hover:bg-sakura-100 transition-colors"
                      >
                        <Bookmark
                          className={`h-4 w-4 ${isSaved ? 'fill-sakura-700 text-sakura-700' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectWord(item)}
                    className="mt-2 block w-full text-left group"
                  >
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-900 group-hover:text-forest-700 transition-colors">
                      {item.word}
                    </h2>
                    <p className="font-mono text-xs text-forest-500 mt-1">
                      {item.reading ? `${item.reading} · ` : ''}
                      {item.ipa}
                    </p>
                    <p className="mt-2.5 text-sm font-medium text-forest-900">{item.meaning}</p>
                    <p className="mt-1 text-xs text-forest-600 line-clamp-2 leading-relaxed">
                      {item.nuance}
                    </p>
                  </button>
                </div>

                <div className="mt-4 pt-3.5 border-t border-beige-200 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectWord(item)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl px-2.5 py-1 text-xs font-medium text-forest-700 hover:bg-beige-100 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-sakura-700" aria-hidden="true" />
                    <span>AI Sentence</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLearned(item.id)}
                    aria-pressed={isLearned}
                    className={`inline-flex items-center gap-1 min-h-[38px] rounded-xl px-3 py-1 text-xs font-medium transition-colors ${
                      isLearned
                        ? 'bg-sakura-100 text-forest-900'
                        : 'text-forest-600 hover:bg-beige-100 hover:text-forest-900'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isLearned ? 'Learned' : 'Learn'}</span>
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
