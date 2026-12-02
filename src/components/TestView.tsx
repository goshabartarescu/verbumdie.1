import React, { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { LANGUAGE_MAP } from '../data/dictionary';
import {
  LexiconWord,
  QuizQuestion,
  TestAttempt,
  TestCadenceDays,
  TestPool,
  UserProgress,
  UserSettings,
} from '../types/lexicon';
import { buildQuizQuestions, isTestDue, scoreQuiz } from '../utils/learningEngine';
import { speakWord } from '../utils/speech';

interface TestViewProps {
  dictionary: LexiconWord[];
  settings: UserSettings;
  progress: UserProgress;
  onUpdateTestConfig: (patch: Partial<Pick<UserSettings, 'testCadenceDays' | 'testWordCount' | 'testPool'>>) => void;
  onRecordTestAttempt: (attempt: TestAttempt) => void;
  onToggleSave: (wordId: string) => void;
}

const CADENCE_OPTIONS: { days: TestCadenceDays; label: string; desc: string }[] = [
  { days: 1, label: 'Every Day', desc: 'Daily recall cadence' },
  { days: 2, label: 'Every 2 Days', desc: '48-hour spacing' },
  { days: 3, label: 'Every 3 Days', desc: '72-hour retention check' },
  { days: 7, label: 'Weekly', desc: '7-day synthesis review' },
];

const COUNT_OPTIONS = [3, 5, 10, 15, 20];

const POOL_OPTIONS: { id: TestPool; label: string }[] = [
  { id: 'all', label: 'Active Languages' },
  { id: 'learned', label: 'Learned Words' },
  { id: 'saved', label: 'Saved Words' },
];

export const TestView: React.FC<TestViewProps> = ({
  dictionary,
  settings,
  progress,
  onUpdateTestConfig,
  onRecordTestAttempt,
  onToggleSave,
}) => {
  const [phase, setPhase] = useState<'setup' | 'active' | 'results'>('setup');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [latestResult, setLatestResult] = useState<{
    score: number;
    total: number;
    percentage: number;
    missedIds: string[];
  } | null>(null);

  const dueStatus = isTestDue(progress.lastTestedAt, settings.testCadenceDays);

  const startTest = () => {
    const generated = buildQuizQuestions(dictionary, settings, progress, Date.now());
    setQuestions(generated);
    setCurrentIndex(0);
    setAnswers({});
    setLatestResult(null);
    setPhase('active');
  };

  const currentQuestion = questions[currentIndex];
  const selectedOption = currentQuestion ? answers[currentQuestion.word.id] : undefined;

  const handleSelectOption = (option: string) => {
    if (!currentQuestion || selectedOption) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.word.id]: option,
    }));
  };

  const handleAdvance = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      return;
    }

    const graded = scoreQuiz(questions, answers);
    setLatestResult(graded);
    onRecordTestAttempt({
      id: `test-${Date.now()}`,
      completedAt: new Date().toISOString(),
      score: graded.score,
      total: graded.total,
      percentage: graded.percentage,
      pool: settings.testPool,
      missedWordIds: graded.missedIds,
    });
    setPhase('results');
  };

  if (phase === 'active' && currentQuestion) {
    const lang = LANGUAGE_MAP[currentQuestion.word.language];
    const isAnswered = Boolean(selectedOption);

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between text-xs text-forest-600">
          <span className="tabular-nums font-medium">
            Question {currentIndex + 1} of {questions.length}
          </span>
          <span>
            {lang.name} · {currentQuestion.word.partOfSpeech}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-beige-200">
          <div
            className="h-full rounded-full bg-forest-900 transition-all duration-200"
            style={{ width: `${Math.round(((currentIndex + 1) / questions.length) * 100)}%` }}
          />
        </div>

        <section className="rounded-3xl border border-beige-300 bg-white p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-forest-600">Select the accurate meaning</p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-forest-900 mt-1.5">
                {currentQuestion.word.word}
              </h1>
              <p className="font-mono text-xs text-forest-500 mt-1.5">
                {currentQuestion.word.reading ? `${currentQuestion.word.reading} · ` : ''}
                {currentQuestion.word.ipa}
              </p>
            </div>
            <button
              type="button"
              onClick={() => speakWord(currentQuestion.word.word, currentQuestion.word.language)}
              aria-label={`Pronounce ${currentQuestion.word.word}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-beige-300 text-forest-800 hover:bg-beige-100 transition-colors"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-6 space-y-3">
            {currentQuestion.options.map((option) => {
              const isSelected = selectedOption === option;
              const isCorrect = option === currentQuestion.correctAnswer;

              let styleClass =
                'border-beige-300 bg-beige-50 text-forest-900 hover:border-forest-800 hover:bg-white';
              if (isAnswered) {
                if (isCorrect) {
                  styleClass = 'border-forest-900 bg-forest-900 text-beige-50';
                } else if (isSelected) {
                  styleClass = 'border-sakura-400 bg-sakura-100 text-forest-950';
                } else {
                  styleClass = 'border-beige-200 bg-beige-50/50 text-forest-500';
                }
              }

              return (
                <button
                  key={option}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(option)}
                  className={`w-full min-h-[52px] rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors flex items-center justify-between gap-3 ${styleClass}`}
                >
                  <span>{option}</span>
                  {isAnswered && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sakura-200" aria-hidden="true" />
                  )}
                  {isAnswered && isSelected && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-sakura-700" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className="mt-6 rounded-2xl border border-beige-200 bg-beige-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-forest-700 leading-relaxed">
                {currentQuestion.word.nuance}
              </p>
              <button
                type="button"
                onClick={handleAdvance}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-forest-900 px-5 py-2 text-sm font-medium text-beige-50 hover:bg-forest-800 transition-colors whitespace-nowrap shrink-0"
              >
                <span>
                  {currentIndex + 1 < questions.length ? 'Next Question' : 'Finish Assessment'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  if (phase === 'results' && latestResult) {
    const missedWords = questions
      .filter((q) => latestResult.missedIds.includes(q.word.id))
      .map((q) => q.word);

    const nextDue = isTestDue(new Date().toISOString(), settings.testCadenceDays);

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <section className="rounded-3xl bg-forest-900 p-6 sm:p-8 text-beige-50">
          <p className="text-xs font-medium text-sakura-200">Assessment Complete</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold mt-1.5 tabular-nums">
            {latestResult.score} / {latestResult.total} · {latestResult.percentage}%
          </h1>
          <p className="mt-3 text-sm text-beige-200 leading-relaxed">
            Your cadence is set to once every{' '}
            {settings.testCadenceDays === 1 ? 'day' : `${settings.testCadenceDays} days`}. Next
            scheduled review: <span className="font-semibold text-sakura-200">{nextDue.nextDateLabel}</span>.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={startTest}
              className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-sakura-200 px-5 py-2 text-sm font-semibold text-forest-950 hover:bg-sakura-100 transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Test Again</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-beige-200/30 bg-forest-800 px-5 py-2 text-sm font-medium text-beige-50 hover:bg-forest-700 transition-colors"
            >
              <span>Adjust Cadence</span>
            </button>
          </div>
        </section>

        {missedWords.length > 0 && (
          <section className="rounded-3xl border border-beige-300 bg-white p-6">
            <h2 className="font-display text-2xl font-semibold text-forest-900">
              Words to Revisit ({missedWords.length})
            </h2>
            <div className="mt-4 divide-y divide-beige-200">
              {missedWords.map((w) => {
                const isSaved = progress.savedIds.includes(w.id);
                return (
                  <div key={w.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-display text-xl font-semibold text-forest-900">
                        {w.word}{' '}
                        <span className="font-sans text-xs font-normal text-forest-600">
                          · {LANGUAGE_MAP[w.language].name}
                        </span>
                      </p>
                      <p className="text-sm text-forest-700">{w.meaning}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSave(w.id)}
                      className={`inline-flex items-center gap-1.5 min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        isSaved
                          ? 'border-sakura-300 bg-sakura-100 text-forest-900'
                          : 'border-beige-300 bg-beige-50 text-forest-900 hover:bg-beige-100'
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${isSaved ? 'fill-sakura-700 text-sakura-700' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-beige-300 pb-6">
        <div>
          <p className="text-xs font-medium text-forest-600">{dueStatus.label}</p>
          <h1 className="font-display text-4xl font-semibold text-forest-900 mt-1">
            Scheduled Vocabulary Tests
          </h1>
          <p className="mt-2 text-sm text-forest-600 max-w-2xl leading-relaxed">
            Choose how frequently VerbumDie tests your memory and exactly how many words each
            session covers.
          </p>
        </div>

        <button
          type="button"
          onClick={startTest}
          className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-forest-900 px-6 py-2.5 text-sm font-semibold text-beige-50 hover:bg-forest-800 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Start {settings.testWordCount}-Word Test</span>
          <ArrowRight className="h-4 w-4 text-sakura-200" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Configuration Panel */}
        <section className="lg:col-span-7 space-y-6 rounded-3xl border border-beige-300 bg-white p-6 sm:p-8">
          <div>
            <h2 className="font-display text-2xl font-semibold text-forest-900">
              1. Testing Cadence
            </h2>
            <p className="text-xs text-forest-600 mt-1">
              Set how often VerbumDie schedules a recall check.
            </p>
            <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CADENCE_OPTIONS.map((opt) => {
                const active = settings.testCadenceDays === opt.days;
                return (
                  <button
                    key={opt.days}
                    type="button"
                    onClick={() => onUpdateTestConfig({ testCadenceDays: opt.days })}
                    aria-pressed={active}
                    className={`rounded-2xl border p-3.5 text-left transition-colors min-h-[72px] ${
                      active
                        ? 'border-forest-900 bg-forest-900 text-beige-50'
                        : 'border-beige-300 bg-beige-50 text-forest-900 hover:bg-beige-100'
                    }`}
                  >
                    <p className="text-sm font-semibold">{opt.label}</p>
                    <p
                      className={`text-[11px] mt-1 ${
                        active ? 'text-sakura-200' : 'text-forest-600'
                      }`}
                    >
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-5 border-t border-beige-200">
            <h2 className="font-display text-2xl font-semibold text-forest-900">
              2. Words Per Assessment
            </h2>
            <p className="text-xs text-forest-600 mt-1">
              Choose the exact number of words to be tested on each session.
            </p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {COUNT_OPTIONS.map((count) => {
                const active = settings.testWordCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => onUpdateTestConfig({ testWordCount: count })}
                    aria-pressed={active}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-sakura-300 bg-sakura-200 text-forest-950'
                        : 'border-beige-300 bg-beige-50 text-forest-900 hover:bg-beige-100'
                    }`}
                  >
                    {count} words
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-5 border-t border-beige-200">
            <h2 className="font-display text-2xl font-semibold text-forest-900">
              3. Vocabulary Source
            </h2>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {POOL_OPTIONS.map((pool) => {
                const active = settings.testPool === pool.id;
                return (
                  <button
                    key={pool.id}
                    type="button"
                    onClick={() => onUpdateTestConfig({ testPool: pool.id })}
                    aria-pressed={active}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-forest-900 bg-forest-900 text-beige-50'
                        : 'border-beige-300 bg-beige-50 text-forest-800 hover:bg-beige-100'
                    }`}
                  >
                    {pool.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Cadence Summary & Recent History */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl bg-forest-900 p-6 text-beige-50">
            <div className="flex items-center gap-2.5 text-sakura-200 text-xs font-medium">
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>Cadence Schedule</span>
            </div>
            <h2 className="font-display text-3xl font-semibold mt-2">
              {dueStatus.due ? 'Assessment Due Today' : `Next Test: ${dueStatus.nextDateLabel}`}
            </h2>
            <p className="mt-2 text-sm text-beige-200 leading-relaxed">
              Configured for{' '}
              <span className="font-semibold text-beige-50 tabular-nums">
                {settings.testWordCount} words
              </span>{' '}
              every{' '}
              <span className="font-semibold text-beige-50 tabular-nums">
                {settings.testCadenceDays === 1 ? 'day' : `${settings.testCadenceDays} days`}
              </span>
              . You can also launch an unscheduled check whenever you like.
            </p>
          </div>

          <div className="rounded-3xl border border-beige-300 bg-white p-6">
            <h2 className="font-display text-2xl font-semibold text-forest-900">
              Recent Assessments
            </h2>
            {progress.testHistory.length === 0 ? (
              <p className="mt-2 text-sm text-forest-600">
                Complete your first assessment to build your retention log.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-beige-200">
                {progress.testHistory.slice(0, 5).map((attempt) => (
                  <li
                    key={attempt.id}
                    className="py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-forest-900 capitalize">
                        {attempt.pool} pool
                      </p>
                      <p className="text-xs text-forest-500">
                        {new Date(attempt.completedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                    <p className="font-mono text-sm font-semibold text-forest-900 tabular-nums">
                      {attempt.score}/{attempt.total} ({attempt.percentage}%)
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
