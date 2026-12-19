'use strict';
const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:5173';
const CHROME_PATH = 'C:\\Users\\Rudra\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1259\\chrome-headless-shell-win64\\chrome-headless-shell.exe';
const SAMPLE_REPO_PATH = 'C:\\Users\\Rudra\\Desktop\\RepoPilot AI\\sample-repo';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: CHROME_PATH });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  // Listen for console errors
  page.on('console', msg => {
    if (msg.type() === 'error') console.error('PAGE ERROR:', msg.text());
  });
  page.on('pageerror', err => console.error('PAGE CRASH:', err.message));

  // Navigate through all steps like the demo
  console.log('=== Step 1: Overview ===');
  await page.goto(`${BASE_URL}/overview`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  console.log(`URL: ${page.url()}`);

  console.log('=== Step 2: Analyze ===');
  await page.locator('nav a:has-text("Analyze Repository")').click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  await page.locator('button:has-text("Load sample")').click();
  await page.waitForTimeout(500);
  await page.locator('button:has-text("Analyze repository")').click();
  await page.waitForTimeout(4000);
  console.log(`URL: ${page.url()}`);

  console.log('=== Step 3: Impact Graph ===');
  await page.locator('nav a:has-text("Impact Graph")').click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  await page.locator('input[placeholder*="e.g."]').fill(SAMPLE_REPO_PATH);
  await page.waitForTimeout(500);
  await page.locator('button:has-text("Load modules")').click();
  await page.waitForTimeout(3000);
  await page.locator('select').first().selectOption({ label: 'pkg.math_utils' });
  await page.waitForTimeout(500);
  await page.locator('button:has-text("Compute impact")').click();
  await page.waitForTimeout(5000);
  console.log(`URL: ${page.url()}`);

  console.log('=== Step 4: Risk Intelligence ===');
  await page.locator('nav a:has-text("Risk Intelligence")').click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  console.log(`URL: ${page.url()}`);
  await page.locator('input[placeholder*="e.g."]').fill(SAMPLE_REPO_PATH);
  await page.waitForTimeout(500);
  await page.locator('input[placeholder*="pkg."]').fill('pkg.math_utils');
  await page.waitForTimeout(500);
  await page.locator('button:has-text("Compute risk")').click();
  await page.waitForTimeout(3000);
  console.log(`URL: ${page.url()}`);

  console.log('=== Check nav visibility ===');
  const navLinks = await page.locator('nav a').all();
  for (const link of navLinks) {
    const vis = await link.isVisible();
    const text = await link.textContent();
    console.log(`  Nav: visible=${vis}, text="${text}"`);
  }

  console.log('=== Step 5: Test Planner ===');
  await page.locator('nav a:has-text("Test Planner")').click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  console.log(`URL: ${page.url()}`);

  await browser.close();
})();
