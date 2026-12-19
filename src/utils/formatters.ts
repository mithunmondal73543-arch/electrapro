export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function formatMetricValue(value: number | null, intlLocale = 'en-US'): string {
  if (value === null || Number.isNaN(value)) {
    return '—';
  }
  return new Intl.NumberFormat(intlLocale).format(value);
}

export function formatLocaleNumber(value: number, intlLocale = 'en-US', maximumFractionDigits = 1): string {
  return new Intl.NumberFormat(intlLocale, {
    maximumFractionDigits,
  }).format(value);
}

export function formatRelativeTimestamp(isoString: string, intlLocale = 'en-US'): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat(intlLocale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatFullDate(isoString: string, intlLocale = 'en-US'): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat(intlLocale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}
