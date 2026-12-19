import { useEffect } from 'react';
import { Check, Info, ShieldCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  formatPlanCurrencyAmount,
  PRICING_PLANS,
  SUPPORTED_CURRENCIES,
  type BillingCycle,
  type CurrencyCode,
  type PricingPlanConfig,
} from '../config/pricingConfig.ts';
import { cn } from '../utils/formatters.ts';

interface PricingControlsBarProps {
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  billingCycle: BillingCycle;
  onBillingCycleChange: (cycle: BillingCycle) => void;
}

export function PricingControlsBar({
  currency,
  onCurrencyChange,
  billingCycle,
  onBillingCycleChange,
}: PricingControlsBarProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {/* Billing Cycle Toggle */}
      <div className="flex flex-wrap items-center gap-3">
        <div
          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
          role="group"
          aria-label="Billing interval"
        >
          <button
            type="button"
            onClick={() => onBillingCycleChange('monthly')}
            className={cn(
              'rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
              billingCycle === 'monthly'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            )}
          >
            {t('pricing.monthly')}
          </button>
          <button
            type="button"
            onClick={() => onBillingCycleChange('yearly')}
            className={cn(
              'rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
              billingCycle === 'yearly'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            )}
          >
            {t('pricing.yearly')}
          </button>
        </div>
        <span className="text-xs font-medium text-[#1E3A8A] dark:text-blue-400">
          {billingCycle === 'yearly'
            ? t('pricing.yearlySavingsActive')
            : t('pricing.yearlySavingsPrompt')}
        </span>
      </div>

      {/* Currency Selector */}
      <div className="flex items-center gap-2.5">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {t('pricing.currencyLabel')}
        </span>
        <div
          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
          role="group"
          aria-label="Pricing currency"
        >
          {(Object.keys(SUPPORTED_CURRENCIES) as CurrencyCode[]).map((code) => {
            const cfg = SUPPORTED_CURRENCIES[code];
            return (
              <button
                key={code}
                type="button"
                onClick={() => onCurrencyChange(code)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                  currency === code
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                )}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface PricingTierCardsGridProps {
  currency: CurrencyCode;
  billingCycle: BillingCycle;
  onSelectPlan: (plan: PricingPlanConfig) => void;
}

export function PricingTierCardsGrid({
  currency,
  billingCycle,
  onSelectPlan,
}: PricingTierCardsGridProps) {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
      {PRICING_PLANS.map((plan) => {
        const localized = plan.prices[currency];
        const displayedMonthly =
          billingCycle === 'monthly' ? localized.monthly : localized.yearlyMonthlyEquivalent;

        const translatedFeatures = t(`pricing.plans.${plan.id}.features`, {
          returnObjects: true,
        }) as string[];
        const featureList = Array.isArray(translatedFeatures) ? translatedFeatures : plan.features;

        return (
          <div
            key={plan.id}
            className={cn(
              'flex flex-col justify-between rounded-xl border p-6 transition-shadow',
              plan.highlighted
                ? 'border-[#0F172A] bg-white shadow-sm ring-1 ring-[#0F172A]/10 dark:border-blue-500 dark:bg-[#111B2E] dark:ring-blue-500/20'
                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]'
            )}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t(`pricing.plans.${plan.id}.audience`)}
                </span>
                {plan.highlighted && (
                  <span className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400 whitespace-nowrap">
                    {t('pricing.recommended')}
                  </span>
                )}
              </div>

              <h3 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
                {t(`pricing.plans.${plan.id}.name`)}
              </h3>

              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                  {formatPlanCurrencyAmount(displayedMonthly, currency)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {t('pricing.perMonth')}
                </span>
              </div>

              <div className="mt-1 min-h-[18px] text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {billingCycle === 'yearly' && localized.yearlyTotal > 0
                  ? t('pricing.billedYearly', {
                      amount: formatPlanCurrencyAmount(localized.yearlyTotal, currency),
                    })
                  : billingCycle === 'yearly'
                    ? t('pricing.freeForever')
                    : t('pricing.billedMonthly')}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {t(`pricing.plans.${plan.id}.summary`)}
              </p>

              <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-5 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-200">
                {featureList.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400"
                      aria-hidden="true"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 pt-2">
              <button
                type="button"
                onClick={() => onSelectPlan(plan)}
                className={cn(
                  'w-full rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer',
                  plan.highlighted
                    ? 'bg-[#0F172A] text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500'
                    : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
                )}
              >
                {t(`pricing.plans.${plan.id}.cta`)}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface PlanUpgradeModalProps {
  plan: PricingPlanConfig | null;
  currency: CurrencyCode;
  billingCycle: BillingCycle;
  onClose: () => void;
}

export function PlanUpgradeModal({
  plan,
  currency,
  billingCycle,
  onClose,
}: PlanUpgradeModalProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!plan) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [plan, onClose]);

  if (!plan) return null;

  const localized = plan.prices[currency];
  const priceDisplay =
    billingCycle === 'monthly'
      ? `${formatPlanCurrencyAmount(localized.monthly, currency)}${t('pricing.perMonth')}`
      : `${formatPlanCurrencyAmount(localized.yearlyMonthlyEquivalent, currency)}${t('pricing.perMonth')} (${formatPlanCurrencyAmount(localized.yearlyTotal, currency)})`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-upgrade-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#0F172A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <div className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
              {t('pricing.modalKicker')}
            </div>
            <h3
              id="plan-upgrade-modal-title"
              className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {t('pricing.modalTitle', { plan: t(`pricing.plans.${plan.id}.name`) })}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">
                {t('pricing.modalBillingLabel')}
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                {priceDisplay}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">
                {t('pricing.modalQuotaLabel')}
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                {t('pricing.modalQuotaValue', { count: plan.limits.aiReportsPerMonth })}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">
                {t('pricing.modalSeatsLabel')}
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                {t('pricing.modalSeatsValue', { count: plan.limits.maxTeamMembers })}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
            <span>{t('pricing.modalNotice')}</span>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
            <span>{t('pricing.modalServerNote')}</span>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
          >
            {t('common.closeNotice')}
          </button>
        </div>
      </div>
    </div>
  );
}
