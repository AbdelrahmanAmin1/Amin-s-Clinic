/** The running site's one database connection, and its nightly tidy-up. */
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { addDays, cairoNow } from '../lib/cairo';
import { openDb, type Db } from './db';
import { eraseOldDetails } from './queue';

/** Copies of the database are kept this many days. The privacy page says so. */
export const BACKUP_DAYS = 14;

// Kept across reloads in development.
const shared = globalThis as { __clinicDb?: Db };

export function clinicDb(): Db {
  if (!shared.__clinicDb) {
    const dir = process.env.DATA_DIR ?? 'data';
    mkdirSync(join(dir, 'backups'), { recursive: true });
    const db = openDb(join(dir, 'clinic.db'));
    shared.__clinicDb = db;
    const run = () => tidy(db, join(dir, 'backups')).catch((error) => console.error('Nightly tidy-up failed:', error));
    void run();
    // Checked hourly, does its work once a day.
    setInterval(run, 3600_000).unref();
  }
  return shared.__clinicDb;
}

async function tidy(db: Db, backups: string): Promise<void> {
  const { day } = cairoNow();
  eraseOldDetails(db);
  db.prepare('DELETE FROM clinic_session WHERE expires_at < ?').run(new Date().toISOString());

  const today = join(backups, `clinic-${day}.db`);
  if (existsSync(today)) return;
  // Written under another name first, so a half-finished copy never looks complete.
  await db.backup(`${today}.part`);
  renameSync(`${today}.part`, today);
  const oldest = `clinic-${addDays(day, -BACKUP_DAYS)}.db`;
  for (const name of readdirSync(backups)) {
    if (/^clinic-\d{4}-\d{2}-\d{2}\.db$/.test(name) && name <= oldest) rmSync(join(backups, name));
  }
}
