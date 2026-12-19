import { useState } from 'react';
import { ArrowLeft, ChevronDown, CreditCard, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId } from '../types/index.ts';
import { type BillingCycle, type PricingPlanConfig } from '../config/pricingConfig.ts';
import { useCurrencyPreference } from '../utils/useCurrencyPreference.ts';
import {
  PlanUpgradeModal,
  PricingControlsBar,
  PricingTierCardsGrid,
} from '../components/PricingSectionComponents.tsx';
import { cn } from '../utils/formatters.ts';

interface SubscriptionPlansPageProps {
  onNavigate: (route: ModuleRouteId) => void;
}

const COMPARISON_KEYS = [
  'reports',
  'seats',
  'equipment',
  'exports',
  'twin3d',
  'scheduling',
  'industrial',
] as const;

export function SubscriptionPlansPage({ onNavigate }: SubscriptionPlansPageProps) {
  const { t } = useTranslation();
  const [currency, handleCurrencyChange] = useCurrencyPreference();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<PricingPlanConfig | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const faqItems = t('pricing.faqs', { returnObjects: true }) as Array<{ q: string; a: string }>;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white dark:bg-[#1E3A8A]">
            <CreditCard className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{t('pricing.kicker')}</span>
              <span aria-hidden="true">·</span>
              <span>{t('pricing.phaseNotice')}</span>
            </div>
            <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('pricing.pageTitle')}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t('pricing.pageSubtitle')}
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

      {/* Honest Server-Enforced & Inactive Payment Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-700 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-300">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400"
          aria-hidden="true"
        />
        <div>
          <strong className="text-slate-900 dark:text-white">
            {t('pricing.inactivePaymentBannerTitle')}
          </strong>{' '}
          {t('pricing.inactivePaymentBannerBody')}
        </div>
      </div>

      {/* Currency & Billing Interval Controls */}
      <PricingControlsBar
        currency={currency}
        onCurrencyChange={handleCurrencyChange}
        billingCycle={billingCycle}
        onBillingCycleChange={setBillingCycle}
      />

      {/* Four Pricing Cards */}
      <PricingTierCardsGrid
        currency={currency}
        billingCycle={billingCycle}
        onSelectPlan={setSelectedPlan}
      />

      {/* Plan Comparison Matrix */}
      <section
        aria-label={t('pricing.comparisonTitle')}
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A]"
      >
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {t('pricing.comparisonTitle')}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {t('pricing.comparisonSubtitle')}
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 pe-4">{t('pricing.capabilityCol')}</th>
                <th className="py-3 px-4">{t('pricing.plans.free.name')}</th>
                <th className="py-3 px-4">{t('pricing.plans.starter.name')}</th>
                <th className="py-3 px-4 text-[#1E3A8A] dark:text-blue-400">
                  {t('pricing.plans.professional.name')}
                </th>
                <th className="py-3 ps-4">{t('pricing.plans.business.name')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {COMPARISON_KEYS.map((rowKey) => (
                <tr
                  key={rowKey}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3.5 pe-4 font-medium text-slate-900 dark:text-slate-100">
                    {t(`pricing.comparisonRows.${rowKey}.label`)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 tabular-nums">
                    {t(`pricing.comparisonRows.${rowKey}.free`)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 tabular-nums">
                    {t(`pricing.comparisonRows.${rowKey}.starter`)}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-white tabular-nums">
                    {t(`pricing.comparisonRows.${rowKey}.professional`)}
                  </td>
                  <td className="py-3.5 ps-4 text-slate-600 dark:text-slate-300 tabular-nums">
                    {t(`pricing.comparisonRows.${rowKey}.business`)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pricing FAQ Section */}
      <section
        aria-label={t('pricing.faqTitle')}
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A]"
      >
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {t('pricing.faqTitle')}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {t('pricing.faqSubtitle')}
        </p>

        <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800">
          {Array.isArray(faqItems) &&
            faqItems.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div key={faq.q} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 text-start font-display text-sm font-semibold text-slate-900 hover:text-[#1E3A8A] dark:text-white dark:hover:text-blue-400 transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150',
                        isOpen && 'rotate-180'
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
        </div>
      </section>

      <PlanUpgradeModal
        plan={selectedPlan}
        currency={currency}
        billingCycle={billingCycle}
        onClose={() => setSelectedPlan(null)}
      />
    </div>
  );
}
