/** Turns the seven rows of the clinic's week into the few lines a patient reads. */
import { sayHours, sayWeekday, type Clock, type Lang } from './cairo';

interface DayRow { weekday: number; open: boolean; opens: Clock; closes: Clock }

export interface DayGroup { days: number[]; open: boolean; opens: Clock; closes: Clock }

/** Neighbouring days with the same hours, from Saturday, the start of Egypt's week. */
export function groupWeek(week: DayRow[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (let i = 0; i < 7; i++) {
    const row = week.find((r) => r.weekday === (i + 6) % 7);
    if (!row) continue;
    const last = groups.at(-1);
    const same = last && last.open === row.open && (!row.open || (last.opens === row.opens && last.closes === row.closes));
    if (same) last.days.push(row.weekday);
    else groups.push({ days: [row.weekday], open: row.open, opens: row.opens, closes: row.closes });
  }
  return groups;
}

export function sayDays(days: number[], lang: Lang): string {
  const first = sayWeekday(days[0]!, lang);
  if (days.length === 1) return first;
  const last = sayWeekday(days.at(-1)!, lang);
  if (lang === 'en') return `${first} ${days.length === 2 ? 'and' : 'to'} ${last}`;
  return days.length === 2 ? `${first} و${last}` : `من ${first} إلى ${last}`;
}

export function sayGroup(g: DayGroup, lang: Lang): string {
  if (!g.open) return lang === 'ar' ? 'مغلق' : 'Closed';
  return sayHours(g.opens, g.closes, lang);
}
