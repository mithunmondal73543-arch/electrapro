import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getLanguageMetadata } from '../i18n/languages.ts';
import { cn } from '../utils/formatters.ts';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructorLike = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructorLike | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructorLike;
    webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

interface VoiceChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendTranscript: (text: string) => Promise<boolean>;
  isSending: boolean;
  serverError?: string | null;
  isMuted: boolean;
  onToggleMute: () => void;
  isSpeaking: boolean;
  onStopSpeaking: () => void;
}

export function VoiceChatModal({
  isOpen,
  onClose,
  onSendTranscript,
  isSending,
  serverError = null,
  isMuted,
  onToggleMute,
  isSpeaking,
  onStopSpeaking,
}: VoiceChatModalProps) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const langMeta = getLanguageMetadata(i18n.language);

  const [speechSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionConstructor()));
  const [isRecording, setIsRecording] = useState(false);
  const [finalTranscript, setFinalTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>([8, 12, 16, 12, 8]);

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopAudioVisuals = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAudioLevels([8, 12, 16, 12, 8]);
  }, []);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      recognitionRef.current = null;
    }
    stopAudioVisuals();
    setIsRecording(false);
    setInterimTranscript('');
  }, [stopAudioVisuals]);

  const handleClose = useCallback(() => {
    stopRecording();
    if (!isSending) {
      setVoiceError(null);
      onClose();
    }
  }, [isSending, onClose, stopRecording]);

  useEffect(() => {
    if (!isOpen) {
      stopRecording();
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopRecording();
    };
  }, [isOpen, handleClose, stopRecording]);

  const startRecording = async () => {
    setVoiceError(null);
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setVoiceError(t('homeAssistant.voiceModal.unsupportedBrowser'));
      return;
    }

    onStopSpeaking();

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioContextRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 32;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const tick = () => {
            analyser.getByteFrequencyData(dataArray);
            const bars = [1, 2, 3, 4, 5].map((idx) => {
              const raw = dataArray[idx] || 0;
              return Math.max(6, Math.min(34, Math.round((raw / 255) * 34) + 6));
            });
            setAudioLevels(bars);
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        }
      }
    } catch (err) {
      stopAudioVisuals();
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setVoiceError(t('homeAssistant.voiceModal.permissionDenied'));
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setVoiceError(t('homeAssistant.voiceModal.noMicFound'));
      } else {
        setVoiceError(t('homeAssistant.voiceModal.micError'));
      }
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = langMeta.intlLocale;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let confirmed = '';
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            confirmed += text;
          } else {
            interim += text;
          }
        }
        if (confirmed.trim()) {
          setFinalTranscript((prev) => (prev ? `${prev.trim()} ${confirmed.trim()}` : confirmed.trim()));
        }
        setInterimTranscript(interim.trim());
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError(t('homeAssistant.voiceModal.permissionDenied'));
        } else if (event.error === 'audio-capture') {
          setVoiceError(t('homeAssistant.voiceModal.noMicFound'));
        } else if (event.error === 'no-speech') {
          setVoiceError(t('homeAssistant.voiceModal.noSpeechDetected'));
        } else if (event.error === 'network') {
          setVoiceError(t('homeAssistant.voiceModal.networkError'));
        } else {
          setVoiceError(t('homeAssistant.voiceModal.micError'));
        }
        stopRecording();
      };

      recognition.onend = () => {
        stopAudioVisuals();
        setIsRecording(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
    } catch {
      stopRecording();
      setVoiceError(t('homeAssistant.voiceModal.micError'));
    }
  };

  const combinedTranscript = interimTranscript
    ? `${finalTranscript ? `${finalTranscript} ` : ''}${interimTranscript}`
    : finalTranscript;

  const handleSend = async () => {
    const cleanText = combinedTranscript.trim();
    if (!cleanText || isSending) return;
    stopRecording();
    const ok = await onSendTranscript(cleanText);
    if (ok) {
      setFinalTranscript('');
      setInterimTranscript('');
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="fixed inset-0" onClick={handleClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#0F172A] max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2
              id={titleId}
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {t('homeAssistant.voiceModal.title')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {t('homeAssistant.voiceModal.subtitle', { language: langMeta.nativeName })}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t('common.close')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {!speechSupported ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <MicOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('homeAssistant.voiceModal.unsupportedTitle')}</span>
              </div>
              <p>{t('homeAssistant.voiceModal.unsupportedBrowser')}</p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5 text-center dark:border-slate-800 dark:bg-slate-900/60">
              {/* Real Audio-Level Visualizer — active ONLY when mic stream is genuinely open */}
              <div
                className="mx-auto mb-3 flex h-10 items-center justify-center gap-1.5"
                aria-hidden="true"
              >
                {audioLevels.map((height, idx) => (
                  <span
                    key={idx}
                    style={{ height: isRecording ? `${height}px` : '6px' }}
                    className={cn(
                      'w-1.5 rounded-full transition-[height] duration-75',
                      isRecording
                        ? 'bg-[#1E3A8A] dark:bg-blue-400'
                        : 'bg-slate-300 dark:bg-slate-700'
                    )}
                  />
                ))}
              </div>

              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {isRecording
                  ? t('homeAssistant.voiceModal.listeningNow')
                  : t('homeAssistant.voiceModal.readyToListen')}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                {!isRecording ? (
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => void startRecording()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    {t('homeAssistant.voiceModal.startRecording')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-xs font-medium text-white hover:bg-red-700 cursor-pointer whitespace-nowrap"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    {t('homeAssistant.voiceModal.stopRecording')}
                  </button>
                )}
              </div>
            </div>
          )}

          {(voiceError || serverError) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{voiceError || serverError}</span>
            </div>
          )}

          {/* Editable Transcript Preview */}
          <div>
            <label
              htmlFor="voice-transcript-editor"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t('homeAssistant.voiceModal.transcriptLabel')}
            </label>
            <textarea
              id="voice-transcript-editor"
              rows={3}
              value={combinedTranscript}
              onChange={(e) => {
                setInterimTranscript('');
                setFinalTranscript(e.target.value);
              }}
              placeholder={t('homeAssistant.voiceModal.transcriptPlaceholder')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          {/* Speaker Output Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white cursor-pointer"
            >
              {isMuted ? (
                <>
                  <VolumeX className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  {t('homeAssistant.controls.unmuteSpeaker')}
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  {t('homeAssistant.controls.muteSpeaker')}
                </>
              )}
            </button>
            {isSpeaking && (
              <button
                type="button"
                onClick={onStopSpeaking}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Square className="h-3 w-3" aria-hidden="true" />
                {t('homeAssistant.controls.stopSpeaking')}
              </button>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              {t('homeAssistant.voiceModal.useTextChat')}
            </button>

            <button
              type="button"
              disabled={!combinedTranscript.trim() || isSending}
              onClick={() => void handleSend()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {isSending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {t('homeAssistant.sending')}
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {t('homeAssistant.voiceModal.sendTranscript')}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
