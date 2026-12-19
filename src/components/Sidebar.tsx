import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Globe, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId, SidebarGroup } from '../types/index.ts';
import { useExperienceMode } from '../context/ExperienceModeContext.tsx';
import { cn } from '../utils/formatters.ts';
import { APP_MODULES } from './navigationConfig.ts';
import { BrandMark } from './BrandMark.tsx';
import { LanguageSelector } from './LanguageSelector.tsx';

interface SidebarProps {
  activeRoute: ModuleRouteId;
  onNavigate: (route: ModuleRouteId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const GROUPS_ORDER: SidebarGroup[] = ['operations', 'home', 'engineering', 'network', 'system'];

export function Sidebar({
  activeRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { t } = useTranslation();
  const { mode, setMode } = useExperienceMode();
  const [mobileQuery, setMobileQuery] = useState('');

  const visibleModules = APP_MODULES.filter((item) => item.modes.includes(mode));

  useEffect(() => {
    if (!mobileOpen) {
      setMobileQuery('');
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (route: ModuleRouteId) => {
    onNavigate(route);
    onCloseMobile();
  };

  const renderNavItems = (isCollapsed: boolean, filterQuery = '') => {
    const normalized = filterQuery.trim().toLowerCase();

    return (
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {GROUPS_ORDER.map((group) => {
          const items = visibleModules.filter((item) => {
            if (item.group !== group) return false;
            if (!normalized) return true;
            const translatedLabel = t(`nav.modules.${item.id}`).toLowerCase();
            return (
              translatedLabel.includes(normalized) || item.label.toLowerCase().includes(normalized)
            );
          });
          if (items.length === 0) return null;

          return (
            <div key={group}>
              {!isCollapsed && (
                <div className="px-3 pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t(`nav.groups.${group}`)}
                </div>
              )}
              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.id;
                  const translatedLabel = t(`nav.modules.${item.id}`);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        title={isCollapsed ? translatedLabel : undefined}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800',
                          isCollapsed && 'justify-center px-2',
                          isActive
                            ? 'bg-[#0F172A] text-white shadow-xs dark:bg-[#1E3A8A]'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                        )}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {!isCollapsed && <span className="truncate">{translatedLabel}</span>}
                        </span>
                        {!isCollapsed && !item.isImplemented && (
                          <span
                            className={cn(
                              'text-[11px] font-normal shrink-0',
                              isActive
                                ? 'text-slate-300'
                                : 'text-slate-400 dark:text-slate-500'
                            )}
                          >
                            {t('nav.moduleStatus.preview')}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {normalized &&
          visibleModules.every(
            (item) =>
              !t(`nav.modules.${item.id}`).toLowerCase().includes(normalized) &&
              !item.label.toLowerCase().includes(normalized)
          ) && (
            <div className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('nav.noSearchMatches', { query: filterQuery })}
            </div>
          )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className={cn(
          'hidden lg:flex lg:flex-col lg:shrink-0 border-e border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#0D1526] transition-[width] duration-200 no-print',
          collapsed ? 'w-[76px]' : 'w-[264px]'
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-slate-200 dark:border-slate-800 px-4',
            collapsed ? 'justify-center' : 'justify-between'
          )}
        >
          <BrandMark compact={collapsed} onClick={() => handleSelect('landing')} />
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-slate-200 dark:border-slate-800 py-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        )}

        {renderNavItems(collapsed)}

        <div className="border-t border-slate-200 dark:border-slate-800 p-3">
          <button
            type="button"
            onClick={() => handleSelect('landing')}
            title={collapsed ? t('nav.publicLanding') : undefined}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer',
              collapsed && 'justify-center px-2'
            )}
          >
            {collapsed ? (
              <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <>
                <ArrowLeft className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                <span className="truncate">{t('nav.backToLanding')}</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile slide-over navigation */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col bg-white dark:bg-[#0D1526] shadow-xl border-e border-slate-200 dark:border-slate-800">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4">
              <BrandMark onClick={() => handleSelect('landing')} />
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="border-b border-slate-100 dark:border-slate-800 px-3 py-2.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={mobileQuery}
                  onChange={(e) => setMobileQuery(e.target.value)}
                  placeholder={t('nav.searchPlaceholder')}
                  aria-label={t('nav.searchPlaceholder')}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 ps-8 pe-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {renderNavItems(false, mobileQuery)}

            <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-3">
              <div>
                <div className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t('experienceMode.label')}
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setMode('home')}
                    className={cn(
                      'rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      mode === 'home'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    )}
                  >
                    {t('experienceMode.homeShort')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('professional')}
                    className={cn(
                      'rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      mode === 'professional'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    )}
                  >
                    {t('experienceMode.proShort')}
                  </button>
                </div>
              </div>
              <div>
                <div className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t('common.language')}
                </div>
                <LanguageSelector variant="full" align="start" onSelectComplete={onCloseMobile} />
              </div>
              <button
                type="button"
                onClick={() => handleSelect('landing')}
                className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                <span>{t('nav.publicLanding')}</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
