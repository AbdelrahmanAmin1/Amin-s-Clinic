/** What the server promises, whatever a browser or a stranger sends it. */
import { readdirSync } from 'node:fs';
import http from 'node:http';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { MONDAY, SUNDAY, TONIGHT, expect, test } from './clinic';

const times = <T>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));

test('30 people pressing at once get 12 different turns', async ({ clinic }) => {
  // Two copies of the site on one database, so nothing in memory can help.
  const other = await clinic.start();
  const answers = await Promise.all(times(30, (i) => clinic.book(SUNDAY, {}, i % 2 ? other : clinic.url)));
  const turns = answers.filter((a) => a.status === 201).map((a) => a.turn);
  expect(turns.sort((a, b) => a - b)).toEqual(times(12, (i) => i + 1));
  expect(answers.filter((a) => a.status === 409 && a.error === 'full')).toHaveLength(18);
});

test('one form sent five times at once books one turn', async ({ clinic }) => {
  const other = await clinic.start();
  const requestId = 'ab'.repeat(16);
  const answers = await Promise.all(times(5, (i) => clinic.book(TONIGHT, { requestId, phone: '01012345678' }, i % 2 ? other : clinic.url)));
  expect(new Set(answers.map((a) => a.code)).size).toBe(1);
  expect((await clinic.book(TONIGHT)).turn).toBe(2);
});

test('one mobile number holds at most three turns, even when asked for at once', async ({ clinic }) => {
  const days = [TONIGHT, SUNDAY, MONDAY, '2027-01-05', '2027-01-06', '2027-01-09'];
  const answers = await Promise.all(days.map((day) => clinic.book(day, { phone: '01012345678' })));
  expect(answers.filter((a) => a.status === 201)).toHaveLength(3);
  expect(answers.filter((a) => a.error === 'limit')).toHaveLength(3);
});

test('one connection makes at most ten bookings an hour', async ({ clinic }) => {
  const from = '198.51.100.7';
  for (let i = 0; i < 10; i++) expect((await clinic.book(i < 5 ? SUNDAY : MONDAY, { from })).status).toBe(201);
  expect(await clinic.book(MONDAY, { from })).toMatchObject({ status: 429, error: 'slow' });
  expect((await clinic.book(MONDAY)).status).toBe(201);
});

test('names and numbers never leave the clinic screen', async ({ clinic }) => {
  const { code } = await clinic.book(TONIGHT, { name: 'نادية السرية', phone: '01099887766' });
  const stranger = await clinic.client('198.51.100.50');
  const pages = ['/', '/en/', '/live/ar', '/live/en', `/t/${code}`, `/en/t/${code}`, `/api/tickets/${code}.ics`, '/privacy', '/clinic', '/clinic/hours', `/clinic?day=${TONIGHT}`];
  for (const path of pages) {
    const text = await (await stranger.get(path)).text();
    expect(text, path).not.toContain('نادية');
    expect(text, path).not.toMatch(/0?1099887766|١٠٩٩٨٨٧٧٦٦/);
  }
  // Nor can a stranger do anything there.
  for (const body of [{ do: 'next', inside: null }, { do: 'settings', online: false }, { do: 'add', day: TONIGHT, name: 'أحد' }]) {
    expect((await stranger.post('/api/clinic', { data: body })).status()).toBe(401);
  }
  const forged = await stranger.post('/api/clinic', { data: { do: 'next', inside: null }, headers: { Cookie: 'clinic=forged' } });
  expect(forged.status()).toBe(401);
  await stranger.dispose();
});

/** A request with any headers at all, which browsers and fetch don't allow. */
const raw = (url: string, method: string, path: string, headers: Record<string, string>, body = '') =>
  new Promise<{ status: number; cookie: string }>((resolve, reject) => {
    const to = new URL(url);
    http.request({ host: to.hostname, port: to.port, method, path, headers }, (res) => {
      res.resume().on('end', () => resolve({ status: res.statusCode!, cookie: String(res.headers['set-cookie'] ?? '') }));
    }).on('error', reject).end(body);
  });

test('works behind the web server on the real address, and refuses other websites', async ({ clinic }) => {
  const { code } = await clinic.book(TONIGHT);
  const live = { Host: 'clinic.example', 'X-Forwarded-Proto': 'https', 'X-Forwarded-For': '198.51.100.9' };
  const json = { ...live, 'Content-Type': 'application/json' };
  const form = { ...live, 'Content-Type': 'application/x-www-form-urlencoded' };
  const booking = JSON.stringify({ day: SUNDAY, name: 'سلمى حسن', phone: '01012345678', visit: 'new', consent: true, lang: 'ar' });
  const password = new URLSearchParams({ password: clinic.password }).toString();
  const ours = { Origin: 'https://clinic.example' };

  const strangers: Record<string, string>[] = [{ Origin: 'https://evil.example' }, { Origin: 'null' }, {}, { 'Sec-Fetch-Site': 'cross-site' }];
  for (const headers of strangers) {
    expect((await raw(clinic.url, 'POST', '/api/bookings', { ...json, ...headers }, booking)).status).toBe(403);
    expect((await raw(clinic.url, 'DELETE', `/api/tickets/${code}`, { ...live, ...headers })).status).toBe(403);
    expect((await raw(clinic.url, 'POST', '/clinic', { ...form, ...headers }, password)).status).toBe(403);
  }
  expect((await raw(clinic.url, 'POST', '/api/bookings', { ...json, ...ours }, booking)).status).toBe(201);
  expect((await raw(clinic.url, 'DELETE', `/api/tickets/${code}`, { ...live, ...ours })).status).toBe(200);

  const login = await raw(clinic.url, 'POST', '/clinic', { ...form, ...ours }, password);
  expect(login.status).toBe(303);
  expect(login.cookie).toMatch(/HttpOnly/i);
  expect(login.cookie).toMatch(/Secure/i);
  expect(login.cookie).toMatch(/SameSite=Strict/i);
});

test('stops password guessing', async ({ clinic }) => {
  const guesser = await clinic.client('198.51.100.66');
  const guess = async (password: string) => (await guesser.post('/clinic', { form: { password }, maxRedirects: 0 })).status();
  for (let i = 0; i < 8; i++) expect(await guess(`guess ${i}`)).toBe(401);
  expect(await guess(clinic.password)).toBe(429);
  await guesser.dispose();
});

test('a new password signs every device out, and short ones are refused', async ({ clinic }) => {
  expect(await clinic.act({ do: 'settings' })).toEqual({ ok: true });
  expect(clinic.setPassword('short').status).toBe(1);
  expect(await clinic.act({ do: 'settings' })).toEqual({ ok: true });
  expect(clinic.setPassword('another long password').status).toBe(0);
  expect(await clinic.act({ do: 'settings' })).toEqual({ ok: false, error: 'login' });
});

test('refuses requests that make no sense', async ({ clinic }) => {
  const client = await clinic.client('198.51.100.20');
  const good = { day: SUNDAY, name: 'سلمى حسن', phone: '01012345678', visit: 'new', consent: true, lang: 'ar' };
  const answer = async (data: unknown) => {
    const res = await client.post('/api/bookings', { data });
    return [res.status(), (await res.json()).error];
  };
  expect(await answer({ ...good, name: '  ' })).toEqual([422, 'name']);
  expect(await answer({ ...good, phone: '12345' })).toEqual([422, 'phone']);
  expect(await answer({ ...good, consent: 'yes' })).toEqual([422, 'consent']);
  expect(await answer({ ...good, day: '2027-02-30' })).toEqual([422, 'closed']);
  expect(await answer({ ...good, day: '2027-01-07' })).toEqual([409, 'closed']); // a Thursday
  expect(await answer({ ...good, day: '2027-06-05' })).toEqual([409, 'closed']); // too far ahead
  expect(await answer({ ...good, website: 'http://spam.example' })).toEqual([429, 'slow']);
  expect(await answer(['not', 'a', 'form'])).toEqual([400, 'network']);
  expect((await client.post('/api/bookings', { data: { ...good, name: 'x'.repeat(100_000) } })).status()).toBeGreaterThanOrEqual(400);
  expect((await client.get('/api/tickets/aaaaaaaaaaaa.ics')).status()).toBe(404);
  expect((await client.get('/t/aaaaaaaaaaaa')).status()).toBe(404);
  expect((await client.delete('/api/tickets/aaaaaaaaaaaa')).status()).toBe(409);
  await client.dispose();
  // Nothing above took a turn.
  expect((await clinic.book(SUNDAY)).turn).toBe(1);
});

test('the calendar file holds the right moment', async ({ clinic }) => {
  const calendar = async (code: string) => {
    const res = await fetch(`${clinic.url}/api/tickets/${code}.ics`);
    expect(res.headers.get('content-type')).toContain('text/calendar');
    return (await res.text()).replace(/\r\n /g, '');
  };
  // One unbroken number, so no calendar can put its parts in the wrong order.
  expect(await calendar((await clinic.book(TONIGHT)).code)).toContain('٠٢٢٧٧٨٨٥٤١');
  const { code } = await clinic.book(TONIGHT, { lang: 'en' });
  const file = await calendar(code);
  // Turn 2 is at 6:15 PM in Cairo, two hours ahead of UTC in winter.
  expect(file).toContain('DTSTART:20270102T161500Z');
  expect(file).toContain('SUMMARY:Turn 2 with Dr. Amin');
  expect(file).toContain(`URL:https://clinic.example/en/t/${code}`);
});

test('bookings survive a power cut, and are copied every day', async ({ clinic }) => {
  const { code } = await clinic.book(TONIGHT);
  await clinic.crash();
  await clinic.start();
  expect((await fetch(`${clinic.url}/t/${code}`)).status).toBe(200);
  expect((await clinic.book(TONIGHT)).turn).toBe(2);

  const name = `clinic-${TONIGHT}.db`;
  await expect.poll(() => readdirSync(join(clinic.dir, 'backups'))).toEqual([name]);
  const copy = new Database(join(clinic.dir, 'backups', name), { readonly: true });
  expect(copy.pragma('integrity_check', { simple: true })).toBe('ok');
  copy.close();
});

test('sends the headers that protect visitors', async ({ clinic }) => {
  const { code } = await clinic.book(TONIGHT);
  const get = async (path: string) => {
    const res = await fetch(clinic.url + path);
    return { headers: res.headers, text: await res.text() };
  };
  const home = await get('/');
  expect(home.headers.get('content-security-policy') ?? home.text).toMatch(/default-src 'self'/);
  expect(home.headers.get('x-frame-options')).toBe('DENY');
  expect(home.headers.get('x-content-type-options')).toBe('nosniff');
  for (const path of [`/t/${code}`, '/clinic', '/live/ar']) {
    const { headers } = await get(path);
    expect(headers.get('cache-control'), path).toBe('no-store');
    expect(headers.get('x-robots-tag'), path).toContain('noindex');
    expect(headers.get('referrer-policy'), path).toBe('same-origin');
  }
  const css = home.text.match(/\/_astro\/[^"]+\.css/)![0];
  expect((await get(css)).headers.get('cache-control')).toContain('immutable');
});

test('tells search engines the right addresses', async ({ clinic }) => {
  const text = async (path: string) => (await fetch(clinic.url + path)).text();
  expect(await text('/robots.txt')).toContain('Sitemap: https://clinic.example/sitemap.xml');
  const map = await text('/sitemap.xml');
  for (const path of ['/', '/en/', '/privacy', '/en/privacy']) expect(map).toContain(`<loc>https://clinic.example${path}</loc>`);
  expect(map).not.toMatch(/clinic\.example\/(clinic|t\/)/);
  const home = await text('/en/');
  expect(home).toContain('<link rel="canonical" href="https://clinic.example/en/">');
  const data = JSON.parse(home.match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)![1]!);
  expect(data).toMatchObject({ '@type': 'Physician', url: 'https://clinic.example/en/' });
});
