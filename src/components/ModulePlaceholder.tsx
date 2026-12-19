import { ArrowLeft, ArrowRight, Database, Layers } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId } from '../types/index.ts';
import type { ModuleRegistryEntry } from './navigationConfig.ts';
import { EmptyState } from './StatePrimitives.tsx';

interface ModulePlaceholderProps {
  moduleInfo: ModuleRegistryEntry;
  onNavigate: (route: ModuleRouteId) => void;
  relatedModules?: Array<{ id: ModuleRouteId; label: string }>;
}

export function ModulePlaceholder({
  moduleInfo,
  onNavigate,
  relatedModules = [],
}: ModulePlaceholderProps) {
  const { t } = useTranslation();
  const Icon = moduleInfo.icon;
  const moduleTitle = t(`nav.modules.${moduleInfo.id}`);
  const translatedCapabilities = t(`modules.plannedByRoute.${moduleInfo.id}`, {
    returnObjects: true,
    defaultValue: moduleInfo.plannedCapabilities,
  });
  const capabilityList = Array.isArray(translatedCapabilities)
    ? (translatedCapabilities as string[])
    : moduleInfo.plannedCapabilities;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white dark:bg-[#1E3A8A]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{t('modules.shellTag')}</span>
              <span aria-hidden="true">·</span>
              <span>{t('nav.moduleStatus.preview')}</span>
            </div>
            <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {moduleTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t(`nav.moduleSummaries.${moduleInfo.id}`)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          {t('nav.backToDashboard')}
        </button>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EmptyState
            title={t('modules.workspaceReadyTitle', { module: moduleTitle })}
            description={t('modules.shellNotice')}
            actionLabel={t('modules.openAiReports')}
            onAction={() => onNavigate('ai-reports')}
            secondaryLabel={t('modules.checkSettings')}
            onSecondaryAction={() => onNavigate('settings')}
            className="h-full min-h-[260px] bg-white dark:bg-[#0F172A]"
          />
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Layers className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
              <span>{t('modules.plannedCapabilities')}</span>
            </div>
            <ul className="mt-3.5 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {capabilityList.map((cap, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-slate-400 dark:text-slate-500 pt-0.5">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Database className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
              <span>{t('modules.preparedCollections')}</span>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              {t('modules.schemaNote')}
            </p>
            <div className="mt-2.5 text-xs font-mono text-slate-800 dark:text-slate-200">
              {moduleInfo.firestoreCollections.join(' · ')}
            </div>
          </div>

          {relatedModules.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {t('modules.relatedModules')}
              </div>
              <div className="mt-3 space-y-2">
                {relatedModules.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onNavigate(rel.id)}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <span>{t(`nav.modules.${rel.id}`)}</span>
                    <ArrowRight className="h-4 w-4 text-slate-400 rtl:rotate-180" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
