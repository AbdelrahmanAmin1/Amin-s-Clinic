// Sets the clinic screen's password and signs every device out.
//   npm run set-password                  asks for it
//   echo "..." | npm run set-password     reads it from another program
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import Database from 'better-sqlite3';
import { hashPassword } from './password.mjs';

const MIN = 10;

function fail(message) {
  console.error(message);
  process.exit(1);
}

/** Asks on the terminal without showing what is typed. */
function ask(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
    rl._writeToOutput = () => {};
  });
}

async function firstLine() {
  for await (const line of createInterface({ input: process.stdin })) return line;
  return '';
}

const file = join(process.env.DATA_DIR ?? 'data', 'clinic.db');
if (!existsSync(file)) fail(`There is no database at ${file} yet. Start the site once, open it in a browser, then run this again.`);

let password;
if (process.stdin.isTTY) {
  password = await ask(`New password for the clinic screen (at least ${MIN} characters): `);
  if (password.length >= MIN && (await ask('The same again: ')) !== password) fail('The two passwords are different. Nothing was changed.');
} else {
  password = (await firstLine()).replace(/\r$/, '');
}
if (password.length < MIN) fail(`Use at least ${MIN} characters. Nothing was changed.`);

const db = new Database(file);
db.pragma('busy_timeout = 4000');
const hash = await hashPassword(password);
db.transaction(() => {
  db.prepare("INSERT INTO setting (key, value) VALUES ('password', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(hash);
  db.prepare('DELETE FROM clinic_session').run();
})();
db.close();
console.log('Password saved. Sign in at /clinic.');
