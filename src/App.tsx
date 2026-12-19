import { useCallback, useEffect, useState } from 'react';
import type { ModuleRouteId } from './types/index.ts';
import { AuthProvider } from './auth/AuthContext.tsx';
import { ExperienceModeProvider } from './context/ExperienceModeContext.tsx';
import { ThemeProvider } from './theme/ThemeContext.tsx';
import { MarketingLayout } from './layouts/MarketingLayout.tsx';
import { AppLayout } from './layouts/AppLayout.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { HomeAssistantPage } from './pages/HomeAssistantPage.tsx';
import { Visualization3DPage } from './pages/Visualization3DPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { SubscriptionPlansPage } from './pages/SubscriptionPlansPage.tsx';
import { AiReportsPage } from './pages/AiReportsPage.tsx';
import { ElectricianDirectoryPage } from './pages/ElectricianDirectoryPage.tsx';
import {
  AdminDashboardPage,
  CalculatorsPage,
  EquipmentPage,
  HomeownerServicesPage,
  IndustrialMaintenancePage,
} from './pages/ModuleShellPages.tsx';

import { useTranslation } from 'react-i18next';
import { EmptyState } from './components/StatePrimitives.tsx';

const VALID_ROUTES = new Set<ModuleRouteId>([
  'landing',
  'dashboard',
  'home-assistant',
  'ai-reports',
  'equipment',
  'visualization-3d',
  'calculators',
  'homeowner-services',
  'electrician-directory',
  'industrial-maintenance',
  'subscription-plans',
  'settings',
  'admin-dashboard',
]);

type ParsedRouteResult =
  | { kind: 'valid'; route: ModuleRouteId }
  | { kind: 'invalid'; raw: string };

function parseHashRoute(): ParsedRouteResult {
  const rawHash = window.location.hash.trim();
  if (!rawHash || rawHash === '#' || rawHash === '#/') {
    return { kind: 'valid', route: 'landing' };
  }
  if (rawHash.startsWith('#/app/')) {
    const routeId = rawHash.replace(/^#\/app\//, '').split('?')[0] as ModuleRouteId;
    if (VALID_ROUTES.has(routeId) && routeId !== 'landing') {
      return { kind: 'valid', route: routeId };
    }
    return { kind: 'invalid', raw: rawHash };
  }
  // Support shorthand hashes like #/dashboard or #/settings
  if (rawHash.startsWith('#/')) {
    const candidate = rawHash.replace(/^#\//, '').split('?')[0] as ModuleRouteId;
    if (VALID_ROUTES.has(candidate)) {
      return { kind: 'valid', route: candidate };
    }
    return { kind: 'invalid', raw: rawHash };
  }
  return { kind: 'valid', route: 'landing' };
}

function ElectraProRouter() {
  const { t, i18n } = useTranslation();
  const [routeState, setRouteState] = useState<ParsedRouteResult>(() => parseHashRoute());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeRoute: ModuleRouteId =
    routeState.kind === 'valid' ? routeState.route : 'dashboard';

  useEffect(() => {
    const onHashChange = () => {
      setRouteState(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (routeState.kind === 'invalid') {
      document.title = `ElectraPro · ${t('nav.notFound.title')}`;
    } else if (routeState.route === 'landing') {
      document.title = 'ElectraPro — Electrical Maintenance & Facility Management';
    } else {
      document.title = `ElectraPro · ${t(`nav.modules.${routeState.route}`)}`;
    }
  }, [routeState, t, i18n.language]);

  const handleNavigate = useCallback((route: ModuleRouteId) => {
    setRouteState({ kind: 'valid', route });
    setMobileMenuOpen(false);
    const targetHash = route === 'landing' ? '#/' : `#/app/${route}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (routeState.kind === 'valid' && routeState.route === 'landing') {
    return (
      <MarketingLayout onNavigate={handleNavigate}>
        <LandingPage onNavigate={handleNavigate} />
      </MarketingLayout>
    );
  }

  const renderWorkspacePage = () => {
    if (routeState.kind === 'invalid') {
      return (
        <div className="py-10">
          <EmptyState
            title={t('nav.notFound.title')}
            description={t('nav.notFound.description')}
            actionLabel={t('nav.notFound.goDashboard')}
            onAction={() => handleNavigate('dashboard')}
            secondaryLabel={t('common.returnLanding')}
            onSecondaryAction={() => handleNavigate('landing')}
            className="mx-auto max-w-xl bg-white dark:bg-[#0F172A]"
          />
        </div>
      );
    }

    switch (activeRoute) {
      case 'dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case 'home-assistant':
        return <HomeAssistantPage onNavigate={handleNavigate} />;
      case 'ai-reports':
        return <AiReportsPage onNavigate={handleNavigate} />;
      case 'equipment':
        return <EquipmentPage onNavigate={handleNavigate} />;
      case 'visualization-3d':
        return <Visualization3DPage onNavigate={handleNavigate} />;
      case 'calculators':
        return <CalculatorsPage onNavigate={handleNavigate} />;
      case 'homeowner-services':
        return <HomeownerServicesPage onNavigate={handleNavigate} />;
      case 'electrician-directory':
        return <ElectricianDirectoryPage onNavigate={handleNavigate} />;
      case 'industrial-maintenance':
        return <IndustrialMaintenancePage onNavigate={handleNavigate} />;
      case 'subscription-plans':
        return <SubscriptionPlansPage onNavigate={handleNavigate} />;
      case 'settings':
        return <SettingsPage onNavigate={handleNavigate} />;
      case 'admin-dashboard':
        return <AdminDashboardPage onNavigate={handleNavigate} />;
      default:
        return <DashboardPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <AppLayout
      activeRoute={activeRoute}
      onNavigate={handleNavigate}
      sidebarCollapsed={sidebarCollapsed}
      onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
      mobileMenuOpen={mobileMenuOpen}
      onOpenMobileMenu={() => setMobileMenuOpen(true)}
      onCloseMobileMenu={() => setMobileMenuOpen(false)}
    >
      {renderWorkspacePage()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ExperienceModeProvider>
          <ElectraProRouter />
        </ExperienceModeProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
