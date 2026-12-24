/** Everything the clinic screen shows, and everything it can ask for. */
import { addDays, clinicNow, isClock, isDay, span, type Day } from '../lib/cairo';
import { anyPhone, personName } from '../lib/phone';
import { getSettings, saveSettings, type Db, type Settings } from './db';
import {
  QueueError, STATUSES, bookingsOn, callNext, clinicTurn, setStatus, takeTurn, undo, type Booking, type Change, type Status,
} from './queue';
import {
  addSeason, getSeasons, getWeek, planFor, removeSeason, resetEvening, saveEvening, saveWeekday,
  type Hours, type Plan, type Season, type WeekRow,
} from './schedule';

export interface ClinicDay {
  day: Day;
  open: boolean;
  capacity: number;
  /** People still expected. */
  waiting: number;
}

export interface ClinicState {
  today: Day;
  plan: Plan;
  bookings: Booking[];
  /** The turn the next patient added here would get. */
  next: { turn: number; beyond: boolean };
  /** The coming evenings, for moving between them. */
  days: ClinicDay[];
  week: WeekRow[];
  seasons: Season[];
  settings: Settings;
}

/** How far ahead the clinic can look. */
const AHEAD = 28;

export function clinicState(db: Db, day: Day | null, at = new Date()): ClinicState {
  const { day: today } = clinicNow(at);
  const expected = db
    .prepare("SELECT day, count(*) AS n FROM booking WHERE day >= ? AND status IN ('waiting', 'in') GROUP BY day")
    .all(today) as { day: Day; n: number }[];
  const waiting = new Map(expected.map((r) => [r.day, r.n]));
  const plan = planFor(db, day ?? today);
  return {
    today,
    plan,
    bookings: bookingsOn(db, plan.day),
    next: clinicTurn(db, plan),
    days: Array.from({ length: AHEAD }, (_, i) => {
      const plan = planFor(db, addDays(today, i));
      return { day: plan.day, open: plan.open, capacity: plan.capacity, waiting: waiting.get(plan.day) ?? 0 };
    }),
    week: getWeek(db),
    seasons: getSeasons(db).filter((s) => s.to_day >= today),
    settings: getSettings(db),
  };
}

/** What went wrong, for the screen to put into words. */
export type ClinicError = 'name' | 'phone' | 'hours' | 'dates' | 'full' | 'closed' | 'taken' | 'changed' | 'request';

export type ClinicResult = { ok: true; changes?: Change[]; turn?: number } | { ok: false; error: ClinicError };

type Fields = Record<string, unknown>;

function readHours(f: Fields): Hours | null {
  const { opens, closes, capacity } = f;
  if (!isClock(opens) || !isClock(closes)) return null;
  if (typeof capacity !== 'number' || !Number.isInteger(capacity) || capacity < 1 || capacity > 30) return null;
  const { start, end } = span({ opens, closes });
  // The clinic's day rolls over at 4 AM, so no evening can run past it.
  return end - start >= 30 && end <= 28 * 60 ? { opens, closes, capacity } : null;
}

const isStatus = (v: unknown): v is Status => STATUSES.includes(v as Status);
const isId = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

function readChanges(v: unknown): Change[] | null {
  if (!Array.isArray(v) || v.length < 1 || v.length > 2) return null;
  const good = v.every((c: Fields | null) => c && isId(c.id) && isStatus(c.from) && isStatus(c.to));
  return good ? (v as Change[]) : null;
}

/** Carry out one request from the clinic screen. */
export function clinicAction(db: Db, f: Fields, at = new Date()): ClinicResult {
  const no = (error: ClinicError): ClinicResult => ({ ok: false, error });
  const { day: today } = clinicNow(at);
  try {
    switch (f.do) {
      case 'next':
        // Only tonight's queue can move.
        return { ok: true, changes: callNext(db, today, isId(f.inside) ? f.inside : null, at) };

      case 'status':
        if (!isId(f.id) || !isStatus(f.to)) return no('request');
        return { ok: true, changes: setStatus(db, f.id, f.to, at) };

      case 'undo': {
        const changes = readChanges(f.changes);
        if (!changes) return no('request');
        undo(db, changes, at);
        return { ok: true };
      }

      case 'add': {
        if (!isDay(f.day)) return no('request');
        const name = personName(String(f.name ?? ''));
        if (!name) return no('name');
        const typed = String(f.phone ?? '').trim();
        const phone = typed ? anyPhone(typed) : null;
        if (typed && !phone) return no('phone');
        const got = takeTurn(db, {
          day: f.day, name, phone, visit: f.visit === 'follow' ? 'follow' : 'new',
          lang: 'ar', source: 'clinic', beyond: f.beyond === true,
        }, at);
        if (got.ok) return { ok: true, turn: got.booking.turn };
        return no(got.error === 'full' ? 'full' : 'closed');
      }

      case 'evening': {
        const hours = readHours(f);
        if (!isDay(f.day) || f.day < today) return no('request');
        if (!hours) return no('hours');
        saveEvening(db, f.day, f.open === true, hours);
        return { ok: true };
      }

      case 'reset':
        if (!isDay(f.day)) return no('request');
        resetEvening(db, f.day);
        return { ok: true };

      case 'week': {
        const hours = readHours(f);
        if (!isId(f.weekday) || f.weekday < 0 || f.weekday > 6) return no('request');
        if (!hours) return no('hours');
        saveWeekday(db, { weekday: f.weekday, open: f.open === true, ...hours });
        return { ok: true };
      }

      case 'season': {
        const name = String(f.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
        if (!name) return no('name');
        if (!isDay(f.from) || !isDay(f.to) || f.from > f.to || f.to < today) return no('dates');
        const hours = readHours(f);
        if (!hours) return no('hours');
        addSeason(db, { name, from_day: f.from, to_day: f.to, closed: f.closed === true, ...hours });
        return { ok: true };
      }

      case 'unseason':
        if (!isId(f.id)) return no('request');
        removeSeason(db, f.id);
        return { ok: true };

      case 'settings': {
        const s: Partial<Settings> = {};
        for (const key of ['online', 'showAround', 'showNow'] as const) {
          if (typeof f[key] === 'boolean') s[key] = f[key];
        }
        for (const [key, low, high] of [['horizon', 1, 28], ['lastCall', 0, 240]] as const) {
          const v = f[key];
          if (typeof v === 'number' && Number.isInteger(v) && v >= low && v <= high) s[key] = v;
        }
        saveSettings(db, s);
        return { ok: true };
      }

      default:
        return no('request');
    }
  } catch (error) {
    if (error instanceof QueueError) return no(error.message === 'taken' ? 'taken' : 'changed');
    throw error;
  }
}
