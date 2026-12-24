/**
 * Draws public/share.jpg, the picture shown when someone shares the site.
 * Start the site first, then: node scripts/share-image.mjs http://localhost:4321
 */
import { chromium } from '@playwright/test';

const [base] = process.argv.slice(2);
if (!base) {
  console.error('Usage: node scripts/share-image.mjs <address of the running site>');
  process.exit(1);
}

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto(base, { waitUntil: 'load' });
// Leave out everything that changes by the day.
await page.addStyleTag({
  content: `
    header, .next, .saved, .callbar { display: none !important; }
    .opening .grid { grid-template-columns: 0.86fr 1fr; min-height: 630px; padding-block: 0; width: calc(100% - 128px); }
    .opening .name { font-size: 118px; }
    .opening .role { font-size: 27px; line-height: 1.7; max-width: 17em; }
    .opening .art .screen { height: 590px; }
  `,
});
await page.evaluate(() => {
  for (const pane of document.querySelectorAll('.opening .win')) {
    pane.setAttribute('class', 'win is-idle');
    pane.querySelector('.n').textContent = '';
  }
  return document.fonts.ready;
});
await page.screenshot({ path: 'public/share.jpg', type: 'jpeg', quality: 86 });
await browser.close();
