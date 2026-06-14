import { WEEKDAY_ORDER, WeekDay } from '@/types';
import type { Lang } from '@/i18n/translations';

const WEEKDAY_LABELS: Record<Lang, Record<WeekDay, string>> = {
  vi: {
    [WeekDay.MON]: 'T2',
    [WeekDay.TUE]: 'T3',
    [WeekDay.WED]: 'T4',
    [WeekDay.THU]: 'T5',
    [WeekDay.FRI]: 'T6',
    [WeekDay.SAT]: 'T7',
    [WeekDay.SUN]: 'CN',
  },
  en: {
    [WeekDay.MON]: 'Mon',
    [WeekDay.TUE]: 'Tue',
    [WeekDay.WED]: 'Wed',
    [WeekDay.THU]: 'Thu',
    [WeekDay.FRI]: 'Fri',
    [WeekDay.SAT]: 'Sat',
    [WeekDay.SUN]: 'Sun',
  },
};

const EVERY_DAY: Record<Lang, string> = { vi: 'Mọi ngày', en: 'Every day' };
const INTL_LOCALE: Record<Lang, string> = { vi: 'vi-VN', en: 'en-GB' };

// Module-level locale state, updated by the I18n provider via setFormatLocale().
let currentLang: Lang = 'vi';
let dateTimeFmt = makeDateTimeFmt(currentLang);
let dateFmt = makeDateFmt(currentLang);

function makeDateTimeFmt(lang: Lang): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function makeDateFmt(lang: Lang): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function setFormatLocale(lang: Lang): void {
  currentLang = lang;
  dateTimeFmt = makeDateTimeFmt(lang);
  dateFmt = makeDateFmt(lang);
}

export function weekDayLabel(day: WeekDay): string {
  return WEEKDAY_LABELS[currentLang][day];
}

export function formatOpenDays(days: WeekDay[] | null): string {
  if (!days || days.length === 0) return EVERY_DAY[currentLang];
  const sorted = WEEKDAY_ORDER.filter((d) => days.includes(d));
  return sorted.map(weekDayLabel).join(', ');
}

/** Trim Postgres `HH:mm:ss` to `HH:mm` for display. */
export function formatTime(value: string | null): string {
  if (!value) return '—';
  return value.length >= 5 ? value.slice(0, 5) : value;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return dateTimeFmt.format(d);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return dateFmt.format(d);
}

/**
 * Convert a value from a `datetime-local` input (local time, no zone) into an
 * ISO-8601 string in UTC, which the API expects.
 */
export function localInputToISO(value: string): string {
  return new Date(value).toISOString();
}

/**
 * Convert an ISO/UTC instant into the `YYYY-MM-DDTHH:mm` shape a
 * `datetime-local` input requires, expressed in the browser's local time.
 */
export function isoToLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}
