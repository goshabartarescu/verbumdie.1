export type LanguageCode =
  | 'english'
  | 'romanian'
  | 'french'
  | 'italian'
  | 'spanish'
  | 'german';

export type DifficultyTier = 'Essential' | 'Refined' | 'Literary';

export interface LexiconWord {
  id: string;
  word: string;
  reading?: string;
  ipa: string;
  language: LanguageCode;
  partOfSpeech: string;
  meaning: string;
  nuance: string;
  offlineExample: string;
  offlineExampleTranslation: string;
  difficulty: DifficultyTier;
}

export type TestCadenceDays = 1 | 2 | 3 | 7;
export type TestPool = 'all' | 'learned' | 'saved';
export type WidgetStyle = 'lockscreen' | 'medium' | 'large';
export type WidgetTheme = 'forest' | 'beige' | 'sakura';
export type ContextTone = 'Literary' | 'Conversational' | 'Poetic' | 'Editorial';

export interface UserSettings {
  dailyGoal: number;
  selectedLanguages: LanguageCode[];
  testCadenceDays: TestCadenceDays;
  testWordCount: number;
  testPool: TestPool;
  widgetStyle: WidgetStyle;
  widgetTheme: WidgetTheme;
  widgetIntervalMinutes: number;
  widgetAutoPopup: boolean;
}

export interface AiContextResult {
  sentence: string;
  translation: string;
  grammarNote: string;
  pronunciationTip: string;
  tone: ContextTone;
  generatedAt: string;
}

export interface TestAttempt {
  id: string;
  completedAt: string;
  score: number;
  total: number;
  percentage: number;
  pool: TestPool;
  missedWordIds: string[];
}

export interface UserProgress {
  learnedIds: string[];
  savedIds: string[];
  learnedDates: Record<string, string[]>;
  lastTestedAt: string | null;
  testHistory: TestAttempt[];
  aiContexts: Record<string, AiContextResult>;
}

export interface QuizQuestion {
  word: LexiconWord;
  options: string[];
  correctAnswer: string;
}

export interface LanguageMeta {
  code: LanguageCode;
  name: string;
  nativeName: string;
  speechLang: string;
  scriptNote: string;
}
