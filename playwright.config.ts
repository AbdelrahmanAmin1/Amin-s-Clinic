import { defineConfig, devices } from '@playwright/test';
import type { Lang } from './src/lib/cairo';

const wide = { width: 1440, height: 900 };

export default defineConfig<{ lang: Lang }>({
  testDir: 'tests/browser',
  fullyParallel: true,
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  // Each worker runs a browser and a copy of the site.
  workers: process.env.CI ? 3 : '40%',
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    // On a PC, use the Chrome that is already installed.
    channel: process.env.CI ? undefined : 'chrome',
    // Many browsers at once are quicker without sharing one graphics card.
    launchOptions: { args: ['--disable-gpu'] },
    viewport: wide,
    trace: process.env.CI ? 'retain-on-failure' : 'off',
  },
  projects: [
    { name: 'server', testMatch: 'server.spec.ts' },
    { name: 'pages', testMatch: 'pages.spec.ts' },
    { name: 'clinic screen', testMatch: 'clinic.spec.ts' },
    { name: 'Arabic phone', testMatch: 'booking.spec.ts', use: { lang: 'ar', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
    { name: 'Arabic desktop', testMatch: 'booking.spec.ts', use: { lang: 'ar' } },
    { name: 'English desktop', testMatch: 'booking.spec.ts', use: { lang: 'en' } },
    // Safari's engine is a separate download, so only GitHub runs this one.
    ...(process.env.CI ? [{ name: 'iPhone', testMatch: 'booking.spec.ts', use: { ...devices['iPhone 15'], launchOptions: {}, lang: 'ar' as const } }] : []),
  ],
});
