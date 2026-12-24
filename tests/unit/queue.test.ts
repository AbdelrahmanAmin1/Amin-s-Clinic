import { beforeEach, describe, expect, it } from 'vitest';
import { cairoInstant, type Day } from '../../src/lib/cairo';
import { checkPassword, endSession, hasPassword, startSession, validSession } from '../../src/server/auth';
import { clinicAction, clinicState } from '../../src/server/clinic';
import { openDb, saveSettings, type Db } from '../../src/server/db';
import {
  bookingsOn, callNext, cancelByPatient, describeEvening, eraseOldDetails, findByCode, listEvenings,
  setStatus, takeTurn, undo, viewTicket, type Booking, type TurnRequest,
} from '../../src/server/queue';
import { addSeason, planFor, resetEvening, saveEvening, saveWeekday } from '../../src/server/schedule';
import { hashPassword } from '../../scripts/password.mjs';

// Thursday 24 December 2026. The clinic next opens on Saturday the 26th.
const THURSDAY = cairoInstant('2026-12-24', '12:00');
const SAT: Day = '2026-12-26';
const satAt = (clock: string) => cairoInstant(SAT, clock);

let db: Db;
let phones = 0;

beforeEach(() => {
  db = openDb(':memory:');
  saveSettings(db, { online: true });
  phones = 0;
});

/** A booking request from someone new each time, unless told otherwise. */
const want = (more: Partial<TurnRequest> = {}): TurnRequest => ({
  day: SAT, name: 'منى أحمد', phone: `010${String(++phones).padStart(8, '0')}`, visit: 'new', lang: 'ar', source: 'web', ...more,
});
function book(more: Partial<TurnRequest> = {}, at = THURSDAY): Booking {
  const r = takeTurn(db, want(more), at);
  if (!r.ok) throw new Error(r.error);
  return r.booking;
}
const refusal = (more: Partial<TurnRequest> = {}, at = THURSDAY) => {
  const r = takeTurn(db, want(more), at);
  return r.ok ? null : r.error;
};
const inside = () => bookingsOn(db, SAT).find((b) => b.status === 'in')?.id ?? null;
const next = (clock = '18:00') => callNext(db, SAT, inside(), satAt(clock));

describe('the schedule', () => {
  it('starts with Saturday to Wednesday, 6 to 9 PM, twelve turns', () => {
    const open = ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'].map((d) => planFor(db, d).open);
    expect(open).toEqual([false, false, true, true, true, true, true]);
    expect(planFor(db, SAT)).toMatchObject({ opens: '18:00', closes: '21:00', capacity: 12, from: 'week' });
  });

  it('lets one evening beat a date range, and a date range beat the week', () => {
    addSeason(db, { name: 'رمضان', from_day: '2027-02-08', to_day: '2027-03-09', closed: false, opens: '20:00', closes: '23:00', capacity: 10 });
    expect(planFor(db, '2027-02-13')).toMatchObject({ open: true, opens: '20:00', capacity: 10, from: 'season' });
    expect(planFor(db, '2027-03-10')).toMatchObject({ opens: '18:00', from: 'week' });
    saveEvening(db, '2027-02-13', true, { opens: '21:00', closes: '00:30', capacity: 8 });
    expect(planFor(db, '2027-02-13')).toMatchObject({ opens: '21:00', closes: '00:30', capacity: 8, from: 'evening' });
    resetEvening(db, '2027-02-13');
    expect(planFor(db, '2027-02-13')).toMatchObject({ opens: '20:00', from: 'season' });
  });

  it('does not open days off because of a date range, but can open one by hand', () => {
    addSeason(db, { name: 'رمضان', from_day: '2027-02-08', to_day: '2027-03-09', closed: false, opens: '20:00', closes: '23:00', capacity: 10 });
    expect(planFor(db, '2027-02-11').open).toBe(false);
    saveEvening(db, '2027-02-11', true, { opens: '20:00', closes: '23:00', capacity: 10 });
    expect(planFor(db, '2027-02-11').open).toBe(true);
  });

  it('uses the range added last where two overlap', () => {
    const base = { from_day: SAT, to_day: SAT, opens: '18:00', closes: '21:00', capacity: 12 };
    addSeason(db, { ...base, name: 'a', closed: false, capacity: 6 });
    addSeason(db, { ...base, name: 'b', closed: true });
    expect(planFor(db, SAT).open).toBe(false);
  });
});

describe('taking a turn', () => {
  it('hands out turns in order and stops when the evening is full', () => {
    expect(Array.from({ length: 12 }, () => book().turn)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(refusal()).toBe('full');
    expect(describeEvening(db, SAT, THURSDAY)).toMatchObject({ state: 'full', free: 0, next: null, around: null });
  });

  it('offers a cancelled turn again, lowest first', () => {
    const all = Array.from({ length: 5 }, () => book());
    expect(cancelByPatient(db, all[1]!.code, THURSDAY)).toBe(true);
    expect(describeEvening(db, SAT, THURSDAY)).toMatchObject({ next: 2, free: 8, around: '18:15' });
    expect(book().turn).toBe(2);
    expect(book().turn).toBe(6);
  });

  it('refuses closed evenings, days beyond the window, the past, and a paused site', () => {
    expect(refusal({ day: '2026-12-25' })).toBe('closed');
    expect(refusal({ day: '2027-01-06' })).toBeNull();
    expect(refusal({ day: '2027-01-09' })).toBe('closed');
    expect(refusal({ day: '2026-12-23' })).toBe('closed');
    saveSettings(db, { online: false });
    expect(refusal()).toBe('off');
  });

  it('allows three upcoming turns per number, and counts again after one is cancelled', () => {
    const phone = '01099999999';
    const first = book({ phone });
    book({ phone, day: '2026-12-27' });
    book({ phone, day: '2026-12-28' });
    expect(refusal({ phone, day: '2026-12-29' })).toBe('limit');
    cancelByPatient(db, first.code, THURSDAY);
    expect(refusal({ phone, day: '2026-12-29' })).toBeNull();
  });

  it('books once however often the same form is sent', () => {
    const requestId = '11111111-1111-4111-8111-111111111111';
    const a = book({ requestId });
    const b = book({ requestId });
    expect(b.code).toBe(a.code);
    expect(bookingsOn(db, SAT)).toHaveLength(1);
    // After cancelling, going back to the form makes a new booking.
    cancelByPatient(db, a.code, THURSDAY);
    expect(book({ requestId }).code).not.toBe(a.code);
  });

  it('stops an hour before the evening ends', () => {
    expect(describeEvening(db, SAT, satAt('19:59')).state).toBe('free');
    expect(describeEvening(db, SAT, satAt('20:00')).state).toBe('over');
    expect(refusal({}, satAt('20:00'))).toBe('closed');
  });

  it('never offers a turn whose time has gone by', () => {
    expect(describeEvening(db, SAT, satAt('18:00'))).toMatchObject({ next: 1, around: '18:00' });
    expect(describeEvening(db, SAT, satAt('19:40'))).toMatchObject({ next: 8, around: '19:45', free: 5 });
    expect(book({}, satAt('19:40')).turn).toBe(8);
    saveSettings(db, { lastCall: 0 });
    expect(describeEvening(db, SAT, satAt('20:50')).state).toBe('over');
  });

  it('keeps an evening that closes after midnight open for booking', () => {
    saveEvening(db, SAT, true, { opens: '21:00', closes: '01:00', capacity: 16 });
    const late = cairoInstant('2026-12-26', '23:50');
    expect(describeEvening(db, SAT, late)).toMatchObject({ state: 'free', next: 13, around: '00:00' });
    const later = cairoInstant('2026-12-27', '00:10');
    expect(listEvenings(db, later)[0]).toMatchObject({ day: SAT, state: 'over' });
  });
});

describe('the database itself', () => {
  it('refuses one turn for two people even if the code were wrong', () => {
    book();
    const copy = () => db.prepare(`INSERT INTO booking (code, day, turn, visit, source, status, lang, created_at, changed_at)
      VALUES ('zzz', ?, 1, 'new', 'web', 'waiting', 'ar', '', '')`).run(SAT);
    expect(copy).toThrow(/UNIQUE/);
  });
  it('refuses two people with the doctor at once', () => {
    book(); book();
    expect(() => db.prepare("UPDATE booking SET status = 'in'").run()).toThrow(/UNIQUE/);
  });
});

describe('running the evening', () => {
  it('calls people in order and finishes the one before', () => {
    book(); book(); book();
    next();
    next();
    expect(bookingsOn(db, SAT).map((b) => b.status)).toEqual(['done', 'in', 'waiting']);
    next();
    next();
    expect(bookingsOn(db, SAT).map((b) => b.status)).toEqual(['done', 'done', 'done']);
  });

  it('skips nobody when two devices press Next together', () => {
    book(); book(); book();
    next();
    const seen = inside();
    callNext(db, SAT, seen, satAt('18:15'));
    expect(() => callNext(db, SAT, seen, satAt('18:15'))).toThrow('changed');
    expect(bookingsOn(db, SAT).map((b) => b.status)).toEqual(['done', 'in', 'waiting']);
  });

  it('does not offer a turn the doctor has passed', () => {
    const all = Array.from({ length: 4 }, () => book());
    next();
    setStatus(db, all[1]!.id, 'cancelled', satAt('18:05'));
    next('18:10');
    // Turn 2 was given up, but the doctor is already seeing turn 3.
    expect(bookingsOn(db, SAT).find((b) => b.status === 'in')?.turn).toBe(3);
    expect(book({ source: 'clinic', phone: null }, satAt('18:12')).turn).toBe(5);
  });

  it('keeps earlier turns open when someone urgent goes in first', () => {
    const all = Array.from({ length: 4 }, () => book());
    setStatus(db, all[3]!.id, 'in', satAt('18:00'));
    cancelByPatient(db, all[1]!.code, satAt('18:00'));
    expect(describeEvening(db, SAT, satAt('18:01')).next).toBe(2);
  });

  it('adds someone past the last turn only when the clinic insists', () => {
    for (let i = 0; i < 12; i++) book();
    expect(refusal({ source: 'clinic' })).toBe('full');
    expect(refusal({ beyond: true })).toBe('full');
    expect(book({ source: 'clinic', beyond: true }).turn).toBe(13);
    expect(book({ source: 'clinic', beyond: true }).turn).toBe(14);
  });

  it('keeps everyone when the number of turns is lowered', () => {
    for (let i = 0; i < 10; i++) book();
    saveEvening(db, SAT, true, { opens: '18:00', closes: '20:00', capacity: 8 });
    expect(bookingsOn(db, SAT)).toHaveLength(10);
    expect(describeEvening(db, SAT, THURSDAY)).toMatchObject({ state: 'full', capacity: 8 });
  });

  it('undoes the last step, but never on top of a later change', () => {
    const [a, b] = [book(), book()];
    next();
    const step = next();
    undo(db, step, satAt('18:20'));
    expect(bookingsOn(db, SAT).map((x) => x.status)).toEqual(['in', 'waiting']);
    expect(() => undo(db, step, satAt('18:21'))).toThrow('changed');

    const gone = setStatus(db, b!.id, 'cancelled', satAt('18:22'));
    expect(book({ source: 'clinic' }, satAt('18:22')).turn).toBe(2);
    expect(() => undo(db, gone, satAt('18:23'))).toThrow('taken');
    expect(findByCode(db, a!.code)?.status).toBe('in');
  });
});

describe('the ticket', () => {
  it('follows the queue', () => {
    const all = Array.from({ length: 5 }, () => book());
    const mine = all[4]!;
    expect(viewTicket(db, mine, THURSDAY)).toMatchObject({ turn: 5, around: '19:00', now: null, ahead: null, today: false });
    expect(viewTicket(db, mine, satAt('17:30'))).toMatchObject({ today: true, now: null, ahead: null });
    next(); next();
    expect(viewTicket(db, mine, satAt('18:20'))).toMatchObject({ now: 2, ahead: 2, around: '19:00' });
    // Once 7 o'clock has gone by, "around 7" would be wrong.
    expect(viewTicket(db, mine, satAt('19:05')).around).toBeNull();
  });

  it('says when the evening was closed afterwards', () => {
    const mine = book();
    saveEvening(db, SAT, false, { opens: '18:00', closes: '21:00', capacity: 12 });
    expect(viewTicket(db, mine, THURSDAY).closed).toBe(true);
  });

  it('can be cancelled only while waiting', () => {
    const mine = book();
    next();
    expect(cancelByPatient(db, mine.code, satAt('18:05'))).toBe(false);
    expect(cancelByPatient(db, 'nothing', THURSDAY)).toBe(false);
    const other = book({ day: '2026-12-27' });
    expect(cancelByPatient(db, other.code, cairoInstant('2026-12-28', '10:00'))).toBe(false);
  });

  it('hides the live queue when the clinic turns it off', () => {
    book(); const mine = book();
    next();
    saveSettings(db, { showNow: false, showAround: false });
    expect(viewTicket(db, mine, satAt('18:05'))).toMatchObject({ now: null, ahead: null, around: null });
  });
});

describe('privacy', () => {
  it('never puts a name or number in what the public can read', () => {
    const mine = book({ name: 'SECRET NAME', phone: '01055555555' });
    next();
    const seen = JSON.stringify([listEvenings(db, THURSDAY), viewTicket(db, mine, satAt('18:05'))]);
    expect(seen).not.toMatch(/SECRET|0105555/);
    expect(seen).not.toContain(mine.code);
  });

  it('erases names and numbers 90 days after the visit, and nothing sooner', () => {
    book({ requestId: '22222222-2222-4222-8222-222222222222' });
    expect(eraseOldDetails(db, cairoInstant('2027-03-26', '12:00'))).toBe(0);
    expect(eraseOldDetails(db, cairoInstant('2027-03-27', '12:00'))).toBe(1);
    expect(bookingsOn(db, SAT)[0]).toMatchObject({ name: null, phone: null, turn: 1 });
  });
});

describe('the clinic screen', () => {
  const act = (f: Record<string, unknown>, at = THURSDAY) => clinicAction(db, f, at);

  it('adds a patient by phone into the same queue', () => {
    book();
    expect(act({ do: 'add', day: SAT, name: 'أحمد علي', phone: '02 2778 8541' })).toEqual({ ok: true, turn: 2 });
    expect(act({ do: 'add', day: SAT, name: 'بلا رقم', phone: '' })).toEqual({ ok: true, turn: 3 });
    expect(act({ do: 'add', day: SAT, name: 'x', phone: '' })).toEqual({ ok: false, error: 'name' });
    expect(act({ do: 'add', day: SAT, name: 'أحمد', phone: '12' })).toEqual({ ok: false, error: 'phone' });
    expect(act({ do: 'add', day: '2026-12-25', name: 'أحمد', phone: '' })).toEqual({ ok: false, error: 'closed' });
  });

  it('refuses hours that make no sense', () => {
    const base = { do: 'evening', day: SAT, open: true, opens: '18:00', closes: '21:00', capacity: 12 };
    expect(act(base).ok).toBe(true);
    for (const bad of [{ closes: '18:10' }, { closes: '05:00' }, { capacity: 0 }, { capacity: 31 }, { capacity: 2.5 }, { opens: '6pm' }]) {
      expect(act({ ...base, ...bad })).toEqual({ ok: false, error: 'hours' });
    }
    expect(act({ ...base, day: '2026-12-20' }).ok).toBe(false);
  });

  it('checks date ranges, settings and unknown requests', () => {
    const range = { do: 'season', name: 'رمضان', from: '2027-02-08', to: '2027-03-09', opens: '20:00', closes: '23:00', capacity: 10 };
    expect(act(range).ok).toBe(true);
    expect(act({ ...range, to: '2027-02-01' })).toEqual({ ok: false, error: 'dates' });
    expect(act({ do: 'settings', online: false, horizon: 900, password: 'x', lastCall: 30 }).ok).toBe(true);
    expect(clinicState(db, null, THURSDAY).settings).toEqual({ online: false, horizon: 14, lastCall: 30, showAround: true, showNow: true });
    expect(hasPassword(db)).toBe(false);
    expect(act({ do: 'drop tables' })).toEqual({ ok: false, error: 'request' });
    expect(act({ do: 'status', id: 1, to: 'nonsense' })).toEqual({ ok: false, error: 'request' });
    expect(act({ do: 'undo', changes: [{ id: 'x' }] })).toEqual({ ok: false, error: 'request' });
  });

  it('shows how many people are expected each evening', () => {
    book(); book(); book({ day: '2026-12-27' });
    const { days, today } = clinicState(db, SAT, THURSDAY);
    expect(today).toBe('2026-12-24');
    expect(days.find((d) => d.day === SAT)).toMatchObject({ open: true, waiting: 2 });
    expect(days.find((d) => d.day === '2026-12-27')).toMatchObject({ waiting: 1 });
  });

  it('changes one weekday without touching the others', () => {
    saveWeekday(db, { weekday: 4, open: true, opens: '17:00', closes: '20:00', capacity: 9 });
    expect(planFor(db, '2026-12-31')).toMatchObject({ open: true, opens: '17:00', capacity: 9 });
    expect(planFor(db, '2027-01-01').open).toBe(false);
  });
});

describe('signing in', () => {
  it('knows the right password and signs devices out', async () => {
    expect(await checkPassword(db, 'anything')).toBe(false);
    db.prepare("INSERT INTO setting (key, value) VALUES ('password', ?)").run(await hashPassword('كلمة سر طويلة'));
    expect(await checkPassword(db, 'كلمة سر طويلة')).toBe(true);
    expect(await checkPassword(db, 'كلمة سر طويله')).toBe(false);

    const token = startSession(db, THURSDAY);
    expect(validSession(db, token, THURSDAY)).toBe(true);
    expect(validSession(db, 'guess', THURSDAY)).toBe(false);
    expect(validSession(db, undefined, THURSDAY)).toBe(false);
    expect(validSession(db, token, new Date(THURSDAY.getTime() + 31 * 86_400_000))).toBe(false);
    endSession(db, token);
    expect(validSession(db, token, THURSDAY)).toBe(false);
  });
});
