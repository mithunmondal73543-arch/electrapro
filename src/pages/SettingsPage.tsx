import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Database, Moon, RefreshCw, Server, Settings as SettingsIcon, Shield, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId } from '../types/index.ts';
import { useAuth } from '../auth/AuthContext.tsx';
import { useExperienceMode } from '../context/ExperienceModeContext.tsx';
import { useTheme } from '../theme/ThemeContext.tsx';
import { getLanguageMetadata } from '../i18n/languages.ts';
import {
  formatPlanCurrencyAmount,
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
} from '../config/pricingConfig.ts';
import { useCurrencyPreference } from '../utils/useCurrencyPreference.ts';
import { FIRESTORE_COLLECTIONS, getFirebaseConfigStatus } from '../database/firestoreSchema.ts';
import { fetchBackendHealth, type BackendHealthStatus } from '../services/dashboardService.ts';
import { ErrorState } from '../components/StatePrimitives.tsx';
import { LanguageSelector } from '../components/LanguageSelector.tsx';
import { formatFullDate, formatLocaleNumber } from '../utils/formatters.ts';

interface SettingsPageProps {
  onNavigate: (route: ModuleRouteId) => void;
}

export function SettingsPage({ onNavigate }: SettingsPageProps) {
  const { t, i18n } = useTranslation();
  const auth = useAuth();
  const { mode, setMode } = useExperienceMode();
  const { theme, setTheme } = useTheme();
  const firebaseStatus = getFirebaseConfigStatus();
  const langMeta = getLanguageMetadata(i18n.language);

  const [health, setHealth] = useState<BackendHealthStatus | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);

  const [currency, handleCurrencyChange] = useCurrencyPreference();
  const [unitStandard, setUnitStandard] = useState<'NEC' | 'IEC'>('NEC');
  const [tempUnit, setTempUnit] = useState<'F' | 'C'>('C');

  const checkHealth = useCallback(async (signal?: AbortSignal) => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const data = await fetchBackendHealth(signal);
      setHealth(data);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setHealthError(err instanceof Error ? err.message : 'Unable to reach /api/health');
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white dark:bg-[#1E3A8A]">
            <SettingsIcon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('settings.title')}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t('settings.subtitle')}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Server Runtime Health */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Server className="h-5 w-5 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {t('settings.serverTitle')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void checkHealth()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('common.recheck')}
            </button>
          </div>

          <div className="mt-4">
            {healthLoading && (
              <div className="space-y-2.5">
                <div className="h-8 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
                <div className="h-8 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
              </div>
            )}

            {!healthLoading && healthError && (
              <ErrorState
                title="Backend Check Failed"
                message={healthError}
                onRetry={() => void checkHealth()}
              />
            )}

            {!healthLoading && !healthError && health && (
              <dl className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-600 dark:text-slate-400">{t('settings.apiStatus')}</dt>
                  <dd className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {health.status.toUpperCase()}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-600 dark:text-slate-400">{t('settings.runtimeEnv')}</dt>
                  <dd className="font-mono text-xs text-slate-800 dark:text-slate-200">
                    {health.environment}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-600 dark:text-slate-400">{t('settings.geminiKey')}</dt>
                  <dd className="font-mono text-xs text-slate-800 dark:text-slate-200">
                    {health.geminiConfigured
                      ? t('settings.configuredServer')
                      : t('settings.notConfiguredYet')}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-600 dark:text-slate-400">
                    {t('settings.firestoreConn')}
                  </dt>
                  <dd className="font-mono text-xs text-slate-800 dark:text-slate-200">
                    {health.databaseConnected
                      ? t('settings.connected')
                      : t('settings.pendingPhase2')}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </section>

        {/* Appearance, Language & Engineering Preferences */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A]">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {t('settings.preferencesTitle')}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t('settings.preferencesSubtitle')}
          </p>

          <div className="mt-5 space-y-5">
            {/* Workspace Experience Mode */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('settings.experienceModeLabel')}
              </label>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode('home')}
                  className={`rounded-lg border p-3 text-start transition-colors cursor-pointer ${
                    mode === 'home'
                      ? 'border-[#0F172A] bg-slate-50 text-slate-900 dark:border-blue-500 dark:bg-[#1E3A8A]/25 dark:text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="text-xs font-semibold">{t('experienceMode.homeLabel')}</div>
                  <div className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {t('experienceMode.homeDesc')}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('professional')}
                  className={`rounded-lg border p-3 text-start transition-colors cursor-pointer ${
                    mode === 'professional'
                      ? 'border-[#0F172A] bg-slate-50 text-slate-900 dark:border-blue-500 dark:bg-[#1E3A8A]/25 dark:text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="text-xs font-semibold">{t('experienceMode.proLabel')}</div>
                  <div className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {t('experienceMode.proDesc')}
                  </div>
                </button>
              </div>
            </div>

            {/* Interface Language */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                {t('settings.interfaceLanguageLabel')}
              </label>
              <LanguageSelector variant="full" align="start" />
            </div>

            {/* Independent Pricing Currency */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('settings.currencyLabel')}
              </label>
              <div className="mt-2 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
                {(Object.keys(SUPPORTED_CURRENCIES) as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleCurrencyChange(code)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      currency === code
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {SUPPORTED_CURRENCIES[code].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Theme */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('settings.colorThemeLabel')}
              </label>
              <div className="mt-2 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    theme === 'light'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('common.lightMode')}
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('common.darkMode')}
                </button>
              </div>
            </div>

            {/* Electrical Code & Temp */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t('settings.electricalCodeLabel')}
                </label>
                <div className="mt-2 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
                  {(['NEC', 'IEC'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setUnitStandard(code)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        unitStandard === code
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t('settings.tempScaleLabel')}
                </label>
                <div className="mt-2 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
                  {(['C', 'F'] as const).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => setTempUnit(scale)}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        tempUnit === scale
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      °{scale}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Active Regional Formatting Preview */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/70">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                {t('settings.sampleFormattingLabel')}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                <span>{langMeta.intlLocale}</span>
                <span>·</span>
                <span>{langMeta.dir.toUpperCase()}</span>
                <span>·</span>
                <span>{formatFullDate('2026-12-13T08:00:00.000Z', langMeta.intlLocale)}</span>
                <span>·</span>
                <span>{formatLocaleNumber(14850.5, langMeta.intlLocale, 1)} kWh</span>
                <span>·</span>
                <span>{formatPlanCurrencyAmount(currency === 'INR' ? 799 : 12, currency)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Firebase Auth & Firestore Phase 2 Readiness */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A] lg:col-span-2">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <div className="flex items-center gap-2.5">
                <Shield className="h-5 w-5 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {t('settings.authTitle')}
                </h2>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{auth.phaseNotice}</p>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                <div>
                  {t('settings.providerLabel')}:{' '}
                  <span className="font-semibold">{auth.providerName}</span>
                </div>
                <div className="mt-1">
                  {t('settings.currentSessionLabel')}:{' '}
                  <span className="font-mono">
                    {auth.user
                      ? auth.user.email || auth.user.displayName || auth.user.uid
                      : t('settings.noFakeAuth')}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2.5">
                <Database className="h-5 w-5 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {t('settings.firestoreTitle')}
                </h2>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {firebaseStatus.isConfigured
                  ? `Project ID: ${firebaseStatus.projectId}`
                  : t('notifications.item2Detail')}
              </p>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                <div className="font-semibold text-slate-900 dark:text-white">
                  {t('settings.reservedCollections')}
                </div>
                <div className="mt-1 font-mono leading-relaxed text-slate-600 dark:text-slate-400">
                  {Object.values(FIRESTORE_COLLECTIONS).join(' · ')}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
