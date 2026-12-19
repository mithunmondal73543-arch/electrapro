import { getLanguageMetadata } from '../i18n/languages.ts';

export interface SpeechResult {
  supported: boolean;
  voiceMatched: boolean;
  usedLocale: string;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis cancellation errors
  }
}

export function findBestVoiceForLanguage(languageCode: string): {
  voice: SpeechSynthesisVoice | null;
  targetLocale: string;
  hasExactOrPrefixMatch: boolean;
} {
  const meta = getLanguageMetadata(languageCode);
  const targetLocale = meta.intlLocale;
  if (!isSpeechSynthesisSupported()) {
    return { voice: null, targetLocale, hasExactOrPrefixMatch: false };
  }

  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) {
    return { voice: null, targetLocale, hasExactOrPrefixMatch: false };
  }

  const normalizedTarget = targetLocale.toLowerCase();
  const baseLang = meta.code.toLowerCase();

  const exactMatch = voices.find((v) => v.lang.toLowerCase() === normalizedTarget);
  if (exactMatch) {
    return { voice: exactMatch, targetLocale, hasExactOrPrefixMatch: true };
  }

  const prefixMatch = voices.find((v) => v.lang.toLowerCase().startsWith(`${baseLang}-`) || v.lang.toLowerCase() === baseLang);
  if (prefixMatch) {
    return { voice: prefixMatch, targetLocale: prefixMatch.lang, hasExactOrPrefixMatch: true };
  }

  return { voice: null, targetLocale, hasExactOrPrefixMatch: false };
}

export function speakAssistantText(
  text: string,
  languageCode: string,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): SpeechResult {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    callbacks?.onEnd?.();
    return { supported: false, voiceMatched: false, usedLocale: 'en-US' };
  }

  stopSpeaking();

  const { voice, targetLocale, hasExactOrPrefixMatch } = findBestVoiceForLanguage(languageCode);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = targetLocale;
  if (voice) {
    utterance.voice = voice;
  }
  utterance.rate = 0.98;
  utterance.pitch = 1;

  utterance.onstart = () => callbacks?.onStart?.();
  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onError?.();

  try {
    window.speechSynthesis.speak(utterance);
  } catch {
    callbacks?.onError?.();
  }

  return {
    supported: true,
    voiceMatched: hasExactOrPrefixMatch,
    usedLocale: targetLocale,
  };
}
