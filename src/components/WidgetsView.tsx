import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Bookmark,
  ChevronRight,
  GraduationCap,
  Smartphone,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { LANGUAGE_MAP } from '../data/dictionary';
import {
  LexiconWord,
  UserSettings,
  WidgetStyle,
  WidgetTheme,
} from '../types/lexicon';
import { speakWord } from '../utils/speech';
import { PWAInstallButton } from './PWAInstallButton';

interface WidgetsViewProps {
  widgetWord: LexiconWord;
  settings: UserSettings;
  savedIds: string[];
  onUpdateWidgetConfig: (
    patch: Partial<
      Pick<
        UserSettings,
        'widgetStyle' | 'widgetTheme' | 'widgetIntervalMinutes' | 'widgetAutoPopup'
      >
    >
  ) => void;
  onNextWidgetWord: () => void;
  onTriggerPopup: () => void;
  onToggleSave: (wordId: string) => void;
  onInspectWord: (word: LexiconWord) => void;
}

const WIDGET_STYLES: { id: WidgetStyle; label: string }[] = [
  { id: 'lockscreen', label: 'Lock Screen' },
  { id: 'medium', label: 'Home Medium' },
  { id: 'large', label: 'Home Large' },
];

const WIDGET_THEMES: { id: WidgetTheme; label: string }[] = [
  { id: 'forest', label: 'Dark Green' },
  { id: 'beige', label: 'Light Beige' },
  { id: 'sakura', label: 'Sakura Mist' },
];

const INTERVAL_OPTIONS = [
  { mins: 15, label: 'Every 15 min' },
  { mins: 30, label: 'Every 30 min' },
  { mins: 60, label: 'Every hour' },
  { mins: 180, label: 'Every 3 hours' },
];

export const WidgetsView: React.FC<WidgetsViewProps> = ({
  widgetWord,
  settings,
  savedIds,
  onUpdateWidgetConfig,
  onNextWidgetWord,
  onTriggerPopup,
  onToggleSave,
  onInspectWord,
}) => {
  const [notifStatus, setNotifStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const lang = LANGUAGE_MAP[widgetWord.language];
  const isSaved = savedIds.includes(widgetWord.id);

  const requestSystemNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      new Notification(`VerbumDie · ${widgetWord.word}`, {
        body: `${lang.name} — ${widgetWord.meaning}`,
        icon: '/pwa-192x192.png',
      });
    }
  };

  const widgetThemeClasses: Record<WidgetTheme, string> = {
    forest: 'bg-forest-900 text-beige-50 border-forest-700',
    beige: 'bg-beige-50 text-forest-900 border-beige-300',
    sakura: 'bg-sakura-100 text-forest-950 border-sakura-300',
  };

  const mutedTextClasses: Record<WidgetTheme, string> = {
    forest: 'text-sakura-200',
    beige: 'text-forest-600',
    sakura: 'text-sakura-700',
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-beige-300 pb-6">
        <div>
          <p className="text-xs font-medium text-forest-600">iOS Widgets &amp; Pop-Up Cadence</p>
          <h1 className="font-display text-4xl font-semibold text-forest-900 mt-1">
            Words on Your Screen
          </h1>
          <p className="mt-2 text-sm text-forest-600 max-w-2xl leading-relaxed">
            Configure how VerbumDie surfaces words across iPhone Lock Screen, Home Screen widgets,
            and timed pop-up cards so vocabulary stays effortlessly visible all day.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton variant="light" />
          <button
            type="button"
            onClick={onTriggerPopup}
            className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-beige-50 hover:bg-forest-800 transition-colors whitespace-nowrap"
          >
            <Bell className="h-4 w-4 text-sakura-200" aria-hidden="true" />
            <span>Preview Word Pop-Up</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Interactive iPhone Widget Preview Frame */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-[360px] rounded-[44px] border-[8px] border-forest-950 bg-[#E6DDD0] p-5 shadow-xl">
            {/* iPhone Dynamic Island & Status */}
            <div className="flex items-center justify-between px-2 text-[11px] font-semibold text-forest-900">
              <span className="tabular-nums">9:41</span>
              <div className="h-6 w-24 rounded-full bg-forest-950" aria-hidden="true" />
              <span>5G</span>
            </div>

            {settings.widgetStyle === 'lockscreen' && (
              <div className="mt-6 space-y-4">
                <div className="text-center">
                  <p className="text-xs font-medium text-forest-700">Monday, November 30</p>
                  <p className="font-display text-6xl font-semibold text-forest-950 tabular-nums leading-none mt-1">
                    09:41
                  </p>
                </div>

                <div
                  className={`rounded-3xl border p-4 shadow-sm ${widgetThemeClasses[settings.widgetTheme]}`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={`font-semibold ${mutedTextClasses[settings.widgetTheme]}`}>
                      VerbumDie · {lang.name}
                    </span>
                    <span className="font-mono opacity-80">{widgetWord.ipa}</span>
                  </div>
                  <p className="font-display text-2xl font-semibold mt-1.5">{widgetWord.word}</p>
                  <p className="text-xs opacity-90 mt-0.5 leading-snug">{widgetWord.meaning}</p>
                </div>

                {/* Live Lock-Screen Pop-up Banner */}
                <div className="rounded-2xl border border-beige-300 bg-white/95 backdrop-blur-md p-3.5 shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/pwa-192x192.png"
                      alt="VerbumDie icon"
                      className="h-8 w-8 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-forest-900">
                        Word Pop-Up · {widgetWord.word}
                      </p>
                      <p className="text-[11px] text-forest-600 truncate">{widgetWord.meaning}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {settings.widgetStyle === 'medium' && (
              <div className="mt-6 space-y-4">
                <div
                  className={`rounded-3xl border p-5 shadow-sm ${widgetThemeClasses[settings.widgetTheme]}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-medium ${mutedTextClasses[settings.widgetTheme]}`}>
                      {lang.name} · {widgetWord.partOfSpeech}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakWord(widgetWord.word, widgetWord.language)}
                      aria-label={`Pronounce ${widgetWord.word}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10 hover:bg-black/20 transition-colors"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <h2 className="font-display text-3xl font-semibold mt-2">{widgetWord.word}</h2>
                  <p className="font-mono text-[11px] opacity-80 mt-0.5">{widgetWord.ipa}</p>
                  <p className="text-sm mt-2.5 leading-snug">{widgetWord.meaning}</p>
                </div>

                {/* Simulated iOS App Row */}
                <div className="grid grid-cols-4 gap-3 pt-2">
                  <div className="flex flex-col items-center gap-1">
                    <img
                      src="/pwa-192x192.png"
                      alt="VerbumDie app icon"
                      className="h-13 w-13 rounded-2xl object-cover shadow-sm"
                    />
                    <span className="text-[10px] font-medium text-forest-900">VerbumDie</span>
                  </div>
                  {[
                    { label: 'Dictionary', Icon: BookOpen },
                    { label: 'Saved', Icon: Bookmark },
                    { label: 'Quiz', Icon: GraduationCap },
                  ].map(({ label, Icon }) => (
                    <div key={label} className="flex flex-col items-center gap-1">
                      <div className="h-13 w-13 rounded-2xl bg-beige-50 border border-beige-300 flex items-center justify-center text-forest-700">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="text-[10px] text-forest-800">{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {settings.widgetStyle === 'large' && (
              <div className="mt-6">
                <div
                  className={`rounded-3xl border p-5 shadow-sm ${widgetThemeClasses[settings.widgetTheme]}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-medium ${mutedTextClasses[settings.widgetTheme]}`}>
                      Daily Lexicon · {lang.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleSave(widgetWord.id)}
                      aria-label={isSaved ? 'Remove bookmark' : 'Bookmark widget word'}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10"
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <h2 className="font-display text-4xl font-semibold mt-3">{widgetWord.word}</h2>
                  <p className="font-mono text-xs opacity-80 mt-1">{widgetWord.ipa}</p>
                  <p className="text-sm font-medium mt-3">{widgetWord.meaning}</p>
                  <p className="text-xs opacity-80 mt-2 leading-relaxed">{widgetWord.nuance}</p>

                  <div className="mt-4 pt-3 border-t border-current/15">
                    <p className="font-display text-base italic">“{widgetWord.offlineExample}”</p>
                    <p className="text-[11px] opacity-80 mt-1">
                      {widgetWord.offlineExampleTranslation}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Widget quick controls inside preview */}
            <div className="mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onInspectWord(widgetWord)}
                className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl bg-white px-3.5 py-1.5 text-xs font-medium text-forest-900 hover:bg-beige-50 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5 text-sakura-700" aria-hidden="true" />
                <span>AI Sentence</span>
              </button>
              <button
                type="button"
                onClick={onNextWidgetWord}
                className="inline-flex items-center gap-1 min-h-[40px] rounded-xl bg-forest-900 px-3.5 py-1.5 text-xs font-medium text-beige-50 hover:bg-forest-800 transition-colors"
              >
                <span>Cycle Word</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Widget Configuration Controls */}
        <div className="lg:col-span-6 space-y-6 rounded-3xl border border-beige-300 bg-white p-6 sm:p-8">
          <div>
            <h2 className="font-display text-2xl font-semibold text-forest-900">
              1. Widget Layout
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {WIDGET_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onUpdateWidgetConfig({ widgetStyle: style.id })}
                  aria-pressed={settings.widgetStyle === style.id}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    settings.widgetStyle === style.id
                      ? 'border-forest-900 bg-forest-900 text-beige-50'
                      : 'border-beige-300 bg-beige-50 text-forest-800 hover:bg-beige-100'
                  }`}
                >
                  {style.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-beige-200">
            <h2 className="font-display text-2xl font-semibold text-forest-900">
              2. Surface Palette
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {WIDGET_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onUpdateWidgetConfig({ widgetTheme: theme.id })}
                  aria-pressed={settings.widgetTheme === theme.id}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    settings.widgetTheme === theme.id
                      ? 'border-sakura-300 bg-sakura-200 text-forest-950'
                      : 'border-beige-300 bg-beige-50 text-forest-800 hover:bg-beige-100'
                  }`}
                >
                  {theme.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-beige-200">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-forest-900">
                  3. Pop-Up Word Frequency
                </h2>
                <p className="text-xs text-forest-600 mt-1">
                  Automatically surface a word card on screen while studying or via iOS notifications.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.widgetAutoPopup}
                onClick={() =>
                  onUpdateWidgetConfig({ widgetAutoPopup: !settings.widgetAutoPopup })
                }
                className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  settings.widgetAutoPopup
                    ? 'bg-forest-900 text-beige-50'
                    : 'border border-beige-300 bg-beige-50 text-forest-700'
                }`}
              >
                {settings.widgetAutoPopup ? 'Auto On' : 'Auto Off'}
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2">
              {INTERVAL_OPTIONS.map((opt) => (
                <button
                  key={opt.mins}
                  type="button"
                  onClick={() => onUpdateWidgetConfig({ widgetIntervalMinutes: opt.mins })}
                  aria-pressed={settings.widgetIntervalMinutes === opt.mins}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    settings.widgetIntervalMinutes === opt.mins
                      ? 'border-forest-900 bg-forest-900 text-beige-50'
                      : 'border-beige-300 bg-beige-50 text-forest-800 hover:bg-beige-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-beige-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-forest-600">
              <Smartphone className="h-4 w-4 text-forest-700 shrink-0" aria-hidden="true" />
              <span>
                Push status:{' '}
                <strong className="text-forest-900 capitalize">{notifStatus}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={requestSystemNotifications}
              className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-beige-300 bg-beige-50 px-4 py-2 text-xs font-semibold text-forest-900 hover:bg-beige-100 transition-colors"
            >
              <Bell className="h-3.5 w-3.5 text-sakura-700" aria-hidden="true" />
              <span>Enable Phone Pop-Up Alerts</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
