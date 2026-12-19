'use strict';
const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:5173';
const CHROME_PATH = 'C:\\Users\\Rudra\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1259\\chrome-headless-shell-win64\\chrome-headless-shell.exe';
const SAMPLE_REPO_PATH = 'C:\\Users\\Rudra\\Desktop\\RepoPilot AI\\sample-repo';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: CHROME_PATH });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  page.on('console', msg => { if (msg.type() === 'error') console.error('PAGE ERROR:', msg.text()); });
  page.on('pageerror', err => console.error('PAGE CRASH:', err.message));

  console.log('=== Navigate to Risk Intelligence ===');
  await page.goto(`${BASE_URL}/risk`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  console.log(`URL: ${page.url()}`);

  console.log('=== Fill inputs ===');
  await page.locator('input[placeholder*="e.g. C:"]').fill(SAMPLE_REPO_PATH);
  await page.waitForTimeout(500);
  await page.locator('input[placeholder*="pkg."]').fill('pkg.math_utils');
  await page.waitForTimeout(500);

  console.log('=== Click Compute risk ===');
  await page.locator('button:has-text("Compute risk")').click();
  await page.waitForTimeout(3000);
  console.log(`URL: ${page.url()}`);

  console.log('=== Check nav visibility ===');
  const navLinks = await page.locator('nav a').all();
  console.log(`Nav links count: ${navLinks.length}`);
  for (const link of navLinks) {
    const vis = await link.isVisible();
    const text = await link.textContent();
    console.log(`  Nav: visible=${vis}, text="${text}"`);
  }

  console.log('=== Check all clickable elements ===');
  const allClickable = await page.locator('button, a, [role="button"]').all();
  for (const el of allClickable) {
    const vis = await el.isVisible();
    const text = await el.textContent?.substring(0, 60);
    const tag = await el.evaluate(e => e.tagName);
    console.log(`  ${tag}: visible=${vis}, text="${text}"`);
  }

  console.log('=== Body text ===');
  const bodyText = await page.locator('body').textContent();
  console.log(`Body text: ${bodyText?.substring(0, 1000)}`);

  await browser.close();
})();
