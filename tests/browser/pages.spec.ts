/** Every page, in both languages: fits every screen, passes the accessibility audit, and its drawings respond. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { liver } from '../../src/content/liver';
import { PAPERS, research } from '../../src/content/papers';
import { visit } from '../../src/content/visit';
import { TONIGHT, expect, test, type Clinic } from './clinic';

/** Opens a page by name, since a ticket needs a booking and the clinic needs a login. */
const pages: Record<string, (page: Page, clinic: Clinic) => Promise<unknown>> = {
  'Arabic home': (page) => page.goto('/'),
  'English home': (page) => page.goto('/en/'),
  'Arabic privacy': (page) => page.goto('/privacy'),
  'English privacy': (page) => page.goto('/en/privacy'),
  'Arabic missing page': (page) => page.goto('/nothing-here'),
  'English missing page': (page) => page.goto('/en/nothing-here'),
  'Arabic ticket': async (page, clinic) => page.goto(`/t/${(await clinic.book(TONIGHT)).code}`),
  'English ticket': async (page, clinic) => page.goto(`/en/t/${(await clinic.book(TONIGHT)).code}`),
  'clinic sign-in': (page) => page.goto('/clinic'),
  'clinic queue': async (page, clinic) => {
    for (let i = 0; i < 4; i++) await clinic.book(TONIGHT, { name: 'عبد الرحمن محمد عبد العزيز الشربيني' });
    await clinic.act({ do: 'next', inside: null });
    await clinic.signIn(page);
  },
  'clinic hours': async (page, clinic) => {
    await clinic.act({ do: 'season', name: 'رمضان', from: '2027-02-08', to: '2027-03-09', closed: false, opens: '20:30', closes: '00:30', capacity: 12 });
    await clinic.signIn(page);
    await page.goto('/clinic/hours');
  },
};

/** Draw the sections that wait until they are near the screen, so they can be checked too. */
const drawAll = (page: Page) =>
  page.evaluate(async () => {
    const all = new CSSStyleSheet();
    all.replaceSync('.later { content-visibility: visible !important; }');
    document.adoptedStyleSheets = [all];
    await document.fonts.ready;
  });

for (const [name, open] of Object.entries(pages)) {
  test(`${name} fits every width`, async ({ page, clinic }) => {
    await open(page, clinic);
    await drawAll(page);
    // 640 is a 1280-wide screen at 200% zoom, and 320 is the same at 400%.
    for (const width of [320, 360, 390, 560, 640, 768, 860, 900, 1024, 1180, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(extra, `${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test(`${name} passes the accessibility audit`, async ({ page, clinic }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, clinic);
    await drawAll(page);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`), `${width}px`).toEqual([]);
    }
  });
}

test('phone numbers read in the order you dial them', async ({ page, clinic }) => {
  const { code } = await clinic.book(TONIGHT);
  for (const path of ['/', '/privacy', `/t/${code}`]) {
    await page.goto(path);
    await drawAll(page);
    const groups = await page.locator('bdi[dir=ltr]:visible').evaluateAll((all) =>
      all.map((e) => [...e.textContent!.matchAll(/\S+/g)].map((m) => {
        const part = document.createRange();
        part.setStart(e.firstChild!, m.index);
        part.setEnd(e.firstChild!, m.index + m[0].length);
        return { text: m[0], left: part.getBoundingClientRect().left };
      })),
    );
    expect(groups.length, path).toBeGreaterThan(0);
    for (const g of groups) expect(g.toSorted((a, b) => a.left - b.left).map((x) => x.text), path).toEqual(['٠٢', '٢٧٧٨', '٨٥٤١']);
  }
});

for (const lang of ['ar', 'en'] as const) {
  test.describe(`${lang} drawings`, () => {
    test.beforeEach(({ page }) => page.goto(lang === 'en' ? '/en/' : '/'));

    test('every menu link lands on its section', async ({ page }) => {
      const links = page.locator('header nav a');
      await expect(links).toHaveCount(5);
      for (const link of [...(await links.all())].reverse()) {
        const id = (await link.getAttribute('href'))!.split('#')[1]!;
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
        await link.click();
        const top = () => page.locator(`#${id} h2`).first().evaluate((h) => h.getBoundingClientRect().top);
        // In the upper half of the window. A font that arrives late can move it a little.
        await expect.poll(top, id).toBeLessThan(420);
        // It has to stay there, not pass by.
        await page.waitForTimeout(500);
        expect(await top(), id).toBeLessThan(420);
        expect(await top(), id).toBeGreaterThan(80);
      }
    });

    test('the liver changes stage, and says so', async ({ page }) => {
      const stages = page.locator('#liver input[type=radio]');
      await expect(stages).toHaveCount(5);
      const said = async () => (await page.locator('#liver [class*="say-"]').evaluateAll((all) => all.filter((e) => e.checkVisibility()).map((e) => e.textContent!.trim()))).join('\n');
      const seen = new Set<string>();
      for (let i = 0; i < 5; i++) {
        await page.locator(`#liver label:has(.stage-${i})`).click();
        await expect(stages.nth(i)).toBeChecked();
        seen.add(await said());
      }
      expect(seen.size).toBe(5);
      expect(seen).not.toContain('');
    });

    test('a paper names itself on hover, and opens after a click', async ({ page }) => {
      const mark = page.locator('#research [data-tip][data-href]').first();
      const title = (await mark.getAttribute('data-tip'))!;
      expect(PAPERS.map((p) => p.title)).toContain(title);
      await mark.scrollIntoViewIfNeeded();
      await mark.locator('.bead').hover();
      const tip = page.locator('.tip');
      await expect(tip).toContainText(title);
      await expect(tip.getByRole('link')).toHaveCount(0);
      await mark.locator('.bead').click();
      await expect(tip.getByRole('link', { name: research[lang].open })).toHaveAttribute('href', /^https:\/\/doi\.org\//);
      await page.keyboard.press('Escape');
      await expect(tip).toBeHidden();
    });

    test('every paper and guideline is also in a list', async ({ page }) => {
      const lists = page.locator('#research details');
      for (const list of await lists.all()) await list.locator('summary').click();
      await expect(page.locator('#research details li:visible')).toHaveCount(37 + 8);
    });

    test('the map loads only when asked for', async ({ page }) => {
      const google: string[] = [];
      await page.route(/google\.com/, (route) => {
        google.push(route.request().url());
        return route.fulfill({ contentType: 'text/html', body: '<p>map</p>' });
      });
      await page.reload();
      await page.locator('#visit').scrollIntoViewIfNeeded();
      expect(google).toEqual([]);
      await page.getByRole('button', { name: visit[lang].showMap }).click();
      await expect(page.locator('#visit iframe')).toBeVisible();
      await expect.poll(() => google.length).toBe(1);
    });
  });
}

test('both languages describe the same five stages', () => {
  expect(Object.keys(liver.ar).sort()).toEqual(Object.keys(liver.en).sort());
});
