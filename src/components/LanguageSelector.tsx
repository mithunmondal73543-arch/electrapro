import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  getLanguageMetadata,
  SUPPORTED_LANGUAGES,
  type SupportedLanguageCode,
} from '../i18n/languages.ts';
import { changeAppLanguage } from '../i18n/index.ts';
import { useAuth } from '../auth/AuthContext.tsx';
import { cn } from '../utils/formatters.ts';

interface LanguageSelectorProps {
  variant?: 'navbar' | 'full';
  align?: 'start' | 'end';
  className?: string;
  onSelectComplete?: () => void;
}

export function LanguageSelector({
  variant = 'navbar',
  align = 'end',
  className,
  onSelectComplete,
}: LanguageSelectorProps) {
  const { t, i18n } = useTranslation();
  const { saveLanguagePreference } = useAuth();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [changing, setChanging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const currentLang = getLanguageMetadata(i18n.language);

  const filteredLanguages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      (lang) =>
        lang.nativeName.toLowerCase().includes(q) ||
        lang.englishName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q) ||
        lang.region.toLowerCase().includes(q)
    );
  }, [search]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    } else {
      setSearch('');
    }
  }, [open]);

  const handleSelect = async (code: SupportedLanguageCode) => {
    setChanging(true);
    try {
      await changeAppLanguage(code);
      saveLanguagePreference(code);
      setOpen(false);
      onSelectComplete?.();
    } finally {
      setChanging(false);
    }
  };

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={t('common.selectLanguage')}
        disabled={changing}
        className={cn(
          'inline-flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700',
          variant === 'navbar'
            ? 'h-10 px-2.5 sm:px-3 text-xs font-medium whitespace-nowrap shrink-0'
            : 'w-full px-3.5 py-2.5 text-sm font-medium'
        )}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <Globe className="h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
          <span className={cn('truncate', variant === 'navbar' && 'hidden sm:inline')}>
            {currentLang.nativeName}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150',
            open && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className={cn(
            'absolute z-50 mt-2 w-72 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-[#0F172A]',
            align === 'end' ? 'end-0' : 'start-0',
            variant === 'full' && 'w-full min-w-[260px]'
          )}
        >
          <div className="relative mb-2">
            <Search
              className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common.searchLanguages')}
              aria-label={t('common.searchLanguages')}
              className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 ps-8 pe-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500"
            />
          </div>

          <ul className="max-h-64 overflow-y-auto space-y-0.5 pe-0.5" role="listbox">
            {filteredLanguages.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                {t('common.noLanguageMatch')}
              </li>
            ) : (
              filteredLanguages.map((lang) => {
                const isSelected = lang.code === currentLang.code;
                return (
                  <li key={lang.code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => void handleSelect(lang.code)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-start text-xs transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-slate-100 font-semibold text-[#0F172A] dark:bg-[#1E3A8A]/40 dark:text-white'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/80'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900 dark:text-white">
                            {lang.nativeName}
                          </span>
                          {lang.dir === 'rtl' && (
                            <span className="font-mono text-[10px] text-[#1E3A8A] dark:text-blue-400">
                              RTL
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{lang.englishName}</span>
                          {lang.translationStatus === 'prepared' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{t('common.englishFallbackTag')}</span>
                            </>
                          )}
                        </div>
                      </div>
                      {isSelected && (
                        <Check
                          className="h-4 w-4 shrink-0 text-[#1E3A8A] dark:text-blue-400"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
