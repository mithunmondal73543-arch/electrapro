import { ArrowLeft, Box, Compass, Layers, ShieldAlert, Thermometer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId } from '../types/index.ts';
import { ResilientImage } from '../components/StatePrimitives.tsx';

interface Visualization3DPageProps {
  onNavigate: (route: ModuleRouteId) => void;
}

const PLANNED_3D_CAPABILITIES = [
  {
    icon: Compass,
    titleKey: 'modules.planned3d.orbitTitle',
    descKey: 'modules.planned3d.orbitDesc',
  },
  {
    icon: Layers,
    titleKey: 'modules.planned3d.isolationTitle',
    descKey: 'modules.planned3d.isolationDesc',
  },
  {
    icon: Thermometer,
    titleKey: 'modules.planned3d.thermalTitle',
    descKey: 'modules.planned3d.thermalDesc',
  },
  {
    icon: ShieldAlert,
    titleKey: 'modules.planned3d.clearanceTitle',
    descKey: 'modules.planned3d.clearanceDesc',
  },
] as const;

export function Visualization3DPage({ onNavigate }: Visualization3DPageProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white dark:bg-[#1E3A8A]">
            <Box className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{t('modules.twin3d.tag')}</span>
            </div>
            <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('nav.modules.visualization-3d')}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t('landing.twinDescription')}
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

      {/* Professional Placeholder Viewport */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="relative bg-slate-100 dark:bg-slate-900 lg:col-span-7">
            <ResilientImage
              src="/src/assets/images/preview_3d_switchgear_1797175818976.jpg"
              alt="Concept 3D cutaway rendering of an industrial power distribution switchgear room"
              fallbackTitle="3D Switchgear Viewport Placeholder"
              className="h-full min-h-[300px] w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-between p-6 lg:col-span-5">
            <div>
              <div className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400">
                {t('modules.twin3d.kicker')}
              </div>
              <h2 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
                {t('modules.twin3d.viewportTitle')}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {t('modules.twin3d.viewportDesc')}
              </p>

              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                {t('modules.twin3d.firestoreNote')}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 dark:border-slate-800 pt-5">
              <button
                type="button"
                onClick={() => onNavigate('equipment')}
                className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
              >
                {t('modules.twin3d.inspectEquipment')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('industrial-maintenance')}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {t('nav.modules.industrial-maintenance')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Planned Interactive 3D Features Explanation */}
      <section
        aria-label={t('modules.twin3d.plannedTitle')}
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A]"
      >
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          {t('modules.twin3d.plannedTitle')}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {t('modules.twin3d.plannedSubtitle')}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {PLANNED_3D_CAPABILITIES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.titleKey}
                className="flex items-start gap-3.5 rounded-lg border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 text-[#1E3A8A] dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {t(feature.titleKey)}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {t(feature.descKey)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
