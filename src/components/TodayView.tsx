import React from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  Flame,
  Minus,
  Plus,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { LANGUAGE_MAP, LANGUAGES } from '../data/dictionary';
import { LexiconWord, UserProgress, UserSettings } from '../types/lexicon';
import { calculateStreak, getLocalDateKey, shiftDateKey } from '../utils/learningEngine';
import { speakWord } from '../utils/speech';
import { PWAInstallButton } from './PWAInstallButton';

interface TodayViewProps {
  dailyWords: LexiconWord[];
  settings: UserSettings;
  progress: UserProgress;
  onUpdateDailyGoal: (goal: number) => void;
  onToggleLanguage: (code: LexiconWord['language']) => void;
  onToggleLearned: (wordId: string) => void;
  onToggleSave: (wordId: string) => void;
  onInspectWord: (word: LexiconWord) => void;
  onGoToTest: () => void;
  onTriggerPopup: () => void;
}

const GOAL_PRESETS = [3, 5, 10, 15];

export const TodayView: React.FC<TodayViewProps> = ({
  dailyWords,
  settings,
  progress,
  onUpdateDailyGoal,
  onToggleLanguage,
  onToggleLearned,
  onToggleSave,
  onInspectWord,
  onGoToTest,
  onTriggerPopup,
}) => {
  const todayKey = getLocalDateKey();
  const learnedTodayIds = new Set(progress.learnedDates[todayKey] ?? []);
  const learnedTodayCount = dailyWords.filter((w) => learnedTodayIds.has(w.id)).length;
  const goalCount = Math.max(1, dailyWords.length || settings.dailyGoal);
  const progressPct = Math.min(100, Math.round((learnedTodayCount / goalCount) * 100));

  const streak = calculateStreak(progress.learnedDates, todayKey);
  const featuredWord =
    dailyWords.find((w) => !learnedTodayIds.has(w.id)) ?? dailyWords[0] ?? null;

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const key = shiftDateKey(todayKey, i - 6);
    const [y, m, d] = key.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return {
      key,
      dayShort: dt.toLocaleDateString('en-US', { weekday: 'narrow' }),
      dayNum: d,
      completed: (progress.learnedDates[key]?.length ?? 0) > 0,
      isToday: key === todayKey,
    };
  });

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-10">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Daily Lexicon Pace & Streak */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-beige-300 bg-white p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-forest-600">
              <span>{formattedDate}</span>
              <span>
                {settings.selectedLanguages.length} active{' '}
                {settings.selectedLanguages.length === 1 ? 'language' : 'languages'}
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-forest-900 mt-3 leading-[1.08] [text-wrap:balance]">
              A quiet ritual of words each day.
            </h1>

            <p className="mt-3 text-sm sm:text-base text-forest-600 max-w-xl leading-relaxed">
              Curate how many words enter your daily edition, save resonant entries to your personal
              folio, and explore living sentences generated on demand.
            </p>

            {/* Daily Word Goal Selector */}
            <div className="mt-6 border-t border-beige-200 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-forest-600">Daily Word Target</p>
                  <p className="text-lg font-semibold text-forest-900 tabular-nums mt-0.5">
                    {learnedTodayCount} of {settings.dailyGoal} learned today
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center gap-1 rounded-xl bg-beige-200/70 p-1">
                    {GOAL_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onUpdateDailyGoal(preset)}
                        className={`min-h-[36px] min-w-[36px] rounded-lg px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                          settings.dailyGoal === preset
                            ? 'bg-forest-900 text-beige-50'
                            : 'text-forest-700 hover:bg-white'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 rounded-xl border border-beige-300 bg-beige-50 p-1">
                    <button
                      type="button"
                      onClick={() => onUpdateDailyGoal(Math.max(1, settings.dailyGoal - 1))}
                      aria-label="Decrease daily word goal"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-forest-800 hover:bg-white transition-colors"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold tabular-nums text-forest-900">
                      {settings.dailyGoal}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateDailyGoal(Math.min(24, settings.dailyGoal + 1))}
                      aria-label="Increase daily word goal"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-forest-800 hover:bg-white transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-beige-200">
                <div
                  className="h-full rounded-full bg-forest-900 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Active Language Selector */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-forest-600 mr-1">Languages:</span>
                {LANGUAGES.map((lang) => {
                  const active = settings.selectedLanguages.includes(lang.code);
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => onToggleLanguage(lang.code)}
                      aria-pressed={active}
                      className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-forest-900 text-beige-50'
                          : 'border border-beige-300 bg-beige-50 text-forest-700 hover:bg-beige-100'
                      }`}
                    >
                      {lang.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Streak & Actions Footer */}
          <div className="mt-6 pt-5 border-t border-beige-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sakura-100 text-sakura-700">
                  <Flame className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs text-forest-600">Current Streak</p>
                  <p className="text-base font-semibold text-forest-900 tabular-nums">
                    {streak.currentStreak} {streak.currentStreak === 1 ? 'day' : 'days'}
                  </p>
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-1.5" aria-label="7-day streak history">
                {weekDays.map((day) => (
                  <div
                    key={day.key}
                    className={`flex flex-col items-center justify-center w-8 h-11 rounded-xl text-[11px] tabular-nums border ${
                      day.completed
                        ? 'border-sakura-300 bg-sakura-100 text-forest-900 font-semibold'
                        : day.isToday
                        ? 'border-forest-900 bg-white text-forest-900 font-medium'
                        : 'border-beige-200 bg-beige-50 text-forest-500'
                    }`}
                  >
                    <span>{day.dayShort}</span>
                    <span>{day.dayNum}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <PWAInstallButton variant="light" />
              <button
                type="button"
                onClick={onTriggerPopup}
                className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-sakura-200 px-4 py-2 text-sm font-semibold text-forest-950 hover:bg-sakura-300/70 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Pop-up Word</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Featured Dark Green Folio Card + Botanical Still Life */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl bg-forest-900 p-6 sm:p-8 text-beige-50 overflow-hidden">
          {featuredWord ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium text-sakura-200">
                    Featured Today · {LANGUAGE_MAP[featuredWord.language].name}
                  </p>
                  <button
                    type="button"
                    onClick={() => speakWord(featuredWord.word, featuredWord.language)}
                    aria-label={`Pronounce ${featuredWord.word}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-800 text-beige-100 hover:bg-forest-700 transition-colors"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <h2 className="font-display text-4xl sm:text-5xl font-semibold text-beige-50 mt-4 tracking-tight">
                  {featuredWord.word}
                </h2>
                <p className="font-mono text-xs text-sakura-200/90 mt-1.5">
                  {featuredWord.reading ? `${featuredWord.reading} · ` : ''}
                  {featuredWord.ipa}
                </p>

                <p className="mt-4 text-lg text-beige-100 leading-snug">{featuredWord.meaning}</p>
                <p className="mt-2 text-sm text-beige-300 leading-relaxed">{featuredWord.nuance}</p>
              </div>

              <div className="mt-6">
                <div className="relative h-36 w-full overflow-hidden rounded-2xl border border-forest-700/60">
                  <img
                    src="/src/assets/images/verbumdie_editorial_motif_1796063087651.jpg"
                    alt="Open dictionary with sakura blossom branch and fountain pen on travertine"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-950/75 via-forest-950/20 to-transparent" />
                  <p className="absolute bottom-3 left-4 right-4 text-xs text-beige-100 font-medium">
                    “{featuredWord.offlineExample}”
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onInspectWord(featuredWord)}
                    className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-sakura-200 px-4 py-2 text-sm font-semibold text-forest-950 hover:bg-sakura-100 transition-colors"
                  >
                    <Sparkles className="h-4 w-4 text-sakura-700" aria-hidden="true" />
                    <span>AI Sentence</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLearned(featuredWord.id)}
                    className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-beige-200/30 bg-forest-800 px-4 py-2 text-sm font-medium text-beige-50 hover:bg-forest-700 transition-colors"
                  >
                    <Check className="h-4 w-4 text-sakura-200" aria-hidden="true" />
                    <span>
                      {learnedTodayIds.has(featuredWord.id) ? 'Learned Today' : 'Mark Learned'}
                    </span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center">
              <p className="font-display text-2xl">Select a language to begin today’s edition.</p>
            </div>
          )}
        </div>
      </section>

      {/* Today's Word Queue */}
      <section aria-labelledby="daily-queue-heading">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-beige-300 pb-4">
          <div>
            <p className="text-xs font-medium text-forest-600">
              Daily Edition · {dailyWords.length} {dailyWords.length === 1 ? 'word' : 'words'}
            </p>
            <h2
              id="daily-queue-heading"
              className="font-display text-3xl font-semibold text-forest-900 mt-0.5"
            >
              Today’s Lexicon Queue
            </h2>
          </div>

          <button
            type="button"
            onClick={onGoToTest}
            className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-forest-900 px-4 py-2 text-sm font-medium text-forest-900 hover:bg-forest-900 hover:text-beige-50 transition-colors whitespace-nowrap"
          >
            <span>Open Scheduled Test</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {dailyWords.map((item) => {
            const lang = LANGUAGE_MAP[item.language];
            const isSaved = progress.savedIds.includes(item.id);
            const isLearnedToday = learnedTodayIds.has(item.id);

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                  isLearnedToday
                    ? 'border-sakura-300 bg-sakura-50/70'
                    : 'border-beige-300 bg-white hover:border-forest-700/40'
                }`}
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
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-forest-700 hover:bg-beige-100 transition-colors"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSave(item.id)}
                        aria-label={isSaved ? `Remove ${item.word} from saved` : `Save ${item.word}`}
                        aria-pressed={isSaved}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-forest-700 hover:bg-sakura-100 transition-colors"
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
                    <h3 className="font-display text-3xl font-semibold text-forest-900 group-hover:text-forest-700 transition-colors">
                      {item.word}
                    </h3>
                    <p className="font-mono text-xs text-forest-500 mt-1">
                      {item.reading ? `${item.reading} · ` : ''}
                      {item.ipa}
                    </p>
                    <p className="mt-3 text-sm font-medium text-forest-900 leading-snug">
                      {item.meaning}
                    </p>
                    <p className="mt-1.5 text-xs text-forest-600 line-clamp-2 leading-relaxed">
                      {item.nuance}
                    </p>
                  </button>
                </div>

                <div className="mt-5 pt-4 border-t border-beige-200 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectWord(item)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-medium text-forest-700 hover:bg-beige-100 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-sakura-700" aria-hidden="true" />
                    <span>AI Context</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleLearned(item.id)}
                    aria-pressed={isLearnedToday}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      isLearnedToday
                        ? 'bg-forest-900 text-beige-50'
                        : 'border border-beige-300 bg-beige-50 text-forest-900 hover:bg-forest-900 hover:text-beige-50'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isLearnedToday ? 'Learned' : 'Mark Learned'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
