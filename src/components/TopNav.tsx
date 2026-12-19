import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, Menu, Search, Settings, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId, NotificationItem } from '../types/index.ts';
import { useAuth } from '../auth/AuthContext.tsx';
import { useExperienceMode } from '../context/ExperienceModeContext.tsx';
import { APP_MODULES } from './navigationConfig.ts';
import { BrandMark } from './BrandMark.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';
import { LanguageSelector } from './LanguageSelector.tsx';
import { cn } from '../utils/formatters.ts';

interface TopNavProps {
  activeRoute: ModuleRouteId;
  onNavigate: (route: ModuleRouteId) => void;
  onOpenMobileMenu: () => void;
}

export function TopNav({ activeRoute, onNavigate, onOpenMobileMenu }: TopNavProps) {
  const { t } = useTranslation();
  const auth = useAuth();
  const { mode, setMode, isHomeMode } = useExperienceMode();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const notifications: NotificationItem[] = useMemo(
    () => [
      {
        id: 'notif-1',
        title: t('notifications.item1Title'),
        detail: t('notifications.item1Detail'),
        timestamp: t('notifications.justNow'),
        read: Boolean(readIds['notif-1']),
      },
      {
        id: 'notif-2',
        title: t('notifications.item2Title'),
        detail: t('notifications.item2Detail'),
        timestamp: t('notifications.systemSetup'),
        read: Boolean(readIds['notif-2']),
      },
    ],
    [t, readIds]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return APP_MODULES.filter((mod) => {
      if (!mod.modes.includes(mode)) return false;
      const translatedLabel = t(`nav.modules.${mod.id}`).toLowerCase();
      const translatedSummary = t(`nav.moduleSummaries.${mod.id}`).toLowerCase();
      return (
        translatedLabel.includes(q) ||
        translatedSummary.includes(q) ||
        mod.label.toLowerCase().includes(q) ||
        mod.description.toLowerCase().includes(q)
      );
    }).slice(0, 6);
  }, [searchQuery, t, mode]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const markAllRead = () => {
    setReadIds({ 'notif-1': true, 'notif-2': true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs dark:border-slate-800 dark:bg-[#0D1526]/95 sm:px-6 no-print">
      {/* Left: Mobile drawer toggle + Brand/Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden cursor-pointer shrink-0"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="lg:hidden">
          <BrandMark onClick={() => onNavigate('landing')} />
        </div>

        <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="font-display font-semibold text-slate-900 hover:text-[#1E3A8A] dark:text-white dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('brand.name')}
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
          <span className="font-medium text-slate-600 dark:text-slate-300 truncate">
            {t(`nav.modules.${activeRoute}`, { defaultValue: t('brand.name') })}
          </span>
        </div>
      </div>

      {/* Center: Global module & tool search */}
      <div ref={searchRef} className="relative flex-1 max-w-md hidden md:block">
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder={t('nav.searchPlaceholder')}
            aria-label={t('nav.searchPlaceholder')}
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 ps-9 pe-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-950"
          />
        </div>

        {searchOpen && searchQuery.trim().length > 0 && (
          <div className="absolute start-0 end-0 mt-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-[#0F172A] z-40">
            {searchResults.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                {t('nav.noSearchMatches', { query: searchQuery })}
              </div>
            ) : (
              <ul>
                {searchResults.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <li key={mod.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(mod.id);
                          setSearchQuery('');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-start gap-3 rounded-lg px-3 py-2 text-start hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                              {t(`nav.modules.${mod.id}`)}
                            </span>
                            {!mod.isImplemented && (
                              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 shrink-0">
                                {t('nav.moduleStatus.preview')}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {t(`nav.moduleSummaries.${mod.id}`)}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Right: Language Selector, Theme Toggle, Notifications, Account Settings, User Profile */}
      <div className="flex items-center gap-2 shrink-0">
        <LanguageSelector variant="navbar" className="hidden sm:block" />
        <ThemeToggle />

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label={`${t('common.notifications')} (${unreadCount})`}
            aria-expanded={notifOpen}
            className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -end-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1E3A8A] px-1 font-mono text-[10px] font-semibold text-white dark:bg-blue-500">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute end-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-[#0F172A] z-40">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {t('common.notifications')}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('common.markRead')}
                  </button>
                )}
              </div>
              <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.map((item) => (
                  <li key={item.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'text-xs font-semibold',
                          item.read ? 'text-slate-600 dark:text-slate-400' : 'text-slate-900 dark:text-white'
                        )}
                      >
                        {item.title}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Account Settings shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          aria-label={t('nav.modules.settings')}
          title={t('nav.modules.settings')}
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer',
            activeRoute === 'settings'
              ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-blue-600 dark:bg-[#1E3A8A]'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
          )}
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* User Profile + Language Setting */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-expanded={profileOpen}
            className="flex h-10 items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <User className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">
              {isHomeMode ? t('experienceMode.homeShort') : t('experienceMode.proShort')}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute end-0 mt-2 w-72 sm:w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-[#0F172A] z-40">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {auth.user
                  ? auth.user.displayName || auth.user.email || t('common.authPendingTitle')
                  : t('common.authPendingTitle')}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {auth.phaseNotice}
              </p>

              <div className="mt-2.5">
                {auth.user ? (
                  <button
                    type="button"
                    onClick={() => void auth.signOutUser()}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                  >
                    {t('electricianFinder.signOutBtn')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void auth.signInWithGoogle()}
                    className="rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
                  >
                    {t('electricianFinder.signInGoogleBtn')}
                  </button>
                )}
              </div>

              <div className="mt-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t('experienceMode.label')}
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setMode('home')}
                    className={cn(
                      'rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      isHomeMode
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    )}
                  >
                    {t('experienceMode.homeShort')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('professional')}
                    className={cn(
                      'rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      !isHomeMode
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    )}
                  >
                    {t('experienceMode.proShort')}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {isHomeMode ? t('experienceMode.homeDesc') : t('experienceMode.proDesc')}
                </p>
              </div>

              <div className="mt-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t('common.language')}
                </div>
                <LanguageSelector variant="full" align="end" />
              </div>

              <div className="mt-3 border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('settings');
                    setProfileOpen(false);
                  }}
                  className="w-full rounded-lg bg-slate-100 px-3 py-2 text-start text-xs font-medium text-slate-800 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  {t('common.inspectReadiness')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('landing');
                    setProfileOpen(false);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-start text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                >
                  {t('common.returnLanding')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
