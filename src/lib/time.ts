export const TZ = 'Asia/Ulaanbaatar';

export interface LocalParts {
  date: string; // YYYY-MM-DD
  weekday: number; // ISO 1..7
  minutes: number; // minutes since local midnight
  year: number;
}

const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** Wall-clock parts of `now` in Asia/Ulaanbaatar, independent of the device timezone. */
export function localParts(now: Date, timeZone = TZ): LocalParts {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const p: Record<string, string> = {};
  for (const part of fmt.formatToParts(now)) p[part.type] = part.value;
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    weekday: WEEKDAYS[p.weekday] ?? 1,
    minutes: Number(p.hour) * 60 + Number(p.minute),
    year: Number(p.year),
  };
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

const MN_WEEKDAYS = ['', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба', 'Ням'];

/** Mongolian dates are built by hand: some kiosk browsers ship without Mongolian locale data. */
function mnDate(d: Date, withTime: boolean, withWeekday = false): string {
  const p = localParts(d);
  const [y, m, day] = p.date.split('-');
  const hm = `${String(Math.floor(p.minutes / 60)).padStart(2, '0')}:${String(p.minutes % 60).padStart(2, '0')}`;
  return `${y}.${m}.${day}${withWeekday ? `, ${MN_WEEKDAYS[p.weekday]}` : ''}${withTime ? ` ${hm}` : ''}`;
}

export function formatClock(now: Date, lang: 'mn' | 'en') {
  return {
    time: new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now),
    date: lang === 'mn'
      ? mnDate(now, false, true)
      : new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(now),
  };
}

export function formatDateTime(iso: string | null | undefined, lang: 'mn' | 'en', withTime = true): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  if (lang === 'mn') return mnDate(d, withTime);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {}),
  }).format(d);
}

/** Whole days left until `iso` (negative when past). */
export function daysUntil(iso: string, now: Date): number {
  return Math.ceil((new Date(iso).getTime() - now.getTime()) / 86_400_000);
}
