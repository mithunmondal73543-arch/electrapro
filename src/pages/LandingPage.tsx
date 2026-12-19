import { useState } from 'react';
import { ArrowRight, Box, Calculator, Check, Cpu, Factory, FileBarChart2, ShieldCheck, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId } from '../types/index.ts';
import { APP_MODULES } from '../components/navigationConfig.ts';
import { ResilientImage } from '../components/StatePrimitives.tsx';
import { type BillingCycle, type PricingPlanConfig } from '../config/pricingConfig.ts';
import { useCurrencyPreference } from '../utils/useCurrencyPreference.ts';
import {
  PlanUpgradeModal,
  PricingControlsBar,
  PricingTierCardsGrid,
} from '../components/PricingSectionComponents.tsx';

interface LandingPageProps {
  onNavigate: (route: ModuleRouteId) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { t } = useTranslation();
  const [currency, handleCurrencyChange] = useCurrencyPreference();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<PricingPlanConfig | null>(null);

  const coreFeatures = [
    {
      index: '01.',
      title: t('landing.features.f1Title'),
      description: t('landing.features.f1Desc'),
      route: 'equipment' as ModuleRouteId,
      icon: Cpu,
      span: 'lg:col-span-2',
    },
    {
      index: '02.',
      title: t('landing.features.f2Title'),
      description: t('landing.features.f2Desc'),
      route: 'ai-reports' as ModuleRouteId,
      icon: FileBarChart2,
      span: 'lg:col-span-1',
    },
    {
      index: '03.',
      title: t('landing.features.f3Title'),
      description: t('landing.features.f3Desc'),
      route: 'calculators' as ModuleRouteId,
      icon: Calculator,
      span: 'lg:col-span-1',
    },
    {
      index: '04.',
      title: t('landing.features.f4Title'),
      description: t('landing.features.f4Desc'),
      route: 'electrician-directory' as ModuleRouteId,
      icon: Users,
      span: 'lg:col-span-2',
    },
  ];

  return (
    <div id="top" className="bg-white text-slate-900 dark:bg-[#0B1220] dark:text-slate-100">
      {/* 1. Hero Section */}
      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1220]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('landing.heroKicker')}
              </div>
              <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.15] tracking-tight text-[#0F172A] dark:text-white text-balance">
                {t('landing.heroTitle')}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
                {t('landing.heroDescription')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('landing.heroPrimaryCta')}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('visualization-3d')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('landing.heroSecondaryCta')}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <ResilientImage
                  src="/src/assets/images/hero_electrical_facility_1797175819970.jpg"
                  alt="Modern industrial electrical control room and navy switchgear bays"
                  fallbackTitle="ElectraPro Control & Switchgear Gallery"
                  className="h-full min-h-[280px] w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Grounded Platform Architecture Strip */}
          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-slate-200 dark:border-slate-800 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:pe-4">
              <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t('landing.strip.modulesTitle')}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t('landing.strip.modulesDesc')}
              </p>
            </div>
            <div className="sm:pe-4">
              <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t('landing.strip.aiTitle')}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t('landing.strip.aiDesc')}
              </p>
            </div>
            <div className="sm:pe-4">
              <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t('landing.strip.nfpaTitle')}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t('landing.strip.nfpaDesc')}
              </p>
            </div>
            <div>
              <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t('landing.strip.cloudTitle')}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t('landing.strip.cloudDesc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Product Introduction & Main Features */}
      <section
        id="platform"
        className="scroll-mt-16 border-b border-slate-200 bg-slate-50/60 py-16 dark:border-slate-800 dark:bg-[#0E1729] lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
              {t('landing.platformKicker')}
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {t('landing.platformTitle')}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {t('landing.platformDescription')}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {coreFeatures.map((feature) => {
              const Icon = feature.icon;
              const isActiveModule =
                APP_MODULES.find((mod) => mod.id === feature.route)?.isImplemented ?? false;
              return (
                <div
                  key={feature.index}
                  className={`${feature.span} flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-sm dark:border-slate-800 dark:bg-[#0F172A]`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {feature.index}
                      </span>
                      <Icon className="h-5 w-5 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {feature.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onNavigate(feature.route)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A8A] hover:text-[#0F172A] dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer"
                    >
                      {isActiveModule ? t('landing.openActiveTool') : t('landing.openPreviewShell')}
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. AI Maintenance Section */}
      <section
        id="ai-maintenance"
        className="scroll-mt-16 border-b border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-[#0B1220] lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                <ResilientImage
                  src="/src/assets/images/ai_panel_inspection_1797175818770.jpg"
                  alt="Electrical engineer inspecting low-voltage distribution switchgear with diagnostic tablet"
                  fallbackTitle="Field Inspection & Diagnostic Capture"
                  className="aspect-4/3 w-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
                {t('landing.aiKicker')}
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                {t('landing.aiTitle')}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t('landing.aiDescription')}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-200 dark:border-slate-800 pt-6">
                <div>
                  <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {t('landing.aiPoint1Title')}
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {t('landing.aiPoint1Desc')}
                  </p>
                </div>
                <div>
                  <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {t('landing.aiPoint2Title')}
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {t('landing.aiPoint2Desc')}
                  </p>
                </div>
              </div>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => onNavigate('ai-reports')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t('landing.aiCta')}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 3D Visualization Preview Section */}
      <section
        id="visualization-3d"
        className="scroll-mt-16 border-b border-slate-200 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-[#0E1729] lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
                <Box className="h-4 w-4" aria-hidden="true" />
                <span>{t('landing.twinKicker')}</span>
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                {t('landing.twinTitle')}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t('landing.twinDescription')}
              </p>

              <ul className="mt-6 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <span>{t('landing.twinBullet1')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <span>{t('landing.twinBullet2')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <span>{t('landing.twinBullet3')}</span>
                </li>
              </ul>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => onNavigate('visualization-3d')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
                >
                  {t('landing.twinCta')}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#0F172A]">
                <ResilientImage
                  src="/src/assets/images/preview_3d_switchgear_1797175818976.jpg"
                  alt="Isometric 3D technical cutaway of an industrial power distribution switchgear room"
                  fallbackTitle="3D Switchgear Twin Preview"
                  className="h-full min-h-[280px] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Industrial Solutions Section */}
      <section
        id="industrial"
        className="scroll-mt-16 border-b border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-[#0B1220] lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
                <Factory className="h-4 w-4" aria-hidden="true" />
                <span>{t('landing.industrialKicker')}</span>
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                {t('landing.industrialTitle')}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t('landing.industrialDescription')}
              </p>

              <div className="mt-6 space-y-4 border-t border-slate-200 dark:border-slate-800 pt-6">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <div>
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {t('landing.industrialPoint1Title')}
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {t('landing.industrialPoint1Desc')}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <div>
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {t('landing.industrialPoint2Title')}
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {t('landing.industrialPoint2Desc')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('industrial-maintenance')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t('nav.modules.industrial-maintenance')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('homeowner-services')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t('nav.modules.homeowner-services')}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                <ResilientImage
                  src="/src/assets/images/industrial_substation_floor_1797175818901.jpg"
                  alt="Manufacturing plant electrical substation bay with medium-voltage transformer cabinets"
                  fallbackTitle="Industrial Substation Maintenance"
                  className="aspect-4/3 w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Pricing Preview Section */}
      <section
        id="pricing"
        className="scroll-mt-16 bg-slate-50/70 py-16 dark:bg-[#0E1729] lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
                {t('landing.pricingKicker')}
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t('landing.pricingTitle')}
              </h2>
              <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
                {t('landing.pricingDescription')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('subscription-plans')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A8A] hover:text-[#0F172A] dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('landing.pricingFullLink')}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-8">
            <PricingControlsBar
              currency={currency}
              onCurrencyChange={handleCurrencyChange}
              billingCycle={billingCycle}
              onBillingCycleChange={setBillingCycle}
            />
          </div>

          <div className="mt-8">
            <PricingTierCardsGrid
              currency={currency}
              billingCycle={billingCycle}
              onSelectPlan={setSelectedPlan}
            />
          </div>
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
