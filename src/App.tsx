import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  CalendarCheck,
  GraduationCap,
  LayoutGrid,
  WifiOff,
} from 'lucide-react';
import { OFFLINE_DICTIONARY } from './data/dictionary';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  AiContextResult,
  LanguageCode,
  LexiconWord,
  TestAttempt,
  UserProgress,
  UserSettings,
} from './types/lexicon';
import {
  DEFAULT_PROGRESS,
  DEFAULT_SETTINGS,
  getLocalDateKey,
  selectDailyWords,
} from './utils/learningEngine';
import { initializeOfflineDatabase, persistUserState } from './utils/offlineDb';
import { DictionaryView } from './components/DictionaryView';
import { SavedView } from './components/SavedView';
import { TestView } from './components/TestView';
import { TodayView } from './components/TodayView';
import { WidgetPopupToast } from './components/WidgetPopupToast';
import { WidgetsView } from './components/WidgetsView';
import { WordDetailModal } from './components/WordDetailModal';

type AppTab = 'today' | 'dictionary' | 'saved' | 'test' | 'widgets';

const NAV_ITEMS: { id: AppTab; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'today', label: 'Today', mobileLabel: 'Today', icon: CalendarCheck },
  { id: 'dictionary', label: 'Dictionary', mobileLabel: 'Lexicon', icon: BookOpen },
  { id: 'saved', label: 'Saved', mobileLabel: 'Saved', icon: Bookmark },
  { id: 'test', label: 'Test', mobileLabel: 'Test', icon: GraduationCap },
  { id: 'widgets', label: 'Widgets', mobileLabel: 'Widgets', icon: LayoutGrid },
];

export default function App() {
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [dictionary, setDictionary] = useState<LexiconWord[]>(OFFLINE_DICTIONARY);
  const [storageEngine, setStorageEngine] = useState<'IndexedDB' | 'LocalStorage'>('IndexedDB');
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState<UserProgress>(DEFAULT_PROGRESS);
  const [dbReady, setDbReady] = useState(false);

  const [inspectedWord, setInspectedWord] = useState<LexiconWord | null>(null);
  const [widgetIndex, setWidgetIndex] = useState(0);
  const [popupWord, setPopupWord] = useState<LexiconWord | null>(null);

  useEffect(() => {
    let mounted = true;
    initializeOfflineDatabase().then((snapshot) => {
      if (!mounted) return;
      setDictionary(snapshot.dictionary);
      setSettings(snapshot.settings);
      setProgress(snapshot.progress);
      setStorageEngine(snapshot.storageEngine);
      setDbReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!dbReady) return;
    persistUserState(settings, progress);
  }, [settings, progress, dbReady]);

  const todayKey = getLocalDateKey();

  const dailyWords = useMemo(
    () => selectDailyWords(dictionary, settings, progress, todayKey),
    [dictionary, settings, progress, todayKey]
  );

  const widgetPool = useMemo(() => {
    const activeSet = new Set(settings.selectedLanguages);
    const filtered = dictionary.filter((w) => activeSet.has(w.language));
    return filtered.length > 0 ? filtered : dictionary;
  }, [dictionary, settings.selectedLanguages]);

  const currentWidgetWord =
    dailyWords[widgetIndex % Math.max(1, dailyWords.length)] ??
    widgetPool[widgetIndex % Math.max(1, widgetPool.length)] ??
    dictionary[0];

  const triggerPopup = useCallback(() => {
    setPopupWord(currentWidgetWord);
  }, [currentWidgetWord]);

  const advancePopupWord = useCallback(() => {
    const nextIdx = widgetIndex + 1;
    setWidgetIndex(nextIdx);
    const pool = dailyWords.length > 0 ? dailyWords : widgetPool;
    const nextWord = pool[nextIdx % Math.max(1, pool.length)] ?? dictionary[0];
    setPopupWord(nextWord);
  }, [widgetIndex, dailyWords, widgetPool, dictionary]);

  useEffect(() => {
    if (!settings.widgetAutoPopup) return;
    const ms = Math.max(60_000, settings.widgetIntervalMinutes * 60_000);
    const timer = window.setInterval(() => {
      triggerPopup();
    }, ms);
    return () => window.clearInterval(timer);
  }, [settings.widgetAutoPopup, settings.widgetIntervalMinutes, triggerPopup]);

  const handleUpdateDailyGoal = (goal: number) => {
    setSettings((prev) => ({
      ...prev,
      dailyGoal: Math.max(1, Math.min(30, goal)),
    }));
  };

  const handleToggleLanguage = (code: LanguageCode) => {
    setSettings((prev) => {
      const exists = prev.selectedLanguages.includes(code);
      if (exists && prev.selectedLanguages.length === 1) {
        return prev; // Keep at least one active language
      }
      const next = exists
        ? prev.selectedLanguages.filter((l) => l !== code)
        : [...prev.selectedLanguages, code];
      return { ...prev, selectedLanguages: next };
    });
  };

  const handleToggleSave = (wordId: string) => {
    setProgress((prev) => {
      const exists = prev.savedIds.includes(wordId);
      return {
        ...prev,
        savedIds: exists
          ? prev.savedIds.filter((id) => id !== wordId)
          : [...prev.savedIds, wordId],
      };
    });
  };

  const handleToggleLearned = (wordId: string) => {
    const key = getLocalDateKey();
    setProgress((prev) => {
      const todayList = prev.learnedDates[key] ?? [];
      const learnedToday = todayList.includes(wordId);

      const nextTodayList = learnedToday
        ? todayList.filter((id) => id !== wordId)
        : [...todayList, wordId];

      const nextLearnedDates = { ...prev.learnedDates };
      if (nextTodayList.length > 0) {
        nextLearnedDates[key] = nextTodayList;
      } else {
        delete nextLearnedDates[key];
      }

      const nextLearnedIds = learnedToday
        ? prev.learnedIds
        : prev.learnedIds.includes(wordId)
        ? prev.learnedIds
        : [...prev.learnedIds, wordId];

      return {
        ...prev,
        learnedIds: nextLearnedIds,
        learnedDates: nextLearnedDates,
      };
    });
  };

  const handleSaveAiContext = (wordId: string, context: AiContextResult) => {
    setProgress((prev) => ({
      ...prev,
      aiContexts: {
        ...prev.aiContexts,
        [wordId]: context,
      },
    }));
  };

  const handleUpdateTestConfig = (
    patch: Partial<Pick<UserSettings, 'testCadenceDays' | 'testWordCount' | 'testPool'>>
  ) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleRecordTestAttempt = (attempt: TestAttempt) => {
    setProgress((prev) => ({
      ...prev,
      lastTestedAt: attempt.completedAt,
      testHistory: [attempt, ...prev.testHistory].slice(0, 20),
    }));
  };

  const handleUpdateWidgetConfig = (
    patch: Partial<
      Pick<
        UserSettings,
        'widgetStyle' | 'widgetTheme' | 'widgetIntervalMinutes' | 'widgetAutoPopup'
      >
    >
  ) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="min-h-dvh bg-beige-100 text-forest-900 flex flex-col">
      {/* Desktop Header: Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-beige-300 bg-beige-100/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('today');
            }}
            className="font-display text-2xl font-semibold tracking-tight text-forest-900 whitespace-nowrap shrink-0"
          >
            VerbumDie
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-forest-700"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-sakura-400 text-forest-950 font-semibold'
                      : 'border-transparent hover:text-forest-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('test')}
              className="min-h-[40px] rounded-xl bg-forest-900 px-4 py-2 text-xs sm:text-sm font-medium text-beige-50 hover:bg-forest-800 transition-colors whitespace-nowrap shrink-0"
            >
              Daily Test
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main id="top" className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 sm:pt-10 pb-24 md:pb-14">
        {activeTab === 'today' && (
          <TodayView
            dailyWords={dailyWords}
            settings={settings}
            progress={progress}
            onUpdateDailyGoal={handleUpdateDailyGoal}
            onToggleLanguage={handleToggleLanguage}
            onToggleLearned={handleToggleLearned}
            onToggleSave={handleToggleSave}
            onInspectWord={(w) => setInspectedWord(w)}
            onGoToTest={() => setActiveTab('test')}
            onTriggerPopup={triggerPopup}
          />
        )}

        {activeTab === 'dictionary' && (
          <DictionaryView
            dictionary={dictionary}
            storageEngine={storageEngine}
            savedIds={progress.savedIds}
            learnedIds={progress.learnedIds}
            selectedLanguages={settings.selectedLanguages}
            onToggleLanguage={handleToggleLanguage}
            onToggleSave={handleToggleSave}
            onToggleLearned={handleToggleLearned}
            onInspectWord={(w) => setInspectedWord(w)}
          />
        )}

        {activeTab === 'saved' && (
          <SavedView
            dictionary={dictionary}
            savedIds={progress.savedIds}
            onToggleSave={handleToggleSave}
            onInspectWord={(w) => setInspectedWord(w)}
            onPracticeSaved={() => {
              setSettings((prev) => ({ ...prev, testPool: 'saved' }));
              setActiveTab('test');
            }}
            onBrowseDictionary={() => setActiveTab('dictionary')}
          />
        )}

        {activeTab === 'test' && (
          <TestView
            dictionary={dictionary}
            settings={settings}
            progress={progress}
            onUpdateTestConfig={handleUpdateTestConfig}
            onRecordTestAttempt={handleRecordTestAttempt}
            onToggleSave={handleToggleSave}
          />
        )}

        {activeTab === 'widgets' && currentWidgetWord && (
          <WidgetsView
            widgetWord={currentWidgetWord}
            settings={settings}
            savedIds={progress.savedIds}
            onUpdateWidgetConfig={handleUpdateWidgetConfig}
            onNextWidgetWord={() => setWidgetIndex((i) => i + 1)}
            onTriggerPopup={triggerPopup}
            onToggleSave={handleToggleSave}
            onInspectWord={(w) => setInspectedWord(w)}
          />
        )}
      </main>

      {/* Quiet Editorial Footer (Desktop) */}
      <footer className="hidden md:block border-t border-beige-300 bg-beige-50/70">
        <div className="mx-auto max-w-6xl px-6 py-5 flex items-center justify-between text-xs text-forest-600">
          <span>VerbumDie · Offline Multi-Language Lexicon</span>
          <span>6 integrated languages · Stored locally in {storageEngine}</span>
        </div>
      </footer>

      {/* Mobile Bottom Thumb-Zone Navigation (56px-64px, within 15% cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-beige-300 bg-beige-50/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  active ? 'text-forest-950 font-semibold' : 'text-forest-500'
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${active ? 'text-sakura-700' : ''}`}
                  aria-hidden="true"
                />
                <span className="text-[10px] tracking-tight mt-1">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Status Banner when disconnected */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-5 left-4 z-40 flex items-center gap-2 rounded-xl border border-forest-800 bg-forest-900 px-3.5 py-2 text-xs font-medium text-beige-50 shadow-lg"
        >
          <WifiOff className="h-3.5 w-3.5 text-sakura-200" aria-hidden="true" />
          <span>Offline Mode · Dictionary &amp; progress active</span>
        </div>
      )}

      {/* Floating Word Pop-up Widget */}
      <WidgetPopupToast
        word={popupWord}
        isSaved={popupWord ? progress.savedIds.includes(popupWord.id) : false}
        isLearned={
          popupWord
            ? (progress.learnedDates[todayKey] ?? []).includes(popupWord.id)
            : false
        }
        onDismiss={() => setPopupWord(null)}
        onNextWord={advancePopupWord}
        onToggleSave={handleToggleSave}
        onMarkLearned={handleToggleLearned}
        onInspect={(word) => {
          setPopupWord(null);
          setInspectedWord(word);
        }}
      />

      {/* Word Detail & AI Context Modal */}
      <WordDetailModal
        word={inspectedWord}
        isSaved={inspectedWord ? progress.savedIds.includes(inspectedWord.id) : false}
        isLearned={
          inspectedWord
            ? (progress.learnedDates[todayKey] ?? []).includes(inspectedWord.id)
            : false
        }
        cachedAiContext={inspectedWord ? progress.aiContexts[inspectedWord.id] : undefined}
        onClose={() => setInspectedWord(null)}
        onToggleSave={handleToggleSave}
        onToggleLearned={handleToggleLearned}
        onSaveAiContext={handleSaveAiContext}
      />
    </div>
  );
}
