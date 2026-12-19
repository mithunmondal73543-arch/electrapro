import { cn } from '../utils/formatters.ts';

interface BrandMarkProps {
  compact?: boolean;
  onClick?: () => void;
  className?: string;
}

export function BrandMark({ compact = false, onClick, className }: BrandMarkProps) {
  const content = (
    <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap shrink-0', className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-white shadow-xs dark:bg-[#1E3A8A]">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          ElectraPro
        </span>
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 rounded-lg cursor-pointer"
        aria-label="ElectraPro Home"
      >
        {content}
      </button>
    );
  }

  return content;
}
