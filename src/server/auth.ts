/** One password for the clinic, and logins that last a month on each device. */
import { createHash, randomBytes } from 'node:crypto';
import { samePassword } from '../../scripts/password.mjs';
import type { Db } from './db';

export const COOKIE = 'clinic';
export const SESSION_DAYS = 30;

const sha = (v: string) => createHash('sha256').update(v).digest('hex');

function storedPassword(db: Db): string | undefined {
  const row = db.prepare("SELECT value FROM setting WHERE key = 'password'").get() as { value: string } | undefined;
  return row?.value;
}

export const hasPassword = (db: Db) => storedPassword(db) !== undefined;

export async function checkPassword(db: Db, password: string): Promise<boolean> {
  const stored = storedPassword(db);
  return stored !== undefined && samePassword(password, stored);
}

/** Returns the secret for the device's cookie. Only its hash is kept here. */
export function startSession(db: Db, now = new Date()): string {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(now.getTime() + SESSION_DAYS * 86_400_000).toISOString();
  db.prepare('INSERT INTO clinic_session (token_hash, expires_at) VALUES (?, ?)').run(sha(token), expires);
  return token;
}

export function validSession(db: Db, token: string | undefined, now = new Date()): boolean {
  if (!token) return false;
  return !!db.prepare('SELECT 1 FROM clinic_session WHERE token_hash = ? AND expires_at > ?').get(sha(token), now.toISOString());
}

export function endSession(db: Db, token: string | undefined): void {
  if (token) db.prepare('DELETE FROM clinic_session WHERE token_hash = ?').run(sha(token));
}
