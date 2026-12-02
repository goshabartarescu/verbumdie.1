import { LANGUAGE_MAP } from '../data/dictionary';
import { LanguageCode } from '../types/lexicon';

export function speakWord(text: string, language: LanguageCode): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANGUAGE_MAP[language].speechLang;
    utterance.rate = 0.88;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
