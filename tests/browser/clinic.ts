/** Gives every test its own running copy of the built site, with an empty database. */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, expect, request, type APIRequestContext, type Page } from '@playwright/test';
import type { Lang } from '../../src/lib/cairo';

/** Every test starts on this Saturday, at 5 PM in Cairo. The clinic opens at 6. */
export const TONIGHT = '2027-01-02';
export const SUNDAY = '2027-01-03';
export const MONDAY = '2027-01-04';
export const FIVE_PM = '2027-01-02T15:00:00Z';

const PASSWORD = 'a long test password';

const freePort = () =>
  new Promise<number>((resolve) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address() as { port: number };
      s.close(() => resolve(port));
    });
  });

interface Patient { name?: string; phone?: string; visit?: string; lang?: Lang; requestId?: string; from?: string }

export class Clinic {
  url = '';
  readonly password = PASSWORD;
  readonly dir = mkdtempSync(join(tmpdir(), 'clinic-'));
  private running: ChildProcess[] = [];
  private desk?: APIRequestContext;
  private patients = 0;

  /** Start the site. More than one copy can share the same database. */
  async start(): Promise<string> {
    const port = await freePort();
    const url = `http://127.0.0.1:${port}`;
    const server = spawn(process.execPath, ['--import', new URL('./clock.mjs', import.meta.url).href, 'dist/server/entry.mjs'], {
      env: { ...process.env, CLOCK: FIVE_PM, HOST: '127.0.0.1', PORT: String(port), DATA_DIR: this.dir, SITE_URL: 'https://clinic.example', TRUST_PROXY: '1', ASTRO_NODE_LOGGING: 'disabled' },
      stdio: ['ignore', 'ignore', 'inherit'],
    });
    this.running.push(server);
    await expect(async () => expect((await fetch(`${url}/api/health`)).ok).toBe(true)).toPass({ intervals: [50], timeout: 20_000 });
    this.url ||= url;
    return url;
  }

  /** Stop every copy at once, the way a power cut would. */
  async crash(): Promise<void> {
    await Promise.all(this.running.splice(0).map((s) => new Promise((done) => s.once('exit', done).kill('SIGKILL'))));
    this.url = '';
  }

  setPassword(password: string) {
    return spawnSync(process.execPath, ['scripts/set-password.mjs'], { input: `${password}\n`, encoding: 'utf8', env: { ...process.env, DATA_DIR: this.dir } });
  }

  /** Requests as if they came from one of our own pages. */
  client(from = '198.51.100.1', url = this.url): Promise<APIRequestContext> {
    return request.newContext({ baseURL: url, extraHTTPHeaders: { Origin: url, 'X-Forwarded-For': from } });
  }

  /** Do something as reception. */
  async act(body: Record<string, unknown>) {
    if (!this.desk) {
      this.desk = await this.client();
      expect((await this.desk.post('/clinic', { form: { password: PASSWORD } })).ok()).toBe(true);
    }
    return (await this.desk.post('/api/clinic', { data: body })).json();
  }

  /** Book from the website, as someone else. */
  async book(day: string, who: Patient = {}, url = this.url): Promise<{ status: number; code: string; turn: number; error?: string }> {
    const n = ++this.patients;
    const { from = `203.0.113.${n}`, ...rest } = who;
    const res = await fetch(`${url}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: url, 'X-Forwarded-For': from },
      body: JSON.stringify({ day, name: 'سلمى حسن', phone: `010${String(n).padStart(8, '0')}`, visit: 'new', consent: true, lang: 'ar', ...rest }),
    });
    return { status: res.status, ...((await res.json()) as { code: string; turn: number; error?: string }) };
  }

  /** The clinic's own screen, signed in, as another device. */
  async signIn(page: Page): Promise<void> {
    await page.goto(`${this.url}/clinic`);
    await page.getByLabel('كلمة السر').fill(PASSWORD);
    await page.getByRole('button', { name: 'دخول' }).click();
    await expect(page.locator('#clinic')).toBeVisible();
  }

  async close(): Promise<void> {
    await this.desk?.dispose();
    await this.crash();
    rmSync(this.dir, { recursive: true, force: true });
  }
}

export const test = base.extend<{ lang: Lang; clinic: Clinic; cutsOff: boolean }>({
  lang: ['ar', { option: true }],
  /** Set for a test that cuts the connection on purpose. */
  cutsOff: [false, { option: true }],
  clinic: async ({}, use) => {
    const clinic = new Clinic();
    await clinic.start();
    expect(clinic.setPassword(PASSWORD).status).toBe(0);
    await clinic.act({ do: 'settings', online: true });
    await use(clinic);
    await clinic.close();
  },
  baseURL: async ({ clinic }, use) => use(clinic.url),
  // Anything a page complains about fails the test, including blocked scripts and styles.
  page: async ({ page, cutsOff }, use) => {
    const complaints: string[] = [];
    const note = (text: string) => complaints.push(text.length > 300 ? `${text.slice(0, 120)} … ${text.slice(-170)}` : text);
    const expected = cutsOff ? /status of 4\d\d|net::ERR_FAILED/ : /status of 4\d\d/;
    page.on('console', (m) => m.type() === 'error' && !expected.test(m.text()) && note(m.text()));
    page.on('pageerror', (e) => note(String(e)));
    await use(page);
    expect(complaints).toEqual([]);
  },
});

export { expect };
