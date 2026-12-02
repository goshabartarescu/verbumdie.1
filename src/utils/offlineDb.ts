import { OFFLINE_DICTIONARY } from '../data/dictionary';
import { LexiconWord, UserProgress, UserSettings } from '../types/lexicon';
import { DEFAULT_PROGRESS, DEFAULT_SETTINGS } from './learningEngine';

const DB_NAME = 'verbumdie-offline-db';
const DB_VERSION = 2;
const DICT_STORE = 'dictionary';
const STATE_STORE = 'userState';

const SETTINGS_LS_KEY = 'verbumdie.settings.v1';
const PROGRESS_LS_KEY = 'verbumdie.progress.v1';

const VALID_WORD_IDS = new Set(OFFLINE_DICTIONARY.map((w) => w.id));
const VALID_LANGUAGES = new Set(OFFLINE_DICTIONARY.map((w) => w.language));

function sanitizeSettings(settings: UserSettings): UserSettings {
  const validLangs = settings.selectedLanguages.filter((lang) => VALID_LANGUAGES.has(lang));
  return {
    ...DEFAULT_SETTINGS,
    ...settings,
    selectedLanguages:
      validLangs.length > 0 ? validLangs : DEFAULT_SETTINGS.selectedLanguages,
  };
}

function sanitizeProgress(progress: UserProgress): UserProgress {
  const savedIds = progress.savedIds.filter((id) => VALID_WORD_IDS.has(id));
  const learnedIds = progress.learnedIds.filter((id) => VALID_WORD_IDS.has(id));
  const learnedDates: Record<string, string[]> = {};
  for (const [dateKey, ids] of Object.entries(progress.learnedDates ?? {})) {
    const valid = ids.filter((id) => VALID_WORD_IDS.has(id));
    if (valid.length > 0) learnedDates[dateKey] = valid;
  }
  return {
    ...DEFAULT_PROGRESS,
    ...progress,
    savedIds: savedIds.length > 0 ? savedIds : DEFAULT_PROGRESS.savedIds,
    learnedIds,
    learnedDates,
  };
}

export interface OfflineDatabaseSnapshot {
  dictionary: LexiconWord[];
  settings: UserSettings;
  progress: UserProgress;
  storageEngine: 'IndexedDB' | 'LocalStorage';
  wordCount: number;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DICT_STORE)) {
        const store = db.createObjectStore(DICT_STORE, { keyPath: 'id' });
        store.createIndex('language', 'language', { unique: false });
      }
      if (!db.objectStoreNames.contains(STATE_STORE)) {
        db.createObjectStore(STATE_STORE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readFromLocalStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function writeToLocalStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in restricted sandboxes
  }
}

export async function initializeOfflineDatabase(): Promise<OfflineDatabaseSnapshot> {
  const lsSettings = sanitizeSettings(
    readFromLocalStorage<UserSettings>(SETTINGS_LS_KEY, DEFAULT_SETTINGS)
  );
  const lsProgress = sanitizeProgress(
    readFromLocalStorage<UserProgress>(PROGRESS_LS_KEY, DEFAULT_PROGRESS)
  );

  try {
    const db = await openDatabase();

    // Sync unified multi-language dictionary store whenever entries change
    const existingWords = await new Promise<LexiconWord[]>((resolve, reject) => {
      const tx = db.transaction(DICT_STORE, 'readonly');
      const req = tx.objectStore(DICT_STORE).getAll();
      req.onsuccess = () => resolve((req.result as LexiconWord[]) ?? []);
      req.onerror = () => reject(req.error);
    });

    const existingIds = new Set(existingWords.map((w) => w.id));
    const needsReseed =
      existingWords.length !== OFFLINE_DICTIONARY.length ||
      OFFLINE_DICTIONARY.some((w) => !existingIds.has(w.id));

    if (needsReseed) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(DICT_STORE, 'readwrite');
        const store = tx.objectStore(DICT_STORE);
        store.clear();
        for (const word of OFFLINE_DICTIONARY) {
          store.put(word);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }

    const dictionary = await new Promise<LexiconWord[]>((resolve, reject) => {
      const tx = db.transaction(DICT_STORE, 'readonly');
      const req = tx.objectStore(DICT_STORE).getAll();
      req.onsuccess = () => resolve((req.result as LexiconWord[]) ?? OFFLINE_DICTIONARY);
      req.onerror = () => reject(req.error);
    });

    const savedSettings = await new Promise<UserSettings | null>((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readonly');
      const req = tx.objectStore(STATE_STORE).get('settings');
      req.onsuccess = () => resolve(req.result?.value ?? null);
      req.onerror = () => reject(req.error);
    });

    const savedProgress = await new Promise<UserProgress | null>((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readonly');
      const req = tx.objectStore(STATE_STORE).get('progress');
      req.onsuccess = () => resolve(req.result?.value ?? null);
      req.onerror = () => reject(req.error);
    });

    const mergedSettings = sanitizeSettings(
      savedSettings ? { ...DEFAULT_SETTINGS, ...savedSettings } : lsSettings
    );
    const mergedProgress = sanitizeProgress(
      savedProgress ? { ...DEFAULT_PROGRESS, ...savedProgress } : lsProgress
    );

    await persistUserState(mergedSettings, mergedProgress);

    const finalDict = dictionary.length > 0 ? dictionary : OFFLINE_DICTIONARY;
    return {
      dictionary: finalDict,
      settings: mergedSettings,
      progress: mergedProgress,
      storageEngine: 'IndexedDB',
      wordCount: finalDict.length,
    };
  } catch {
    return {
      dictionary: OFFLINE_DICTIONARY,
      settings: lsSettings,
      progress: lsProgress,
      storageEngine: 'LocalStorage',
      wordCount: OFFLINE_DICTIONARY.length,
    };
  }
}

export async function persistUserState(
  settings: UserSettings,
  progress: UserProgress
): Promise<void> {
  writeToLocalStorage(SETTINGS_LS_KEY, settings);
  writeToLocalStorage(PROGRESS_LS_KEY, progress);

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readwrite');
      const store = tx.objectStore(STATE_STORE);
      store.put({ key: 'settings', value: settings });
      store.put({ key: 'progress', value: progress });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // LocalStorage mirror already persisted
  }
}
