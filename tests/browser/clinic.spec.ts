/** Reception's screen: sign in, run the evening, change the hours. */
import type { Page } from '@playwright/test';
import { ui } from '../../src/content/ui';
import { MONDAY, SUNDAY, TONIGHT, expect, test } from './clinic';

const rows = (page: Page) => page.locator('.list li');
const row = (page: Page, name: string) => rows(page).filter({ hasText: name });
const states = (page: Page) => rows(page).evaluateAll((all) => all.map((li) => li.classList[0]));
const add = async (page: Page, name: string, phone = '') => {
  await page.getByLabel('الاسم').fill(name);
  await page.getByLabel('التليفون (اختياري)').fill(phone);
  await page.locator('#add button').click();
};

test('signs in and out', async ({ page }) => {
  await page.goto('/clinic/hours');
  await expect(page).toHaveURL(/\/clinic$/);
  await page.getByLabel('كلمة السر').fill('not the password');
  await page.getByRole('button', { name: 'دخول' }).click();
  await expect(page.getByText('كلمة السر غير صحيحة.')).toBeVisible();
  await page.getByLabel('كلمة السر').fill('a long test password');
  await page.getByRole('button', { name: 'دخول' }).click();
  await expect(page.getByText('لا توجد أدوار محجوزة.')).toBeVisible();
  await page.getByRole('button', { name: 'خروج' }).click();
  await expect(page.getByLabel('كلمة السر')).toBeVisible();
  await page.goto('/clinic/hours');
  await expect(page).toHaveURL(/\/clinic$/);
});

test('runs an evening', async ({ page, clinic }) => {
  await clinic.book(TONIGHT, { name: 'سلمى حسن' });
  await clinic.signIn(page);
  await add(page, 'محمود السيد', '02 2778 8541');
  await expect(page.locator('#toast')).toContainText('أضيف في الدور ٢.');
  await add(page, 'هدى عبد الرحمن', '٠١٥١٢٣٤٥٦٧٨');
  await expect(rows(page)).toHaveCount(3);
  await expect(page.getByLabel('الاسم')).toHaveValue('');
  await expect(row(page, 'هدى').getByRole('link', { name: 'واتساب' })).toHaveAttribute('href', 'https://wa.me/201512345678');

  await page.locator('#next').click();
  await expect(row(page, 'سلمى')).toHaveClass(/\bin\b/);
  await page.locator('#next').click();
  await expect.poll(() => states(page)).toEqual(['done', 'in', 'waiting']);

  // Marked absent by mistake, then put right.
  await row(page, 'هدى').getByRole('button', { name: 'لم يحضر' }).click();
  await expect.poll(() => states(page)).toEqual(['done', 'in', 'absent']);
  await page.locator('#toast').getByRole('button', { name: 'تراجع' }).click();
  await expect.poll(() => states(page)).toEqual(['done', 'in', 'waiting']);

  await row(page, 'هدى').getByRole('button', { name: 'إلغاء' }).click();
  await expect(rows(page)).toHaveCount(2);
  await expect(page.getByText('أدوار ملغاة (١)')).toBeVisible();
  // The cancelled turn is given out again, because the doctor hasn't passed it.
  expect((await clinic.book(TONIGHT)).turn).toBe(3);
});

test('two screens never skip a patient', async ({ page, clinic, browser }) => {
  for (const name of ['المريض الأول', 'المريض الثاني', 'المريض الثالث']) await clinic.book(TONIGHT, { name });
  const second = await (await browser.newContext()).newPage();
  await clinic.signIn(page);
  await clinic.signIn(second);
  await page.locator('#next').click();
  await expect(row(page, 'الأول')).toHaveClass(/\bin\b/);
  // The second screen still shows nobody inside.
  await second.locator('#next').click();
  await expect(second.locator('#toast')).toContainText('تغيرت القائمة من جهاز آخر');
  await expect(row(second, 'الأول')).toHaveClass(/\bin\b/);
  await expect(row(second, 'الثاني')).toHaveClass(/\bwaiting\b/);
  await second.context().close();
});

test('closes an evening, and says who to call', async ({ page, clinic, browser }) => {
  const { code } = await clinic.book(SUNDAY, { name: 'سلمى حسن', phone: '01012345678' });
  await clinic.signIn(page);
  await page.goto(`/clinic?day=${SUNDAY}`);
  await page.getByLabel('العيادة مفتوحة').uncheck();
  await page.getByRole('button', { name: 'احفظ هذا المساء' }).click();
  await expect(page.locator('#toast')).toContainText('تم الحفظ.');
  await expect(page.locator('.notice').first()).toContainText('الأحد ٣ يناير مغلق، ولكن فيه مريض واحد في الانتظار. اتصل بهم.');
  await expect(row(page, 'سلمى').getByRole('link', { name: '٠١٠١٢٣٤٥٦٧٨' })).toBeVisible();

  const patient = await (await browser.newContext()).newPage();
  await patient.goto(`${clinic.url}/t/${code}`);
  await expect(patient.getByText(ui.ar.ticket.closed)).toBeVisible();
  await patient.goto(clinic.url);
  await expect(patient.locator('.eve', { has: patient.locator(`input[value="${SUNDAY}"]`) })).toContainText(ui.ar.shut);
  await patient.context().close();
});

test('adds someone after the last turn when the evening is full', async ({ page, clinic }) => {
  await clinic.act({ do: 'evening', day: TONIGHT, open: true, opens: '18:00', closes: '21:00', capacity: 2 });
  await clinic.book(TONIGHT);
  await clinic.book(TONIGHT);
  await clinic.signIn(page);
  await expect(page.getByText('اكتمل عدد هذا المساء')).toBeVisible();
  await add(page, 'حالة مستعجلة');
  await expect(page.locator('#toast')).toContainText('أضيف في الدور ٣.');
  expect(await clinic.book(TONIGHT)).toMatchObject({ status: 409, error: 'full' });
});

test('changes the hours patients see', async ({ page, clinic, browser }) => {
  await clinic.signIn(page);
  await page.goto('/clinic/hours');
  const monday = page.locator('#week-1');
  await monday.getByLabel('من').fill('19:00');
  await monday.getByLabel('إلى').fill('22:30');
  await monday.getByLabel('الأدوار').fill('8');
  await monday.getByRole('button').click();
  await expect(page.locator('#toast')).toContainText('تم الحفظ.');

  const season = page.locator('#season');
  await season.getByLabel('اسم الفترة').fill('إجازة الدكتور');
  await season.getByLabel('من يوم').fill('2027-01-05');
  await season.getByLabel('إلى يوم').fill('2027-01-06');
  await season.getByLabel('العيادة مغلقة طوال الفترة').check();
  await season.getByRole('button').click();
  await expect(page.locator('.seasons')).toContainText('إجازة الدكتور');
  await expect(season.getByLabel('اسم الفترة')).toHaveValue('');

  // An evening that ends after 4 AM belongs to nobody, so it is refused.
  await monday.getByLabel('إلى').fill('05:00');
  await monday.getByRole('button').click();
  await expect(page.locator('#toast')).toContainText('راجع المواعيد');

  const patient = await (await browser.newContext()).newPage();
  await patient.goto(`${clinic.url}/en/`);
  const evening = (day: string) => patient.locator('.eve', { has: patient.locator(`input[value="${day}"]`) });
  await expect(evening(MONDAY)).toContainText('8 free');
  await expect(evening('2027-01-05')).toContainText('Closed');
  await expect(evening('2027-01-06')).toContainText('Closed');
  await expect(patient.locator('#visit')).toContainText('7 to 10:30 PM');
  await patient.context().close();
});

test('turns online booking off', async ({ page, clinic, browser }) => {
  await clinic.signIn(page);
  await page.goto('/clinic/hours');
  await page.getByLabel('المرضى يحجزون من الموقع').uncheck();
  await page.getByRole('button', { name: 'احفظ الإعدادات' }).click();
  await expect(page.locator('#toast')).toContainText('تم الحفظ.');

  const patient = await (await browser.newContext()).newPage();
  await patient.goto(clinic.url);
  await expect(patient.getByText(ui.ar.phoneOnly)).toBeVisible();
  await expect(patient.locator('#desk')).toHaveCount(0);
  await patient.context().close();
  expect(await clinic.book(TONIGHT)).toMatchObject({ status: 409, error: 'off' });

  await page.goto('/clinic');
  await page.getByRole('button', { name: 'شغّل الحجز من الموقع' }).click();
  await expect(page.locator('#turn-on')).toHaveCount(0);
  expect((await clinic.book(TONIGHT)).status).toBe(201);
});
