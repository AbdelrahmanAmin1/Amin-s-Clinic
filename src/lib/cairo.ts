/**
 * Days and times as the clinic lives them: Cairo wall clock, whatever the
 * server's own clock or time zone says. Days are 'YYYY-MM-DD' and times
 * 'HH:MM', so nothing shifts when Egypt changes its clocks.
 */

export type Lang = 'ar' | 'en';
/** A calendar day in Cairo, 'YYYY-MM-DD'. */
export type Day = string;
/** A 24-hour Cairo time, 'HH:MM'. */
export type Clock = string;

const TZ = 'Africa/Cairo';

const stamp = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function cairoNow(now: Date = new Date()): { day: Day; clock: Clock } {
  const p = Object.fromEntries(stamp.formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, clock: `${p.hour}:${p.minute}` };
}

/** Minutes in a day. */
const DAY = 24 * 60;

/**
 * The evening the clinic is in. A late evening runs past midnight, so until
 * 4 AM it is still the day before, with minutes counting on past 24:00.
 */
export interface ClinicNow {
  day: Day;
  minutes: number;
}

export function clinicNow(now: Date = new Date()): ClinicNow {
  const { day, clock } = cairoNow(now);
  const minutes = toMinutes(clock);
  return minutes < 4 * 60 ? { day: addDays(day, -1), minutes: minutes + DAY } : { day, minutes };
}

/** Opening and closing in minutes. Closing after midnight counts on past 24:00. */
export function span(hours: { opens: Clock; closes: Clock }): { start: number; end: number } {
  const start = toMinutes(hours.opens);
  const end = toMinutes(hours.closes);
  return { start, end: end > start ? end : end + DAY };
}

/** Noon UTC of a day: safe to format or shift without crossing midnight. */
const noon = (day: Day) => new Date(`${day}T12:00:00Z`);

export function isDay(value: unknown): value is Day {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(noon(value).getTime()) &&
    noon(value).toISOString().slice(0, 10) === value
  );
}

export function isClock(value: unknown): value is Clock {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function addDays(day: Day, n: number): Day {
  const d = noon(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 is Sunday, 6 is Saturday. */
export function weekday(day: Day): number {
  return noon(day).getUTCDay();
}

export function toMinutes(clock: Clock): number {
  const [h, m] = clock.split(':');
  return Number(h) * 60 + Number(m);
}

export function toClock(minutes: number): Clock {
  const m = ((Math.round(minutes) % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** The exact moment a Cairo wall-clock time happens. */
export function cairoInstant(day: Day, clock: Clock): Date {
  const want = Date.parse(`${day}T${clock}:00Z`);
  // Egypt is two or three hours ahead. Try both and keep the one that reads back right.
  for (const hours of [2, 3]) {
    const guess = new Date(want - hours * 3600_000);
    const seen = cairoNow(guess);
    if (seen.day === day && seen.clock === clock) return guess;
  }
  return new Date(want - 2 * 3600_000);
}

/* ---- Writing them out ---- */

const locale = { ar: 'ar-EG-u-nu-arab-ca-gregory', en: 'en-GB' } as const;

const formats = {
  long: { weekday: 'long', day: 'numeric', month: 'long' },
  weekday: { weekday: 'long' },
  date: { day: 'numeric', month: 'long' },
  /** 'Dec' in English. Arabic months have no short form. */
  month: { month: 'short' },
  full: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
} as const;

export function sayDay(day: Day, lang: Lang, style: keyof typeof formats = 'long'): string {
  return new Intl.DateTimeFormat(locale[lang], { ...formats[style], timeZone: 'UTC' })
    .format(noon(day))
    .replace(/[،,]/g, '');
}

/** Weekday name from its number, 0 for Sunday. */
export function sayWeekday(n: number, lang: Lang): string {
  return sayDay(addDays('2026-12-20', n), lang, 'weekday');
}

export function digits(value: number | string, lang: Lang): string {
  const s = String(value);
  return lang === 'ar' ? s.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!) : s;
}

/** '18:30' becomes '6:30 PM' or '٦:٣٠ مساءً'. */
export function sayTime(clock: Clock, lang: Lang, withHalf = true): string {
  const total = toMinutes(clock);
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const h = h24 % 12 || 12;
  const time = digits(m ? `${h}:${String(m).padStart(2, '0')}` : `${h}`, lang);
  if (!withHalf) return time;
  if (lang === 'en') return `${time} ${h24 < 12 ? 'AM' : 'PM'}`;
  const half = total === 0 ? 'منتصف الليل' : h24 < 4 ? 'بعد منتصف الليل' : h24 < 12 ? 'صباحًا' : 'مساءً';
  return `${time} ${half}`;
}

/** 'from 6 to 9 PM', saying the half of the day once when it is the same. */
export function sayHours(opens: Clock, closes: Clock, lang: Lang): string {
  const same = toMinutes(opens) < 720 === toMinutes(closes) < 720;
  const a = sayTime(opens, lang, !same);
  const b = sayTime(closes, lang);
  return lang === 'ar' ? `من ${a} إلى ${b}` : `${a} to ${b}`;
}
