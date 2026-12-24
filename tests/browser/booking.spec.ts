/** A patient's whole journey, on an Arabic phone and on Arabic and English desktops. */
import type { Page } from '@playwright/test';
import { ui } from '../../src/content/ui';
import { digits, sayDay } from '../../src/lib/cairo';
import { freeTurns, peopleAhead } from '../../src/lib/counts';
import { FIVE_PM, MONDAY, SUNDAY, TONIGHT, expect, test } from './clinic';

const home = (lang: string) => (lang === 'en' ? '/en/' : '/');
const evening = (page: Page, day: string) => page.locator('.eve', { has: page.locator(`input[value="${day}"]`) });

async function fillIn(page: Page, lang: 'ar' | 'en') {
  const u = ui[lang];
  await page.getByLabel(u.name, { exact: true }).fill('منى عبد الله');
  // Arabic phones type Arabic digits.
  await page.getByLabel(u.phone).fill(lang === 'ar' ? '٠١٠١٢٣٤٥٦٧٨' : '010 1234 5678');
  await page.getByLabel(u.consent).check();
}

test('books, follows the queue and is called in', async ({ page, clinic, lang, browser }) => {
  const u = ui[lang];
  await clinic.book(TONIGHT, { name: 'أول مريض' });

  await page.clock.install({ time: new Date(FIVE_PM) });
  await page.goto(home(lang));
  await expect(page.locator('.opening .free')).toHaveText(freeTurns(11, 12, lang));
  await page.getByRole('link', { name: u.take(2) }).click();
  await fillIn(page, lang);
  await page.getByText(u.visitFollow, { exact: true }).click();
  await page.getByRole('button', { name: u.take(2) }).click();

  await page.waitForURL(lang === 'en' ? /\/en\/t\/[a-z2-9]{12}$/ : /\d\/t\/[a-z2-9]{12}$/);
  const ticket = page.locator('#ticket');
  await expect(ticket.getByRole('heading')).toContainText(`${u.turn(2)}، ${sayDay(TONIGHT, lang)}`);
  await expect(ticket).toContainText(u.around('18:15'));
  await expect(ticket).toContainText(u.ticket.waiting);

  // Reception sees the patient and starts the evening.
  const desk = await (await browser.newContext()).newPage();
  await clinic.signIn(desk);
  const row = desk.locator('.list li', { hasText: 'منى عبد الله' });
  await expect(row).toContainText('متابعة، حجز من الموقع');
  await expect(row.getByRole('link', { name: '٠١٠١٢٣٤٥٦٧٨' })).toHaveAttribute('href', 'tel:+201012345678');
  await desk.locator('#next').click();
  await expect(desk.locator('.list li.in')).toContainText('أول مريض');

  // The ticket follows by itself.
  await page.clock.fastForward(21_000);
  await expect(ticket).toContainText(u.ticket.inside(1));
  await expect(ticket).toContainText(peopleAhead(0, lang));
  await desk.locator('#next').click();
  await expect(row).toHaveClass(/\bin\b/);
  await page.clock.fastForward(21_000);
  await expect(ticket).toContainText(u.ticket.now);
  await expect(page.getByText(u.ticket.cancel, { exact: true })).toHaveCount(0);

  await desk.locator('#next').click();
  await expect(row).toHaveClass(/\bdone\b/);
  await page.clock.fastForward(21_000);
  await expect(ticket).toContainText(u.ticket.done);
  await desk.context().close();
});

test('finds the ticket again, cancels it, and the turn is offered to others', async ({ page, clinic, lang }) => {
  const u = ui[lang];
  const { code } = await clinic.book(TONIGHT, { lang });
  const path = `${lang === 'en' ? '/en' : ''}/t/${code}`;
  await page.goto(path);

  await page.goto(home(lang));
  await expect(page.getByRole('button', { name: u.take(2) })).toBeVisible();
  await page.locator('#saved').getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`${path}$`));

  await page.getByText(u.ticket.cancel, { exact: true }).click();
  await page.getByRole('button', { name: u.ticket.no }).click();
  await expect(page.getByText(u.ticket.ask)).toBeHidden();
  await page.getByText(u.ticket.cancel, { exact: true }).click();
  await page.getByRole('button', { name: u.ticket.yes }).click();
  await expect(page.getByText(u.ticket.cancelled)).toBeVisible();

  await page.getByRole('link', { name: u.ticket.again }).click();
  await expect(page.getByRole('button', { name: u.take(1) })).toBeVisible();
  await expect(page.locator('#saved')).toBeHidden();
});

test('chooses another evening', async ({ page, clinic, lang }) => {
  const u = ui[lang];
  await clinic.act({ do: 'evening', day: SUNDAY, open: true, opens: '19:00', closes: '20:00', capacity: 2 });
  await clinic.book(SUNDAY);
  await clinic.book(MONDAY);
  await clinic.book(MONDAY);
  await page.goto(home(lang));

  await evening(page, MONDAY).click();
  await expect(page.locator('#yw .n, .yours .n').first()).toHaveText(digits(3, lang));
  await expect(page.locator('.facts')).toContainText(sayDay(MONDAY, lang));
  await expect(page.locator('.facts')).toContainText(u.around('18:30'));

  await evening(page, SUNDAY).click();
  await expect(page.locator('.facts')).toContainText(u.around('19:30'));
  await fillIn(page, lang);
  await page.getByRole('button', { name: u.take(2) }).click();
  await page.waitForURL(/\/t\//);
  await expect(page.locator('#ticket')).toContainText(sayDay(SUNDAY, lang));

  // Sunday is full now, so nobody can pick it.
  await page.goto(home(lang));
  await expect(evening(page, SUNDAY)).toContainText(u.full);
  await expect(evening(page, SUNDAY).locator('input')).toBeDisabled();
});

test('says what is missing, and keeps what was typed', async ({ page, lang }) => {
  const u = ui[lang];
  await page.goto(home(lang));
  const book = page.getByRole('button', { name: u.take(1) });
  await book.click();
  for (const message of [u.errors.name, u.errors.phone, u.errors.consent]) await expect(page.getByText(message)).toBeVisible();
  await expect(page.getByLabel(u.name, { exact: true })).toBeFocused();

  await fillIn(page, lang);
  await page.getByLabel(u.phone).fill('0227788541');
  await book.click();
  await expect(page.getByText(u.errors.phone)).toBeVisible();
  await expect(page.getByText(u.errors.name)).toBeHidden();
  await expect(page.getByLabel(u.phone)).toBeFocused();
  await expect(page.getByLabel(u.name, { exact: true })).toHaveValue('منى عبد الله');
});

test('is told when the evening fills up first, and can pick another', async ({ page, clinic, lang }) => {
  const u = ui[lang];
  await clinic.act({ do: 'evening', day: TONIGHT, open: true, opens: '18:00', closes: '21:00', capacity: 1 });
  await page.goto(home(lang));
  await fillIn(page, lang);
  expect((await clinic.book(TONIGHT)).turn).toBe(1);

  await page.getByRole('button', { name: u.take(1) }).click();
  await expect(page.getByText(u.errors.full)).toBeVisible();
  await expect(evening(page, TONIGHT)).toContainText(u.full);
  await expect(page.locator('.submit')).toBeDisabled();

  await evening(page, SUNDAY).click();
  await expect(page.getByText(u.errors.full)).toBeHidden();
  await page.getByRole('button', { name: u.take(1) }).click();
  await page.waitForURL(/\/t\//);
  await expect(page.locator('#ticket')).toContainText(sayDay(SUNDAY, lang));
});

test.describe('with a bad connection', () => {
  test.use({ cutsOff: true });
  test('gets one turn after pressing twice or losing the answer', async ({ page, clinic, lang }) => {
    const u = ui[lang];
    await page.goto(home(lang));
    await fillIn(page, lang);

    // The clinic books the turn, but the answer never reaches the phone.
    await page.route('**/api/bookings', async (route) => { await route.fetch(); await route.abort(); });
    await page.getByRole('button', { name: u.take(1) }).click();
    await expect(page.getByText(u.errors.network)).toBeVisible();
    await page.unroute('**/api/bookings');

    await page.getByRole('button', { name: u.take(1) }).dblclick();
    await page.waitForURL(/\/t\//);
    await expect(page.locator('#ticket').getByRole('heading')).toContainText(u.turn(1));
    expect((await clinic.book(TONIGHT)).turn).toBe(2);
  });
});

test('books with the keyboard alone', async ({ page, lang, isMobile }) => {
  test.skip(isMobile, 'Phones have no Tab key.');
  const u = ui[lang];
  await page.goto(home(lang));
  const focused = page.locator('*:focus');
  const tabTo = async (matches: () => Promise<boolean>) => {
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      if (await matches()) return;
    }
    throw new Error('Could not reach it with Tab');
  };
  await tabTo(async () => (await focused.textContent()) === u.take(1));
  await page.keyboard.press('Enter');
  await tabTo(async () => (await focused.getAttribute('name')) === 'day');
  // Down is the next evening in both reading directions.
  await page.keyboard.press('ArrowDown');
  await expect(focused).toHaveValue(SUNDAY);
  await expect(page.locator('.facts')).toContainText(sayDay(SUNDAY, lang));
  await tabTo(async () => (await focused.getAttribute('name')) === 'name');
  await page.keyboard.type('Mona Abdallah');
  await page.keyboard.press('Tab');
  await page.keyboard.type('01012345678');
  await tabTo(async () => (await focused.getAttribute('name')) === 'consent');
  await page.keyboard.press('Space');
  await tabTo(async () => (await focused.getAttribute('type')) === 'submit');
  await page.keyboard.press('Enter');
  await page.waitForURL(/\/t\//);
  await expect(page.locator('#ticket')).toContainText(sayDay(SUNDAY, lang));
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('still shows the evenings and how to book by phone', async ({ page, lang }) => {
    const u = ui[lang];
    await page.goto(home(lang));
    await expect(page.locator('.opening .free')).toHaveText(freeTurns(12, 12, lang));
    // Playwright's text search skips <noscript> on purpose.
    await expect(page.locator('noscript .err')).toBeVisible();
    await expect(page.locator('noscript .err')).toHaveText(u.noScript);
  });
});
