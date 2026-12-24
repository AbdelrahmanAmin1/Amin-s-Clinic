// Password hashing, shared by the site and the set-password command.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);

/** @param {string} password */
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = /** @type {Buffer} */ (await derive(password.normalize('NFKC'), salt, 64));
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

/**
 * @param {string} password
 * @param {string} stored
 */
export async function samePassword(password, stored) {
  const [salt = '', hash = ''] = stored.split(':');
  const want = Buffer.from(hash, 'hex');
  const got = /** @type {Buffer} */ (await derive(password.normalize('NFKC'), Buffer.from(salt, 'hex'), 64));
  return want.length === got.length && timingSafeEqual(want, got);
}
