import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, OFFLINE_DICTIONARY } from '../data/dictionary';
import {
  buildQuizQuestions,
  calculateStreak,
  DEFAULT_PROGRESS,
  DEFAULT_SETTINGS,
  filterDictionary,
  isTestDue,
  scoreQuiz,
  selectDailyWords,
} from './learningEngine';

test('dictionary includes English and Romanian and excludes Latin and Japanese', () => {
  const codes = LANGUAGES.map((l) => l.code);
  assert.ok(codes.includes('english'));
  assert.ok(codes.includes('romanian'));
  assert.equal(codes.includes('latin' as never), false);
  assert.equal(codes.includes('japanese' as never), false);

  const engCount = OFFLINE_DICTIONARY.filter((w) => w.language === 'english').length;
  const ronCount = OFFLINE_DICTIONARY.filter((w) => w.language === 'romanian').length;
  assert.equal(engCount, 16);
  assert.equal(ronCount, 16);
});

test('selectDailyWords respects user dailyGoal and selectedLanguages', () => {
  const settings = {
    ...DEFAULT_SETTINGS,
    dailyGoal: 4,
    selectedLanguages: ['english', 'romanian'] as const,
  };

  const words = selectDailyWords(
    OFFLINE_DICTIONARY,
    { ...settings, selectedLanguages: [...settings.selectedLanguages] },
    DEFAULT_PROGRESS,
    '2026-11-30'
  );

  assert.equal(words.length, 4);
  for (const word of words) {
    assert.ok(word.language === 'english' || word.language === 'romanian');
  }
  const uniqueLangs = new Set(words.map((w) => w.language));
  assert.equal(uniqueLangs.size, 2);
});

test('selectDailyWords preserves words learned today when goal changes or progress updates', () => {
  const todayKey = '2026-11-30';
  const progress = {
    ...DEFAULT_PROGRESS,
    learnedIds: ['eng-01', 'ron-02'],
    learnedDates: {
      [todayKey]: ['eng-01', 'ron-02'],
    },
  };

  const words = selectDailyWords(
    OFFLINE_DICTIONARY,
    { ...DEFAULT_SETTINGS, dailyGoal: 5 },
    progress,
    todayKey
  );

  assert.equal(words.length, 5);
  const ids = words.map((w) => w.id);
  assert.ok(ids.includes('eng-01'));
  assert.ok(ids.includes('ron-02'));
});

test('calculateStreak computes consecutive active days accurately', () => {
  const streak = calculateStreak(
    {
      '2026-11-28': ['eng-01'],
      '2026-11-29': ['fra-01'],
      '2026-11-30': ['ron-01'],
    },
    '2026-11-30'
  );

  assert.equal(streak.currentStreak, 3);
  assert.equal(streak.longestStreak, 3);
  assert.equal(streak.activeToday, true);

  const yesterdayOnly = calculateStreak(
    {
      '2026-11-28': ['eng-01'],
      '2026-11-29': ['fra-01'],
    },
    '2026-11-30'
  );
  assert.equal(yesterdayOnly.currentStreak, 2);
  assert.equal(yesterdayOnly.activeToday, false);
});

test('isTestDue honors cadence intervals such as every day or every 2 days', () => {
  const now = new Date(2026, 10, 30, 14, 0, 0);
  const yesterday = new Date(2026, 10, 29, 10, 0, 0).toISOString();
  const twoDaysAgo = new Date(2026, 10, 28, 10, 0, 0).toISOString();

  const dailyCheck = isTestDue(yesterday, 1, now);
  assert.equal(dailyCheck.due, true);
  assert.equal(dailyCheck.daysUntilNext, 0);

  const everyTwoDaysNotDue = isTestDue(yesterday, 2, now);
  assert.equal(everyTwoDaysNotDue.due, false);
  assert.equal(everyTwoDaysNotDue.daysUntilNext, 1);

  const everyTwoDaysDue = isTestDue(twoDaysAgo, 2, now);
  assert.equal(everyTwoDaysDue.due, true);
  assert.equal(everyTwoDaysDue.daysUntilNext, 0);
});

test('buildQuizQuestions and scoreQuiz generate 4 unique options and grade accurately', () => {
  const settings = {
    ...DEFAULT_SETTINGS,
    testWordCount: 6,
    testPool: 'all' as const,
  };
  const questions = buildQuizQuestions(OFFLINE_DICTIONARY, settings, DEFAULT_PROGRESS, 42);
  assert.equal(questions.length, 6);

  for (const q of questions) {
    assert.equal(q.options.length, 4);
    assert.ok(q.options.includes(q.correctAnswer));
    assert.equal(new Set(q.options).size, 4);
  }

  const answers: Record<string, string> = {};
  questions.forEach((q, i) => {
    answers[q.word.id] = i < 4 ? q.correctAnswer : 'incorrect-choice';
  });

  const result = scoreQuiz(questions, answers);
  assert.equal(result.score, 4);
  assert.equal(result.total, 6);
  assert.equal(result.percentage, 67);
  assert.equal(result.missedIds.length, 2);
});

test('filterDictionary filters by language, saved state, and search text', () => {
  const savedOnly = filterDictionary(OFFLINE_DICTIONARY, '', 'all', true, ['ron-01', 'eng-02']);
  assert.equal(savedOnly.length, 2);

  const searchResult = filterDictionary(OFFLINE_DICTIONARY, 'tihnă', 'romanian', false, []);
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].id, 'ron-02');
});
