import { useTranslation } from 'react-i18next';
import type { MonthlyMaintenanceMetric } from '../types/index.ts';
import { getLanguageMetadata } from '../i18n/languages.ts';
import { formatLocaleNumber } from '../utils/formatters.ts';
import { EmptyState } from './StatePrimitives.tsx';

interface MaintenanceChartProps {
  data: MonthlyMaintenanceMetric[];
  isSamplePreview: boolean;
  onEnableSample?: () => void;
}

export function MaintenanceChart({
  data,
  isSamplePreview,
  onEnableSample,
}: MaintenanceChartProps) {
  const { t, i18n } = useTranslation();
  const { intlLocale } = getLanguageMetadata(i18n.language);

  if (data.length === 0) {
    return (
      <EmptyState
        title={t('dashboard.chartEmptyTitle')}
        description={t('dashboard.chartEmptyDesc')}
        actionLabel={onEnableSample ? t('dashboard.chartEmptyCta') : undefined}
        onAction={onEnableSample}
      />
    );
  }

  const maxValue = Math.max(
    1,
    ...data.map((d) => Math.max(d.completed, d.pending, d.reportsGenerated))
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-5">
          <span className="inline-flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-xs bg-[#0F172A] dark:bg-blue-400"
              aria-hidden="true"
            />
            {t('dashboard.chartCompleted')}
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-xs bg-[#1E3A8A]/45 dark:bg-sky-300/70"
              aria-hidden="true"
            />
            {t('dashboard.chartReports')}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" aria-hidden="true" />
            {t('dashboard.chartPending')}
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
          {isSamplePreview ? t('dashboard.chartSampleLabel') : t('dashboard.chartLiveLabel')}
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="grid min-w-[320px] grid-cols-6 gap-3 sm:gap-5 pt-2">
          {data.map((item) => {
            const completedPct = Math.round((item.completed / maxValue) * 100);
            const reportsPct = Math.round((item.reportsGenerated / maxValue) * 100);
            const pendingPct = Math.round((item.pending / maxValue) * 100);

            return (
              <div key={item.month} className="flex flex-col items-center">
                <div className="flex h-44 w-full items-end justify-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 px-1">
                  <div
                    className="w-3 sm:w-4 rounded-t bg-[#0F172A] dark:bg-blue-400 transition-all"
                    style={{ height: `${Math.max(completedPct, 8)}%` }}
                    title={`${item.month}: ${item.completed}`}
                  />
                  <div
                    className="w-3 sm:w-4 rounded-t bg-[#1E3A8A]/45 dark:bg-sky-300/70 transition-all"
                    style={{ height: `${Math.max(reportsPct, 8)}%` }}
                    title={`${item.month}: ${item.reportsGenerated}`}
                  />
                  <div
                    className="w-3 sm:w-4 rounded-t bg-amber-500 transition-all"
                    style={{ height: `${Math.max(pendingPct, 8)}%` }}
                    title={`${item.month}: ${item.pending}`}
                  />
                </div>
                <span className="mt-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                  {item.month}
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatLocaleNumber(item.completed, intlLocale, 0)}/
                  {formatLocaleNumber(item.pending, intlLocale, 0)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
