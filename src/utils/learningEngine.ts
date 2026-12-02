import {
  LanguageCode,
  LexiconWord,
  QuizQuestion,
  TestCadenceDays,
  UserProgress,
  UserSettings,
} from '../types/lexicon';

export const DEFAULT_SETTINGS: UserSettings = {
  dailyGoal: 5,
  selectedLanguages: ['english', 'romanian', 'french', 'italian'],
  testCadenceDays: 2,
  testWordCount: 5,
  testPool: 'all',
  widgetStyle: 'medium',
  widgetTheme: 'forest',
  widgetIntervalMinutes: 30,
  widgetAutoPopup: false,
};

export const DEFAULT_PROGRESS: UserProgress = {
  learnedIds: [],
  savedIds: ['eng-01', 'ron-01', 'fra-01'],
  learnedDates: {},
  lastTestedAt: null,
  testHistory: [],
  aiContexts: {},
};

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function calculateStreak(
  learnedDates: Record<string, string[]>,
  todayKey: string = getLocalDateKey()
): { currentStreak: number; longestStreak: number; activeToday: boolean } {
  const activeDays = Object.keys(learnedDates)
    .filter((k) => Array.isArray(learnedDates[k]) && learnedDates[k].length > 0)
    .sort();

  if (activeDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeToday: false };
  }

  const activeSet = new Set(activeDays);
  const activeToday = activeSet.has(todayKey);

  // Current streak counts backward from today if active today, else from yesterday if active yesterday
  let cursor = activeToday ? todayKey : shiftDateKey(todayKey, -1);
  let currentStreak = 0;
  while (activeSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  // Longest streak across all recorded dates
  let longestStreak = 0;
  let running = 0;
  let prevDay: string | null = null;
  for (const day of activeDays) {
    if (prevDay && shiftDateKey(prevDay, 1) === day) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) {
      longestStreak = running;
    }
    prevDay = day;
  }

  return { currentStreak, longestStreak, activeToday };
}

export function selectDailyWords(
  dictionary: LexiconWord[],
  settings: UserSettings,
  progress: UserProgress,
  todayKey: string = getLocalDateKey()
): LexiconWord[] {
  const activeLangs =
    settings.selectedLanguages.length > 0
      ? new Set(settings.selectedLanguages)
      : new Set<LanguageCode>(['english', 'romanian', 'french', 'italian', 'spanish', 'german']);

  const pool = dictionary.filter((w) => activeLangs.has(w.language));
  const goal = Math.max(1, Math.min(30, settings.dailyGoal));

  if (pool.length === 0) return [];

  const learnedTodaySet = new Set(progress.learnedDates[todayKey] ?? []);
  const learnedEverSet = new Set(progress.learnedIds);

  // Keep words learned today at the front so the daily queue never vanishes as user checks them off
  const learnedTodayWords = pool.filter((w) => learnedTodaySet.has(w.id));
  const remainingSlots = Math.max(0, goal - learnedTodayWords.length);

  // Group remaining candidates by language and round-robin so multi-language users get balanced variety
  const langOrder = Array.from(activeLangs).sort(
    (a, b) => hashString(`${todayKey}:${a}`) - hashString(`${todayKey}:${b}`)
  );

  const buckets = new Map<LanguageCode, LexiconWord[]>();
  for (const lang of langOrder) {
    const langCandidates = pool
      .filter((w) => w.language === lang && !learnedTodaySet.has(w.id))
      .sort((a, b) => {
        const aLearned = learnedEverSet.has(a.id) ? 1 : 0;
        const bLearned = learnedEverSet.has(b.id) ? 1 : 0;
        if (aLearned !== bLearned) return aLearned - bLearned;
        return hashString(`${todayKey}:${a.id}`) - hashString(`${todayKey}:${b.id}`);
      });
    buckets.set(lang, langCandidates);
  }

  const picked: LexiconWord[] = [];
  let round = 0;
  while (picked.length < remainingSlots) {
    let addedInRound = false;
    for (const lang of langOrder) {
      const list = buckets.get(lang) ?? [];
      if (round < list.length) {
        picked.push(list[round]);
        addedInRound = true;
        if (picked.length >= remainingSlots) break;
      }
    }
    if (!addedInRound) break;
    round += 1;
  }

  return [...learnedTodayWords.slice(0, goal), ...picked];
}

export function isTestDue(
  lastTestedAt: string | null,
  cadenceDays: TestCadenceDays,
  now: Date = new Date()
): { due: boolean; daysUntilNext: number; label: string; nextDateLabel: string } {
  if (!lastTestedAt) {
    return {
      due: true,
      daysUntilNext: 0,
      label: 'Ready for your first assessment',
      nextDateLabel: 'Today',
    };
  }

  const lastDate = new Date(lastTestedAt);
  if (Number.isNaN(lastDate.getTime())) {
    return {
      due: true,
      daysUntilNext: 0,
      label: 'Assessment ready',
      nextDateLabel: 'Today',
    };
  }

  const lastMidnight = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate());
  const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const elapsedDays = Math.floor(
    (nowMidnight.getTime() - lastMidnight.getTime()) / (1000 * 60 * 60 * 24)
  );
  const daysUntilNext = Math.max(0, cadenceDays - elapsedDays);

  const nextDate = new Date(lastMidnight);
  nextDate.setDate(nextDate.getDate() + cadenceDays);
  const nextDateLabel = nextDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  if (daysUntilNext === 0) {
    return {
      due: true,
      daysUntilNext: 0,
      label: 'Scheduled test due today',
      nextDateLabel: 'Today',
    };
  }

  return {
    due: false,
    daysUntilNext,
    label:
      daysUntilNext === 1
        ? 'Next scheduled test tomorrow'
        : `Next scheduled test in ${daysUntilNext} days`,
    nextDateLabel,
  };
}

export function buildQuizQuestions(
  dictionary: LexiconWord[],
  settings: UserSettings,
  progress: UserProgress,
  seed: number = Date.now()
): QuizQuestion[] {
  const activeLangs =
    settings.selectedLanguages.length > 0
      ? new Set(settings.selectedLanguages)
      : new Set<LanguageCode>(['english', 'romanian', 'french', 'italian', 'spanish', 'german']);

  let pool: LexiconWord[] = [];
  if (settings.testPool === 'saved') {
    const savedSet = new Set(progress.savedIds);
    pool = dictionary.filter((w) => savedSet.has(w.id));
  } else if (settings.testPool === 'learned') {
    const learnedSet = new Set(progress.learnedIds);
    pool = dictionary.filter((w) => learnedSet.has(w.id));
  } else {
    pool = dictionary.filter((w) => activeLangs.has(w.language));
  }

  if (pool.length === 0) {
    pool = dictionary.filter((w) => activeLangs.has(w.language));
  }
  if (pool.length === 0) {
    pool = [...dictionary];
  }

  const orderedPool = [...pool].sort(
    (a, b) => hashString(`${seed}:${a.id}`) - hashString(`${seed}:${b.id}`)
  );
  const targetCount = Math.max(1, Math.min(orderedPool.length, settings.testWordCount));
  const selected = orderedPool.slice(0, targetCount);

  return selected.map((word, idx) => {
    const sameLangDistractors = dictionary.filter(
      (candidate) =>
        candidate.id !== word.id &&
        candidate.meaning !== word.meaning &&
        candidate.language === word.language
    );
    const otherDistractors = dictionary.filter(
      (candidate) =>
        candidate.id !== word.id &&
        candidate.meaning !== word.meaning &&
        candidate.language !== word.language
    );

    const sortedDistractors = [
      ...sameLangDistractors.sort(
        (a, b) => hashString(`${seed}:${idx}:${a.id}`) - hashString(`${seed}:${idx}:${b.id}`)
      ),
      ...otherDistractors.sort(
        (a, b) => hashString(`${seed}:${idx}:${a.id}`) - hashString(`${seed}:${idx}:${b.id}`)
      ),
    ];

    const distractorMeanings: string[] = [];
    for (const d of sortedDistractors) {
      if (!distractorMeanings.includes(d.meaning)) {
        distractorMeanings.push(d.meaning);
      }
      if (distractorMeanings.length === 3) break;
    }

    const options = [word.meaning, ...distractorMeanings].sort(
      (a, b) => hashString(`${seed}:${word.id}:${a}`) - hashString(`${seed}:${word.id}:${b}`)
    );

    return {
      word,
      options,
      correctAnswer: word.meaning,
    };
  });
}

export function scoreQuiz(
  questions: QuizQuestion[],
  answers: Record<string, string>
): { score: number; total: number; percentage: number; missedIds: string[] } {
  const total = questions.length;
  if (total === 0) {
    return { score: 0, total: 0, percentage: 0, missedIds: [] };
  }

  let score = 0;
  const missedIds: string[] = [];

  for (const q of questions) {
    if (answers[q.word.id] === q.correctAnswer) {
      score += 1;
    } else {
      missedIds.push(q.word.id);
    }
  }

  return {
    score,
    total,
    percentage: Math.round((score / total) * 100),
    missedIds,
  };
}

export function filterDictionary(
  dictionary: LexiconWord[],
  query: string,
  language: LanguageCode | 'all',
  savedOnly: boolean,
  savedIds: string[]
): LexiconWord[] {
  const normalized = query.trim().toLowerCase();
  const savedSet = new Set(savedIds);

  return dictionary.filter((entry) => {
    if (language !== 'all' && entry.language !== language) return false;
    if (savedOnly && !savedSet.has(entry.id)) return false;
    if (!normalized) return true;

    return (
      entry.word.toLowerCase().includes(normalized) ||
      (entry.reading?.toLowerCase().includes(normalized) ?? false) ||
      entry.meaning.toLowerCase().includes(normalized) ||
      entry.nuance.toLowerCase().includes(normalized) ||
      entry.language.toLowerCase().includes(normalized)
    );
  });
}
