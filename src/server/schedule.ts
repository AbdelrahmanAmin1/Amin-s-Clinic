/** Which evenings the clinic runs, and when. */
import { span, toClock, weekday, type Clock, type Day } from '../lib/cairo';
import type { Db } from './db';

export interface Hours {
  opens: Clock;
  closes: Clock;
  capacity: number;
}

export interface Plan extends Hours {
  day: Day;
  open: boolean;
  /** Where these hours come from. */
  from: 'week' | 'season' | 'evening';
}

export interface WeekRow extends Hours {
  weekday: number;
  open: boolean;
}

export interface Season extends Hours {
  id: number;
  name: string;
  from_day: Day;
  to_day: Day;
  closed: boolean;
}

type Row<T> = { [K in keyof T]: T[K] extends boolean ? number : T[K] };

/* ---- Reading ---- */

export function getWeek(db: Db): WeekRow[] {
  const rows = db.prepare('SELECT * FROM weekly_hours ORDER BY weekday').all() as Row<WeekRow>[];
  return rows.map((r) => ({ ...r, open: !!r.open }));
}

export function getSeasons(db: Db): Season[] {
  const rows = db.prepare('SELECT * FROM season ORDER BY from_day, id').all() as Row<Season>[];
  return rows.map((r) => ({ ...r, closed: !!r.closed }));
}

/** One evening changed by hand beats a date range, which beats the normal week. */
export function planFor(db: Db, day: Day): Plan {
  const hours = ({ opens, closes, capacity }: Hours) => ({ opens, closes, capacity });

  const own = db.prepare('SELECT * FROM evening WHERE day = ?').get(day) as (Hours & { closed: number }) | undefined;
  if (own) return { day, open: !own.closed, ...hours(own), from: 'evening' };

  const week = db.prepare('SELECT * FROM weekly_hours WHERE weekday = ?').get(weekday(day)) as Row<WeekRow>;

  // The range added last wins where two overlap.
  const season = db
    .prepare('SELECT * FROM season WHERE from_day <= ? AND to_day >= ? ORDER BY id DESC LIMIT 1')
    .get(day, day) as Row<Season> | undefined;
  // A range changes the hours of the clinic's usual days. It doesn't open its days off.
  if (season) return { day, open: !!week.open && !season.closed, ...hours(season), from: 'season' };

  return { day, open: !!week.open, ...hours(week), from: 'week' };
}

/** When a turn is planned, in minutes. */
export function turnStarts(plan: Hours, turn: number): number {
  const { start, end } = span(plan);
  return start + ((turn - 1) * (end - start)) / plan.capacity;
}

/** Roughly when a turn is seen, to the nearest five minutes. */
export function aroundTime(plan: Hours, turn: number): Clock {
  return toClock(Math.round(turnStarts(plan, turn) / 5) * 5);
}

/* ---- Writing ---- */

export function saveWeekday(db: Db, row: WeekRow): void {
  db.prepare('UPDATE weekly_hours SET open = ?, opens = ?, closes = ?, capacity = ? WHERE weekday = ?')
    .run(Number(row.open), row.opens, row.closes, row.capacity, row.weekday);
}

export function addSeason(db: Db, s: Omit<Season, 'id'>): void {
  db.prepare('INSERT INTO season (name, from_day, to_day, closed, opens, closes, capacity) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(s.name, s.from_day, s.to_day, Number(s.closed), s.opens, s.closes, s.capacity);
}

export function removeSeason(db: Db, id: number): void {
  db.prepare('DELETE FROM season WHERE id = ?').run(id);
}

export function saveEvening(db: Db, day: Day, open: boolean, h: Hours): void {
  db.prepare(
    `INSERT INTO evening (day, closed, opens, closes, capacity) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (day) DO UPDATE SET closed = excluded.closed, opens = excluded.opens, closes = excluded.closes, capacity = excluded.capacity`,
  ).run(day, Number(!open), h.opens, h.closes, h.capacity);
}

/** Forget the change to one evening, so it follows the normal hours again. */
export function resetEvening(db: Db, day: Day): void {
  db.prepare('DELETE FROM evening WHERE day = ?').run(day);
}
