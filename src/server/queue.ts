/**
 * The clinic's queue. Every booking is written here and nowhere else, so the
 * rules about who holds which turn live in one place.
 */
import { randomInt } from 'node:crypto';
import type { BookingError } from '../content/ui';
import { addDays, clinicNow, span, type ClinicNow, type Clock, type Day, type Lang } from '../lib/cairo';
import type { Evening, WindowState } from '../lib/evening';
import { KEEP_DAYS, getSettings, type Db } from './db';
import { aroundTime, planFor, turnStarts, type Plan } from './schedule';

export const STATUSES = ['waiting', 'in', 'done', 'absent', 'cancelled'] as const;
export type Status = (typeof STATUSES)[number];
export type Visit = 'new' | 'follow';

export interface Booking {
  id: number;
  code: string;
  day: Day;
  turn: number;
  name: string | null;
  phone: string | null;
  visit: Visit;
  source: 'web' | 'clinic';
  status: Status;
  lang: Lang;
}

const FIELDS = 'id, code, day, turn, name, phone, visit, source, status, lang';

/** Most upcoming turns one mobile number can hold from the website. */
export const PER_PHONE = 3;

/** Something the clinic asked for that can't be done, in words for the screen. */
export class QueueError extends Error {}

/* ---- Reading ---- */

type Held = Pick<Booking, 'turn' | 'status'>;

function heldOn(db: Db, day: Day): Held[] {
  return db.prepare("SELECT turn, status FROM booking WHERE day = ? AND status <> 'cancelled' ORDER BY turn").all(day) as Held[];
}

/**
 * The last turn the doctor is past. Someone urgent may be called early, so a
 * high number inside doesn't close the turns of people still waiting before it.
 */
function passed(held: Held[]): number {
  let called = 0;
  let waiting = Infinity;
  for (const h of held) {
    if (h.status === 'waiting') waiting = Math.min(waiting, h.turn);
    else called = Math.max(called, h.turn);
  }
  return waiting < called ? waiting - 1 : called;
}

/** Turns nobody holds and the doctor hasn't passed, lowest first. */
function freeTurns(held: Held[], capacity: number): number[] {
  const taken = new Set(held.map((h) => h.turn));
  const free: number[] = [];
  for (let t = passed(held) + 1; t <= capacity; t++) if (!taken.has(t)) free.push(t);
  return free;
}

interface Offer {
  state: Evening['state'];
  /** Turns a patient can take from the website now, lowest first. */
  turns: number[];
}

function offerFor(plan: Plan, held: Held[], now: ClinicNow, lastCall: number): Offer {
  if (!plan.open) return { state: 'closed', turns: [] };
  if (plan.day < now.day || (plan.day === now.day && now.minutes >= span(plan).end - lastCall)) {
    return { state: 'over', turns: [] };
  }
  const free = freeTurns(held, plan.capacity);
  if (!free.length) return { state: 'full', turns: [] };
  // A turn planned for 7 o'clock is no use to someone booking at 8.
  const turns = plan.day === now.day ? free.filter((t) => turnStarts(plan, t) >= now.minutes) : free;
  return { state: turns.length ? 'free' : 'over', turns };
}

export function describeEvening(db: Db, day: Day, at = new Date()): Evening {
  const settings = getSettings(db);
  const plan = planFor(db, day);
  const { state, turns } = offerFor(plan, heldOn(db, day), clinicNow(at), settings.lastCall);
  const next = turns[0] ?? null;
  const free = new Set(turns);
  return {
    day,
    state,
    opens: plan.opens,
    closes: plan.closes,
    capacity: plan.capacity,
    turns: Array.from({ length: plan.capacity }, (_, i): WindowState =>
      i + 1 === next ? 'next' : free.has(i + 1) ? 'free' : 'taken'),
    free: free.size,
    next,
    around: next && settings.showAround ? aroundTime(plan, next) : null,
  };
}

/** Every evening patients may look at, closed days included. */
export function listEvenings(db: Db, at = new Date()): Evening[] {
  const { day: today } = clinicNow(at);
  const { horizon } = getSettings(db);
  return Array.from({ length: horizon }, (_, i) => describeEvening(db, addDays(today, i), at));
}

export function bookingsOn(db: Db, day: Day): Booking[] {
  return db.prepare(`SELECT ${FIELDS} FROM booking WHERE day = ? ORDER BY turn, id`).all(day) as Booking[];
}

export function findByCode(db: Db, code: string): Booking | undefined {
  return db.prepare(`SELECT ${FIELDS} FROM booking WHERE code = ?`).get(code) as Booking | undefined;
}

/** The turn reception gives next: the lowest free one, or one past the end when the evening is full. */
export function clinicTurn(db: Db, plan: Plan): { turn: number; beyond: boolean } {
  const held = heldOn(db, plan.day);
  const free = freeTurns(held, plan.capacity)[0];
  if (free !== undefined) return { turn: free, beyond: false };
  return { turn: Math.max(plan.capacity, ...held.map((h) => h.turn)) + 1, beyond: true };
}

/** What the holder of a ticket may see. No names or numbers, not even their own. */
export interface TicketView {
  day: Day;
  turn: number;
  status: Status;
  opens: Clock;
  closes: Clock;
  /** Windows to draw: the evening's turns, or more if this one was added at the end. */
  windows: number;
  /** The clinic closed the evening after this turn was given. */
  closed: boolean;
  /** The evening is over. */
  past: boolean;
  today: boolean;
  /** Roughly when this turn comes. Dropped once that time has gone by. */
  around: Clock | null;
  /** The turn with the doctor now. */
  now: number | null;
  /** People waiting before this turn. Null until the first patient is called. */
  ahead: number | null;
}

export function viewTicket(db: Db, b: Booking, at = new Date()): TicketView {
  const settings = getSettings(db);
  const plan = planFor(db, b.day);
  const now = clinicNow(at);
  const today = b.day === now.day;
  const held = today && settings.showNow ? heldOn(db, b.day) : [];
  const started = held.some((h) => h.status !== 'waiting');
  const gone = today && turnStarts(plan, b.turn) < now.minutes;
  return {
    day: b.day,
    turn: b.turn,
    status: b.status,
    opens: plan.opens,
    closes: plan.closes,
    windows: Math.max(plan.capacity, b.turn),
    closed: !plan.open,
    past: b.day < now.day,
    today,
    around: settings.showAround && !gone ? aroundTime(plan, b.turn) : null,
    now: held.find((h) => h.status === 'in')?.turn ?? null,
    ahead: started ? held.filter((h) => h.status === 'waiting' && h.turn < b.turn).length : null,
  };
}

/* ---- Writing ---- */

// No letters or digits that are easily mistaken for each other.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const newCode = () => Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

export interface TurnRequest {
  day: Day;
  name: string;
  phone: string | null;
  visit: Visit;
  lang: Lang;
  source: 'web' | 'clinic';
  /** Sent once per form, so pressing twice can't book twice. */
  requestId?: string;
  /** The clinic may add someone after the last turn. */
  beyond?: boolean;
}

export type TurnResult = { ok: true; booking: Booking } | { ok: false; error: BookingError };

export function takeTurn(db: Db, want: TurnRequest, at = new Date()): TurnResult {
  const no = (error: BookingError): TurnResult => ({ ok: false, error });

  // "Immediate" makes a second booking wait until this one is finished.
  return db.transaction((): TurnResult => {
    if (want.requestId) {
      const same = db.prepare(`SELECT ${FIELDS} FROM booking WHERE request_id = ?`).get(want.requestId) as Booking | undefined;
      if (same) return { ok: true, booking: same };
    }

    const now = clinicNow(at);
    const plan = planFor(db, want.day);
    let turn: number | undefined;

    if (want.source === 'web') {
      const settings = getSettings(db);
      if (!settings.online) return no('off');
      if (want.day > addDays(now.day, settings.horizon - 1)) return no('closed');
      const { n } = db
        .prepare("SELECT count(*) AS n FROM booking WHERE phone = ? AND day >= ? AND status = 'waiting'")
        .get(want.phone, now.day) as { n: number };
      if (n >= PER_PHONE) return no('limit');
      const offer = offerFor(plan, heldOn(db, want.day), now, settings.lastCall);
      turn = offer.turns[0];
      if (turn === undefined) return no(offer.state === 'full' ? 'full' : 'closed');
    } else {
      if (want.day < now.day || !plan.open) return no('closed');
      const next = clinicTurn(db, plan);
      if (next.beyond && !want.beyond) return no('full');
      turn = next.turn;
    }

    const stamp = at.toISOString();
    const booking = db
      .prepare(
        `INSERT INTO booking (code, day, turn, name, phone, visit, source, status, lang, consent_at, request_id, created_at, changed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'waiting', ?, ?, ?, ?, ?) RETURNING ${FIELDS}`,
      )
      .get(
        newCode(), want.day, turn, want.name, want.phone, want.visit, want.source, want.lang,
        want.source === 'web' ? stamp : null, want.requestId ?? null, stamp, stamp,
      ) as Booking;
    return { ok: true, booking };
  }).immediate();
}

export interface Change {
  id: number;
  from: Status;
  to: Status;
}

function move(db: Db, id: number, from: Status, to: Status, by: 'patient' | 'clinic', at: Date): Change {
  const off = to === 'cancelled';
  // Once cancelled, the same form may book again.
  const sql = `UPDATE booking SET status = ?, ended_by = ?, changed_at = ?${off ? ', request_id = NULL' : ''} WHERE id = ? AND status = ?`;
  let changed: number;
  try {
    changed = db.prepare(sql).run(to, off ? by : null, at.toISOString(), id, from).changes;
  } catch (error) {
    // Bringing back a cancelled turn that someone else has taken since.
    if ((error as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE') throw new QueueError('taken');
    throw error;
  }
  if (changed !== 1) throw new QueueError('changed');
  return { id, from, to };
}

/** A patient gives up their turn. Only possible while they are still waiting. */
export function cancelByPatient(db: Db, code: string, at = new Date()): boolean {
  return db.transaction(() => {
    const b = findByCode(db, code);
    if (!b || b.status !== 'waiting' || b.day < clinicNow(at).day) return false;
    move(db, b.id, 'waiting', 'cancelled', 'patient', at);
    return true;
  }).immediate();
}

function insideOn(db: Db, day: Day): number | null {
  const row = db.prepare("SELECT id FROM booking WHERE day = ? AND status = 'in'").get(day) as { id: number } | undefined;
  return row?.id ?? null;
}

/** Whoever is with the doctor now has finished. */
function finishInside(db: Db, day: Day, at: Date): Change[] {
  const id = insideOn(db, day);
  return id === null ? [] : [move(db, id, 'in', 'done', 'clinic', at)];
}

/** Put a booking in a new state. Returns what changed, so it can be undone. */
export function setStatus(db: Db, id: number, to: Status, at = new Date()): Change[] {
  return db.transaction(() => {
    const b = db.prepare(`SELECT ${FIELDS} FROM booking WHERE id = ?`).get(id) as Booking | undefined;
    if (!b) throw new QueueError('changed');
    if (b.status === to) return [];
    const first = to === 'in' ? finishInside(db, b.day, at) : [];
    return [...first, move(db, b.id, b.status, to, 'clinic', at)];
  }).immediate();
}

/**
 * Finish the patient inside and call the next one waiting. `seen` is who the
 * screen showed inside: two people pressing at once must not skip a patient.
 */
export function callNext(db: Db, day: Day, seen: number | null, at = new Date()): Change[] {
  return db.transaction(() => {
    if (insideOn(db, day) !== seen) throw new QueueError('changed');
    const next = db.prepare("SELECT id FROM booking WHERE day = ? AND status = 'waiting' ORDER BY turn LIMIT 1").get(day) as { id: number } | undefined;
    return next ? setStatus(db, next.id, 'in', at) : finishInside(db, day, at);
  }).immediate();
}

/** Reverse the last change, unless someone has changed the same turn since. */
export function undo(db: Db, changes: Change[], at = new Date()): void {
  db.transaction(() => {
    for (const c of [...changes].reverse()) move(db, c.id, c.to, c.from, 'clinic', at);
  }).immediate();
}

/** Erase names and numbers once they are no longer needed. The counts stay. */
export function eraseOldDetails(db: Db, at = new Date()): number {
  return db
    .prepare('UPDATE booking SET name = NULL, phone = NULL, request_id = NULL WHERE day < ? AND (name IS NOT NULL OR phone IS NOT NULL)')
    .run(addDays(clinicNow(at).day, -KEEP_DAYS)).changes;
}
