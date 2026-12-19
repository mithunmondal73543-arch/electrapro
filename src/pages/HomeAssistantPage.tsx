import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Eraser,
  HelpCircle,
  ImagePlus,
  Lightbulb,
  Loader2,
  MapPin,
  MessageSquare,
  MessageSquarePlus,
  Mic,
  PlugZap,
  PowerOff,
  Send,
  ShieldAlert,
  Square,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId } from '../types/index.ts';
import { getLanguageMetadata } from '../i18n/languages.ts';
import {
  sendHomeAssistantMessage,
  type HomeChatMessage,
} from '../services/homeAssistantService.ts';
import {
  isSpeechSynthesisSupported,
  speakAssistantText,
  stopSpeaking,
} from '../utils/speechSynthesis.ts';
import { PhotoUploadModal, type SelectedPhotoPayload } from '../components/PhotoUploadModal.tsx';
import { VoiceChatModal } from '../components/VoiceChatModal.tsx';
import { HelpSafetyPanel } from '../components/HelpSafetyPanel.tsx';
import { NearbyElectricianModal } from '../components/NearbyElectricianModal.tsx';
import { cn, formatRelativeTimestamp } from '../utils/formatters.ts';

interface HomeAssistantPageProps {
  onNavigate: (route: ModuleRouteId) => void;
}

export function HomeAssistantPage({ onNavigate }: HomeAssistantPageProps) {
  const { t, i18n } = useTranslation();
  const langMeta = getLanguageMetadata(i18n.language);

  const [messages, setMessages] = useState<HomeChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [modalUploadError, setModalUploadError] = useState<string | null>(null);

  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [preferCameraModal, setPreferCameraModal] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [helpPanelOpen, setHelpPanelOpen] = useState(false);
  const [nearbyModalOpen, setNearbyModalOpen] = useState(false);
  const [nearbyEmergencyContext, setNearbyEmergencyContext] = useState(false);
  const [autoPopupDismissed, setAutoPopupDismissed] = useState(false);

  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const handleStopSpeaking = useCallback(() => {
    stopSpeaking();
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  }, []);

  const handleSpeakText = useCallback(
    (text: string, messageId: string) => {
      setVoiceNotice(null);
      if (!isSpeechSynthesisSupported()) {
        setVoiceNotice(t('homeAssistant.controls.ttsUnsupported'));
        return;
      }

      const result = speakAssistantText(text, langMeta.code, {
        onStart: () => {
          setIsSpeaking(true);
          setSpeakingMessageId(messageId);
        },
        onEnd: () => {
          setIsSpeaking(false);
          setSpeakingMessageId(null);
        },
        onError: () => {
          setIsSpeaking(false);
          setSpeakingMessageId(null);
        },
      });

      if (result.supported && !result.voiceMatched && langMeta.code !== 'en') {
        setVoiceNotice(
          t('homeAssistant.controls.ttsVoiceFallback', { language: langMeta.nativeName })
        );
      }
    },
    [langMeta.code, langMeta.nativeName, t]
  );

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        handleStopSpeaking();
      }
      return next;
    });
  };

  const dispatchChatRequest = useCallback(
    async (
      userText: string,
      options?: {
        photo?: SelectedPhotoPayload;
        fromVoice?: boolean;
      }
    ): Promise<boolean> => {
      const trimmed = userText.trim();
      if (!trimmed && !options?.photo) return false;
      if (isLoading) return false;

      setChatError(null);
      setModalUploadError(null);
      setVoiceNotice(null);

      const userMsgId = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const displayUserText =
        trimmed || t('homeAssistant.photoModal.defaultPhotoPrompt');

      const userMsg: HomeChatMessage = {
        id: userMsgId,
        role: 'user',
        text: displayUserText,
        timestamp: new Date().toISOString(),
        imagePreviewUrl: options?.photo?.dataUrl,
        imageName: options?.photo?.fileName,
      };

      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      if (!options?.photo && !options?.fromVoice) {
        setInputText('');
      }
      setIsLoading(true);

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const apiResponse = await sendHomeAssistantMessage(
          {
            languageCode: langMeta.code,
            messages: nextHistory.map((m) => ({
              role: m.role,
              text: m.text,
              hasImage: Boolean(m.imagePreviewUrl),
            })),
            image: options?.photo
              ? {
                  mimeType: options.photo.mimeType,
                  data: options.photo.base64Data,
                }
              : undefined,
          },
          controller.signal
        );

        const aiMsgId = `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const aiMsg: HomeChatMessage = {
          id: aiMsgId,
          role: 'assistant',
          text: apiResponse.reply,
          timestamp: apiResponse.respondedAt,
          isEmergency: apiResponse.isEmergency,
          safetyWarning: apiResponse.safetyWarning,
          recommendElectrician: apiResponse.recommendElectrician,
        };

        setMessages((prev) => [...prev, aiMsg]);

        if (!isMuted && options?.fromVoice) {
          handleSpeakText(apiResponse.reply, aiMsgId);
        }

        const userTurnsCount = nextHistory.filter((m) => m.role === 'user').length;
        if (
          !apiResponse.isEmergency &&
          !autoPopupDismissed &&
          (apiResponse.recommendElectrician || userTurnsCount >= 3)
        ) {
          setNearbyEmergencyContext(false);
          setNearbyModalOpen(true);
        }

        return true;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return false;
        }
        setMessages((prev) => prev.filter((m) => m.id !== userMsgId));
        if (!options?.photo && !options?.fromVoice && trimmed) {
          setInputText(trimmed);
        }
        const message =
          err instanceof Error ? err.message : t('homeAssistant.errors.generic');
        setChatError(message);
        if (options?.photo || options?.fromVoice) {
          setModalUploadError(message);
        }
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [autoPopupDismissed, handleSpeakText, isLoading, isMuted, langMeta.code, messages, t]
  );

  const handleResetChat = () => {
    abortControllerRef.current?.abort();
    handleStopSpeaking();
    setMessages([]);
    setInputText('');
    setChatError(null);
    setModalUploadError(null);
    setVoiceNotice(null);
    setAutoPopupDismissed(false);
    setNearbyModalOpen(false);
    setNearbyEmergencyContext(false);
    setIsLoading(false);
    inputRef.current?.focus();
  };

  const openNearbyModal = (emergency = false) => {
    setNearbyEmergencyContext(emergency);
    setNearbyModalOpen(true);
  };

  const handleTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (inputText.trim() && !isLoading) {
        void dispatchChatRequest(inputText);
      }
    }
  };

  const handlePhotoSend = async (photo: SelectedPhotoPayload, note: string) => {
    return dispatchChatRequest(note, { photo });
  };

  const handleVoiceSend = async (transcript: string) => {
    return dispatchChatRequest(transcript, { fromVoice: true });
  };

  const problemSuggestions = [
    {
      key: 'light',
      label: t('homeAssistant.suggestions.light'),
      prompt: t('homeAssistant.suggestionPrompts.light'),
      icon: Lightbulb,
    },
    {
      key: 'fan',
      label: t('homeAssistant.suggestions.fan'),
      prompt: t('homeAssistant.suggestionPrompts.fan'),
      icon: Wind,
    },
    {
      key: 'socket',
      label: t('homeAssistant.suggestions.socket'),
      prompt: t('homeAssistant.suggestionPrompts.socket'),
      icon: PlugZap,
    },
    {
      key: 'noPower',
      label: t('homeAssistant.suggestions.noPower'),
      prompt: t('homeAssistant.suggestionPrompts.noPower'),
      icon: PowerOff,
    },
    {
      key: 'mcb',
      label: t('homeAssistant.suggestions.mcb'),
      prompt: t('homeAssistant.suggestionPrompts.mcb'),
      icon: Zap,
    },
    {
      key: 'other',
      label: t('homeAssistant.suggestions.other'),
      prompt: t('homeAssistant.suggestionPrompts.other'),
      icon: MessageSquare,
    },
  ];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      {/* Top Toolbar Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white dark:bg-[#1E3A8A]">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{t('homeAssistant.kicker')}</span>
              <span aria-hidden="true">·</span>
              <span>{langMeta.nativeName}</span>
            </div>
            <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('homeAssistant.title')}
            </h1>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              {t('homeAssistant.subtitle')}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-pressed={isMuted}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isMuted ? (
              <>
                <VolumeX className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                {t('homeAssistant.controls.unmuteSpeaker')}
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                {t('homeAssistant.controls.muteSpeaker')}
              </>
            )}
          </button>

          {isSpeaking && (
            <button
              type="button"
              onClick={handleStopSpeaking}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
              {t('homeAssistant.controls.stopSpeaking')}
            </button>
          )}

          <button
            type="button"
            onClick={handleResetChat}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            {t('homeAssistant.controls.newChat')}
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              {t('homeAssistant.controls.clearChat')}
            </button>
          )}

          <button
            type="button"
            onClick={() => openNearbyModal(false)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {t('electricianFinder.findNearbyBtn')}
          </button>

          <button
            type="button"
            onClick={() => setHelpPanelOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A8A]/30 bg-slate-50 px-3 py-2 text-xs font-medium text-[#1E3A8A] hover:bg-slate-100 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {t('homeAssistant.controls.helpSafety')}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            {t('nav.backToDashboard')}
          </button>
        </div>
      </div>

      {/* Main Conversation Workspace */}
      <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#0F172A]">
        {/* Scrollable Message History / Beginner Welcome Screen */}
        <div className="min-h-[380px] max-h-[60vh] overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="mx-auto max-w-3xl py-4 sm:py-6 space-y-6">
              <div className="text-center space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                  {t('homeAssistant.welcomeTitle')}
                </h2>
                <p className="mx-auto max-w-xl text-sm text-slate-600 dark:text-slate-300">
                  {t('homeAssistant.welcomeSubtitle')}
                </p>
              </div>

              <div>
                <div className="mb-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t('homeAssistant.suggestionsLabel')}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {problemSuggestions.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        disabled={isLoading}
                        onClick={() => void dispatchChatRequest(item.prompt)}
                        className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-start text-sm font-medium text-slate-800 hover:border-[#1E3A8A]/40 hover:bg-white hover:shadow-xs dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-60"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#1E3A8A] dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <span className="leading-snug">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isThisSpeaking = isSpeaking && speakingMessageId === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex flex-col gap-1.5',
                      isUser ? 'items-end' : 'items-start'
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-[90%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed',
                        isUser
                          ? 'bg-[#0F172A] text-white dark:bg-[#1E3A8A]'
                          : msg.isEmergency
                            ? 'border border-red-300 bg-red-50/90 text-slate-900 dark:border-red-800 dark:bg-red-950/35 dark:text-slate-100'
                            : 'border border-slate-200 bg-slate-50/80 text-slate-900 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-100'
                      )}
                    >
                      {msg.imagePreviewUrl && (
                        <div className="mb-2.5 overflow-hidden rounded-lg border border-white/20 bg-slate-900/20">
                          <img
                            src={msg.imagePreviewUrl}
                            alt={msg.imageName || 'Uploaded electrical issue photo'}
                            className="max-h-56 w-auto rounded-lg object-contain"
                          />
                        </div>
                      )}

                      {!isUser && msg.isEmergency && (
                        <div className="mb-2.5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-100/80 px-3 py-2 text-xs font-semibold text-red-900 dark:border-red-900/60 dark:bg-red-900/40 dark:text-red-200">
                          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{t('homeAssistant.emergencyBannerTitle')}</span>
                        </div>
                      )}

                      <div className="whitespace-pre-wrap">{msg.text}</div>

                      {!isUser && msg.safetyWarning && (
                        <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{msg.safetyWarning}</span>
                        </div>
                      )}

                      {!isUser && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() =>
                              isThisSpeaking
                                ? handleStopSpeaking()
                                : handleSpeakText(msg.text, msg.id)
                            }
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            {isThisSpeaking ? (
                              <>
                                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                                {t('homeAssistant.controls.stopSpeaking')}
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                                {t('homeAssistant.controls.listenReply')}
                              </>
                            )}
                          </button>

                          {(msg.recommendElectrician || msg.isEmergency) && (
                            <button
                              type="button"
                              onClick={() => openNearbyModal(Boolean(msg.isEmergency))}
                              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
                            >
                              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              {msg.isEmergency
                                ? t('electricianFinder.emergencyCtaAfterSafety')
                                : t('electricianFinder.findNearbyBtn')}
                              <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <span className="px-1 font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {isUser ? t('homeAssistant.youLabel') : t('homeAssistant.assistantLabel')} ·{' '}
                      {formatRelativeTimestamp(msg.timestamp, langMeta.intlLocale)}
                    </span>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-start gap-2.5">
                  <div className="inline-flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                    <span>{t('homeAssistant.thinking')}</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Inline Error or Voice Compatibility Alerts */}
        {chatError && (
          <div
            role="alert"
            className="mx-4 mb-3 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{chatError}</span>
            </div>
            <button
              type="button"
              onClick={() => setChatError(null)}
              className="font-semibold underline shrink-0 cursor-pointer"
            >
              {t('common.close')}
            </button>
          </div>
        )}

        {voiceNotice && (
          <div className="mx-4 mb-3 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <span>{voiceNotice}</span>
            <button
              type="button"
              onClick={() => setVoiceNotice(null)}
              className="font-semibold underline shrink-0 cursor-pointer"
            >
              {t('common.close')}
            </button>
          </div>
        )}

        {/* Composer Input & Action Bar */}
        <div className="border-t border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="space-y-3">
            <label htmlFor="home-assistant-input" className="sr-only">
              {t('homeAssistant.inputPlaceholder')}
            </label>
            <textarea
              id="home-assistant-input"
              ref={inputRef}
              rows={2}
              value={inputText}
              disabled={isLoading}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder={t('homeAssistant.inputPlaceholder')}
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-white dark:placeholder:text-slate-500 disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setModalUploadError(null);
                    setPreferCameraModal(false);
                    setPhotoModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <ImagePlus className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <span>{t('homeAssistant.composer.attachPhoto')}</span>
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setModalUploadError(null);
                    setPreferCameraModal(true);
                    setPhotoModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <Camera className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <span>{t('homeAssistant.composer.camera')}</span>
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setModalUploadError(null);
                    setVoiceModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <Mic className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <span>{t('homeAssistant.composer.voice')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openNearbyModal(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <MapPin className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <span>{t('electricianFinder.needElectricianBtn')}</span>
                </button>
              </div>

              <div className="flex items-center gap-3 ms-auto">
                <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400">
                  {t('homeAssistant.composer.enterHint')}
                </span>
                <button
                  type="button"
                  disabled={!inputText.trim() || isLoading}
                  onClick={() => void dispatchChatRequest(inputText)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>{t('homeAssistant.sending')}</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('homeAssistant.composer.send')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Honest Homeowner Safety Baseline Footer */}
      <section className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <div>
          <strong className="text-slate-900 dark:text-white">
            {t('homeAssistant.safetyNoteTitle')}
          </strong>{' '}
          {t('homeAssistant.safetyNoteBody')}
        </div>
      </section>

      {/* Reusable Modals & Side Panel */}
      <PhotoUploadModal
        isOpen={photoModalOpen}
        onClose={() => {
          setPhotoModalOpen(false);
          setModalUploadError(null);
        }}
        onSendPhoto={handlePhotoSend}
        isSending={isLoading}
        serverError={modalUploadError}
        preferCamera={preferCameraModal}
      />

      <VoiceChatModal
        isOpen={voiceModalOpen}
        onClose={() => {
          setVoiceModalOpen(false);
          setModalUploadError(null);
        }}
        onSendTranscript={handleVoiceSend}
        isSending={isLoading}
        serverError={modalUploadError}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        isSpeaking={isSpeaking}
        onStopSpeaking={handleStopSpeaking}
      />

      <HelpSafetyPanel
        isOpen={helpPanelOpen}
        onClose={() => setHelpPanelOpen(false)}
        onNavigate={onNavigate}
      />

      <NearbyElectricianModal
        isOpen={nearbyModalOpen}
        onClose={() => {
          setNearbyModalOpen(false);
          setAutoPopupDismissed(true);
        }}
        onNavigate={onNavigate}
        isEmergencyContext={nearbyEmergencyContext}
      />
    </div>
  );
}
