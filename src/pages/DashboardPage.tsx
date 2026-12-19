import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  CheckCircle2,
  ClipboardClock,
  Cpu,
  CreditCard,
  Database,
  FileBarChart2,
  Home,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DashboardOverviewResponse, EquipmentStatus, ModuleRouteId } from '../types/index.ts';
import { useExperienceMode } from '../context/ExperienceModeContext.tsx';
import { getLanguageMetadata } from '../i18n/languages.ts';
import { fetchDashboardOverview } from '../services/dashboardService.ts';
import { MetricCard } from '../components/MetricCard.tsx';
import { MaintenanceChart } from '../components/MaintenanceChart.tsx';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/StatePrimitives.tsx';
import { cn, formatLocaleNumber, formatRelativeTimestamp } from '../utils/formatters.ts';

interface DashboardPageProps {
  onNavigate: (route: ModuleRouteId) => void;
}

const STATUS_BAR_STYLES: Record<EquipmentStatus, string> = {
  operational: 'bg-emerald-600 dark:bg-emerald-500',
  maintenance_due: 'bg-amber-500',
  inspection_scheduled: 'bg-[#1E3A8A] dark:bg-blue-500',
  offline: 'bg-red-600 dark:bg-red-500',
};

const DASHBOARD_MODE_STORAGE_KEY = 'electrapro-dashboard-mode';

function readInitialDashboardMode(): 'live' | 'sample' {
  try {
    const saved = sessionStorage.getItem(DASHBOARD_MODE_STORAGE_KEY);
    if (saved === 'live' || saved === 'sample') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'live';
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { t, i18n } = useTranslation();
  const { isHomeMode, setMode } = useExperienceMode();
  const { intlLocale } = getLanguageMetadata(i18n.language);

  const [dataMode, setDataMode] = useState<'live' | 'sample'>(readInitialDashboardMode);
  const [overview, setOverview] = useState<DashboardOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const handleChangeDataMode = (mode: 'live' | 'sample') => {
    setDataMode(mode);
    try {
      sessionStorage.setItem(DASHBOARD_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  };

  const loadDashboard = useCallback(async (mode: 'live' | 'sample', signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchDashboardOverview(mode, signal);
      setOverview(result);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to fetch dashboard data from backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isHomeMode) return;
    const controller = new AbortController();
    void loadDashboard(dataMode, controller.signal);
    return () => controller.abort();
  }, [dataMode, loadDashboard, isHomeMode]);

  if (isHomeMode) {
    const homeCards = [
      {
        id: 'assistant',
        title: t('homeDashboard.assistantCardTitle'),
        desc: t('homeDashboard.assistantCardDesc'),
        cta: t('homeDashboard.assistantCardCta'),
        route: 'home-assistant' as ModuleRouteId,
        icon: MessageSquare,
        primary: true,
      },
      {
        id: 'services',
        title: t('homeDashboard.servicesCardTitle'),
        desc: t('homeDashboard.servicesCardDesc'),
        cta: t('homeDashboard.servicesCardCta'),
        route: 'homeowner-services' as ModuleRouteId,
        icon: Home,
        primary: false,
      },
      {
        id: 'electricians',
        title: t('homeDashboard.electricianCardTitle'),
        desc: t('homeDashboard.electricianCardDesc'),
        cta: t('homeDashboard.electricianCardCta'),
        route: 'electrician-directory' as ModuleRouteId,
        icon: Users,
        primary: false,
      },
      {
        id: 'plans',
        title: t('homeDashboard.plansCardTitle'),
        desc: t('homeDashboard.plansCardDesc'),
        cta: t('homeDashboard.plansCardCta'),
        route: 'subscription-plans' as ModuleRouteId,
        icon: CreditCard,
        primary: false,
      },
    ];

    return (
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 lg:flex-row lg:items-center">
          <div>
            <div className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
              {t('homeDashboard.kicker')}
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('homeDashboard.title')}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              {t('homeDashboard.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMode('professional')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('experienceMode.switchToPro')}
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {homeCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-[#1E3A8A] dark:bg-slate-800 dark:text-blue-400">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {card.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {card.desc}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onNavigate(card.route)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer',
                      card.primary
                        ? 'bg-[#0F172A] text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                    )}
                  >
                    {card.cta}
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t('homeDashboard.safetyTitle')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {t('homeDashboard.safetyBody')}
              </p>
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/60 sm:flex-row sm:items-center">
          <div>
            <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {t('homeDashboard.proBannerTitle')}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {t('homeDashboard.proBannerBody')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMode('professional')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('experienceMode.switchToPro')}
          </button>
        </section>
      </div>
    );
  }

  const isSample = overview?.dataSource === 'sample_preview';

  return (
    <div className="space-y-6">
      {/* Page Header & Data Mode Toggle */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 lg:flex-row lg:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('dashboard.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {t('dashboard.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented Mode Control */}
          <div
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
            role="group"
            aria-label="Dashboard data mode"
          >
            <button
              type="button"
              onClick={() => handleChangeDataMode('live')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                dataMode === 'live'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              )}
            >
              {t('dashboard.modeLive')}
            </button>
            <button
              type="button"
              onClick={() => handleChangeDataMode('sample')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                dataMode === 'sample'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              )}
            >
              {t('dashboard.modeSample')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => void loadDashboard(dataMode)}
            aria-label={t('common.refresh')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {t('common.refresh')}
          </button>
        </div>
      </div>

      {/* Transparent Data Source Notice */}
      {!loading && !error && overview && (
        <div
          className={cn(
            'flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center',
            isSample
              ? 'border-blue-200 bg-blue-50/70 text-slate-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-slate-200'
              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-300'
          )}
        >
          <div className="flex items-start gap-2.5 sm:items-center">
            <Database
              className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400 sm:mt-0"
              aria-hidden="true"
            />
            <span>{isSample ? t('dashboard.sampleNotice') : t('dashboard.liveNotice')}</span>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            {t('dashboard.checkedAt', {
              time: formatRelativeTimestamp(overview.lastCheckedAt, intlLocale),
            })}
          </span>
        </div>
      )}

      {loading && <LoadingSkeleton rows={4} />}

      {!loading && error && (
        <ErrorState message={error} onRetry={() => void loadDashboard(dataMode)} />
      )}

      {!loading && !error && overview && (
        <>
          {/* 4 Required KPI Metric Cards */}
          <section aria-label="Key Performance Metrics">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                label={t('dashboard.kpi.totalEquipment')}
                value={overview.kpis.totalEquipment}
                context={
                  isSample ? t('dashboard.kpi.ctxSampleEquip') : t('dashboard.kpi.ctxLiveEquip')
                }
                icon={Cpu}
                tone="navy"
              />
              <MetricCard
                label={t('dashboard.kpi.pendingMaintenance')}
                value={overview.kpis.pendingMaintenance}
                context={
                  isSample ? t('dashboard.kpi.ctxSamplePending') : t('dashboard.kpi.ctxLivePending')
                }
                icon={ClipboardClock}
                tone="amber"
              />
              <MetricCard
                label={t('dashboard.kpi.completedMaintenance')}
                value={overview.kpis.completedMaintenance}
                context={
                  isSample
                    ? t('dashboard.kpi.ctxSampleCompleted')
                    : t('dashboard.kpi.ctxLiveCompleted')
                }
                icon={CheckCircle2}
                tone="emerald"
              />
              <MetricCard
                label={t('dashboard.kpi.generatedReports')}
                value={overview.kpis.generatedReports}
                context={
                  isSample ? t('dashboard.kpi.ctxSampleReports') : t('dashboard.kpi.ctxLiveReports')
                }
                icon={FileBarChart2}
                tone="neutral"
              />
            </div>
          </section>

          {/* Quick Actions Bar */}
          <section
            aria-label={t('dashboard.quickActionsTitle')}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {t('dashboard.quickActionsTitle')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('dashboard.quickActionsSubtitle')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('ai-reports')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileBarChart2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('nav.modules.ai-reports')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('equipment')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('nav.modules.equipment')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('visualization-3d')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Box className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('nav.modules.visualization-3d')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('calculators')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('nav.modules.calculators')}
                </button>
              </div>
            </div>
          </section>

          {/* Maintenance Analytics Chart + Equipment Status Overview */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section
              aria-label={t('dashboard.analyticsTitle')}
              className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A] lg:col-span-7"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {t('dashboard.analyticsTitle')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {t('dashboard.analyticsSubtitle')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('industrial-maintenance')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('dashboard.scheduleView')}
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>

              <MaintenanceChart
                data={overview.monthlyAnalytics}
                isSamplePreview={isSample}
                onEnableSample={!isSample ? () => handleChangeDataMode('sample') : undefined}
              />
            </section>

            <section
              aria-label={t('dashboard.statusTitle')}
              className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A] lg:col-span-5"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {t('dashboard.statusTitle')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {t('dashboard.statusSubtitle')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('equipment')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('dashboard.allAssets')}
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>

              {overview.equipmentStatus.length === 0 ? (
                <EmptyState
                  title={t('dashboard.statusEmptyTitle')}
                  description={t('dashboard.statusEmptyDesc')}
                  actionLabel={t('dashboard.statusEmptyCta')}
                  onAction={() => handleChangeDataMode('sample')}
                />
              ) : (
                <div className="space-y-4">
                  {overview.equipmentStatus.map((item) => (
                    <div key={item.status} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {item.label}
                        </span>
                        <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                          {t('dashboard.assetsCount', {
                            count: formatLocaleNumber(item.count, intlLocale, 0) as unknown as number,
                          })}{' '}
                          · {formatLocaleNumber(item.percentage, intlLocale, 1)}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            STATUS_BAR_STYLES[item.status]
                          )}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Recent Activities Table */}
          <section
            aria-label={t('dashboard.activitiesTitle')}
            className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {t('dashboard.activitiesTitle')}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t('dashboard.activitiesSubtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ai-reports')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('dashboard.openReports')}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>

            {overview.recentActivities.length === 0 ? (
              <EmptyState
                title={t('dashboard.activitiesEmptyTitle')}
                description={t('dashboard.activitiesEmptyDesc')}
                actionLabel={t('dashboard.activitiesEmptyCta')}
                onAction={() => handleChangeDataMode('sample')}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-start text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pe-4">{t('dashboard.tableAssetCode')}</th>
                      <th className="py-2.5 pe-4">{t('dashboard.tableEquipment')}</th>
                      <th className="py-2.5 pe-4">{t('dashboard.tableActivity')}</th>
                      <th className="py-2.5 pe-4">{t('dashboard.tableAssignee')}</th>
                      <th className="py-2.5 text-end">{t('dashboard.tableTimestamp')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {overview.recentActivities.map((act) => (
                      <tr
                        key={act.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td
                          dir="ltr"
                          className="py-3 pe-4 font-mono text-xs font-medium text-[#1E3A8A] dark:text-blue-400 whitespace-nowrap"
                        >
                          {act.assetCode}
                        </td>
                        <td className="py-3 pe-4 font-medium text-slate-900 dark:text-white">
                          {act.assetName}
                        </td>
                        <td className="py-3 pe-4 text-slate-600 dark:text-slate-300">
                          {act.action}
                        </td>
                        <td className="py-3 pe-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {act.assignee}
                        </td>
                        <td className="py-3 text-end font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                          {formatRelativeTimestamp(act.timestamp, intlLocale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
