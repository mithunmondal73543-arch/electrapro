import type { ReactNode } from 'react';
import type { ModuleRouteId } from '../types/index.ts';
import { Sidebar } from '../components/Sidebar.tsx';
import { TopNav } from '../components/TopNav.tsx';

interface AppLayoutProps {
  activeRoute: ModuleRouteId;
  onNavigate: (route: ModuleRouteId) => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  mobileMenuOpen: boolean;
  onOpenMobileMenu: () => void;
  onCloseMobileMenu: () => void;
  children: ReactNode;
}

export function AppLayout({
  activeRoute,
  onNavigate,
  sidebarCollapsed,
  onToggleSidebar,
  mobileMenuOpen,
  onOpenMobileMenu,
  onCloseMobileMenu,
  children,
}: AppLayoutProps) {
  return (
    <div className="flex min-h-screen bg-slate-50/40 text-slate-900 dark:bg-[#0B1220] dark:text-slate-100 transition-colors duration-150">
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={onToggleSidebar}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={onCloseMobileMenu}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav
          activeRoute={activeRoute}
          onNavigate={onNavigate}
          onOpenMobileMenu={onOpenMobileMenu}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1320px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
