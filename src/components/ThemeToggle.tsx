import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext.tsx';
import { cn } from '../utils/formatters.ts';

interface ThemeToggleProps {
  className?: string;
  showLabelOnDesktop?: boolean;
}

export function ThemeToggle({ className, showLabelOnDesktop = false }: ThemeToggleProps) {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const labelText = isDark ? t('common.switchToLight') : t('common.switchToDark');

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={labelText}
      title={labelText}
      className={cn(
        'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 shrink-0 cursor-pointer',
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-slate-700" aria-hidden="true" />
      )}
      {showLabelOnDesktop && (
        <span className="hidden xl:inline text-xs font-medium whitespace-nowrap">
          {isDark ? t('common.light') : t('common.dark')}
        </span>
      )}
    </button>
  );
}
