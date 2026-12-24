/** The database file, its first-run contents, and the clinic's settings. */
import Database from 'better-sqlite3';
import schema from './schema.sql?raw';

export type Db = Database.Database;

export function openDb(file: string): Db {
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 4000');
  db.exec(schema);

  // First run: Saturday to Wednesday, 6 to 9 PM, twelve turns.
  const known = db.prepare('SELECT count(*) AS n FROM weekly_hours').get() as { n: number };
  if (known.n === 0) {
    const add = db.prepare("INSERT OR IGNORE INTO weekly_hours (weekday, open, opens, closes, capacity) VALUES (?, ?, '18:00', '21:00', 12)");
    db.transaction(() => {
      for (let d = 0; d < 7; d++) add.run(d, d === 4 || d === 5 ? 0 : 1);
    })();
  }
  return db;
}

/* ---- Settings the clinic can change ---- */

export interface Settings {
  /** Patients can book from the website. Off until the clinic has set itself up. */
  online: boolean;
  /** How many days ahead can be booked, counting today. */
  horizon: number;
  /** Online booking stops this many minutes before the evening ends. */
  lastCall: number;
  /** Tell patients roughly when their turn comes. */
  showAround: boolean;
  /** Tell patients which turn is with the doctor now. */
  showNow: boolean;
}

export const DEFAULTS: Settings = { online: false, horizon: 14, lastCall: 60, showAround: true, showNow: true };

/** Names and numbers are erased this many days after the visit. The privacy page says so. */
export const KEEP_DAYS = 90;

export function getSettings(db: Db): Settings {
  const rows = db.prepare('SELECT key, value FROM setting').all() as { key: string; value: string }[];
  const saved = new Map(rows.map((r) => [r.key, r.value]));
  const out: Record<string, unknown> = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    const raw = saved.get(key);
    if (raw !== undefined) out[key] = JSON.parse(raw);
  }
  return out as unknown as Settings;
}

export function saveSettings(db: Db, changes: Partial<Settings>): void {
  const put = db.prepare('INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value');
  db.transaction(() => {
    for (const [key, value] of Object.entries(changes)) {
      if (key in DEFAULTS && value !== undefined) put.run(key, JSON.stringify(value));
    }
  })();
}
