import { useEffect, useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId } from '../types/index.ts';
import { ThemeToggle } from '../components/ThemeToggle.tsx';
import { LanguageSelector } from '../components/LanguageSelector.tsx';

interface MarketingLayoutProps {
  onNavigate: (route: ModuleRouteId) => void;
  children: ReactNode;
}

export function MarketingLayout({ onNavigate, children }: MarketingLayoutProps) {
  const { t } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const navLinks = [
    { label: t('nav.platform'), targetId: 'platform' },
    { label: t('nav.aiDiagnostics'), targetId: 'ai-maintenance' },
    { label: t('nav.twin3d'), targetId: 'visualization-3d' },
    { label: t('nav.industrial'), targetId: 'industrial' },
    { label: t('nav.pricing'), targetId: 'pricing' },
  ];

  const scrollToSection = (targetId: string) => {
    setMobileMenuOpen(false);
    if (targetId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-[#0B1220] dark:text-slate-100 flex flex-col transition-colors duration-150">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-[#0D1526]/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 sm:gap-6 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single clean brand wordmark */}
          <button
            type="button"
            onClick={() => scrollToSection('top')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F172A] dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('brand.name')}
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {navLinks.map((link) => (
              <button
                key={link.targetId}
                type="button"
                onClick={() => scrollToSection(link.targetId)}
                className="hover:text-[#0F172A] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Language Selector + Theme Toggle + Primary Workspace Action + Mobile Menu */}
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <LanguageSelector variant="navbar" className="hidden sm:block" />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('dashboard');
              }}
              className="hidden min-[380px]:inline-flex rounded-lg bg-[#0F172A] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('nav.openWorkspace')}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle site menu"
              aria-expanded={mobileMenuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200 lg:hidden cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0D1526] lg:hidden space-y-3">
            <ul className="space-y-1">
              {navLinks.map((link) => (
                <li key={link.targetId}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(link.targetId)}
                    className="block w-full text-start rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <div className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('common.language')}
              </div>
              <LanguageSelector
                variant="full"
                align="start"
                onSelectComplete={() => setMobileMenuOpen(false)}
              />
            </div>
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('dashboard');
                }}
                className="w-full rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
              >
                {t('nav.openWorkspace')}
              </button>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#09101D]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-1">
              <div className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                {t('brand.name')}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {t('landing.footerTagline')}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                {t('landing.footerPlatform')}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.dashboard')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('ai-reports')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.ai-reports')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('equipment')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.equipment')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('visualization-3d')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.visualization-3d')}
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                {t('landing.footerSolutions')}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('industrial-maintenance')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.industrial-maintenance')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('calculators')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.calculators')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('electrician-directory')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.electrician-directory')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('home-assistant')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.home-assistant')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('homeowner-services')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.homeowner-services')}
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                {t('landing.footerGovernance')}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('subscription-plans')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.subscription-plans')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('settings')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.settings')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin-dashboard')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {t('nav.modules.admin-dashboard')}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center">
            <span>{t('common.copyright')}</span>
            <span>{t('common.footerRelease')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
