import { useEffect, useId } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  MessageSquare,
  Mic,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId } from '../types/index.ts';

interface HelpSafetyPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: ModuleRouteId) => void;
}

export function HelpSafetyPanel({ isOpen, onClose, onNavigate }: HelpSafetyPanelProps) {
  const { t } = useTranslation();
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const guideItems = [
    {
      icon: MessageSquare,
      title: t('homeAssistant.helpPanel.chatTitle'),
      body: t('homeAssistant.helpPanel.chatBody'),
    },
    {
      icon: Camera,
      title: t('homeAssistant.helpPanel.photoTitle'),
      body: t('homeAssistant.helpPanel.photoBody'),
    },
    {
      icon: Mic,
      title: t('homeAssistant.helpPanel.voiceTitle'),
      body: t('homeAssistant.helpPanel.voiceBody'),
    },
    {
      icon: Users,
      title: t('homeAssistant.helpPanel.electricianTitle'),
      body: t('homeAssistant.helpPanel.electricianBody'),
    },
  ];

  const emergencySigns = t('homeAssistant.helpPanel.emergencyList', {
    returnObjects: true,
  }) as string[];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-slate-950/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      {/* Mobile bottom sheet -> Desktop right-side drawer */}
      <aside className="relative z-10 flex w-full flex-col rounded-t-2xl border-t border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#0F172A] max-h-[88vh] md:h-full md:max-h-none md:max-w-md md:rounded-none md:border-t-0 md:border-s">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-[#1E3A8A] dark:text-blue-400 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id={titleId}
                className="font-display text-base font-bold text-slate-900 dark:text-white"
              >
                {t('homeAssistant.helpPanel.title')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('homeAssistant.helpPanel.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {guideItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#1E3A8A] dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.body}
                  </p>
                </div>
              </div>
            );
          })}

          <div className="rounded-xl border border-red-200 bg-red-50/80 p-4 dark:border-red-900/60 dark:bg-red-950/30">
            <div className="flex items-center gap-2 text-xs font-semibold text-red-900 dark:text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('homeAssistant.helpPanel.emergencyTitle')}</span>
            </div>
            {Array.isArray(emergencySigns) && (
              <ul className="mt-2.5 space-y-1.5 text-xs text-red-900/90 dark:text-red-200/90">
                {emergencySigns.map((sign) => (
                  <li key={sign} className="flex items-start gap-2">
                    <span aria-hidden="true">·</span>
                    <span>{sign}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="border-t border-slate-200 p-4 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('electrician-directory');
            }}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
          >
            {t('homeAssistant.findElectricianCta')}
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            {t('common.close')}
          </button>
        </div>
      </aside>
    </div>
  );
}
