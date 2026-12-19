import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getLanguageMetadata } from '../i18n/languages.ts';
import { cn, formatMetricValue } from '../utils/formatters.ts';

interface MetricCardProps {
  label: string;
  value: number | null;
  context: string;
  icon: LucideIcon;
  tone?: 'neutral' | 'navy' | 'amber' | 'emerald';
}

export function MetricCard({
  label,
  value,
  context,
  icon: Icon,
  tone = 'neutral',
}: MetricCardProps) {
  const { i18n } = useTranslation();
  const { intlLocale } = getLanguageMetadata(i18n.language);

  const iconStyles: Record<NonNullable<MetricCardProps['tone']>, string> = {
    neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    navy: 'bg-blue-50 text-[#1E3A8A] dark:bg-blue-950/70 dark:text-blue-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}</span>
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            iconStyles[tone]
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
        {formatMetricValue(value, intlLocale)}
      </div>
      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{context}</p>
    </div>
  );
}
