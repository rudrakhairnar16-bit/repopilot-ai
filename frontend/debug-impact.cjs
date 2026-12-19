'use strict';
const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:5173';
const CHROME_PATH = 'C:\\Users\\Rudra\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1259\\chrome-headless-shell-win64\\chrome-headless-shell.exe';

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME_PATH
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  // Navigate to Impact Graph and simulate the demo flow
  console.log('=== Navigate to Impact Graph ===');
  await page.goto(`${BASE_URL}/impact`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  console.log('=== Enter path ===');
  await page.locator('input[placeholder*="e.g."]').fill('C:\\Users\\Rudra\\Desktop\\RepoPilot AI\\sample-repo');
  await page.waitForTimeout(500);

  console.log('=== Click Load modules ===');
  await page.locator('button:has-text("Load modules")').click();
  await page.waitForTimeout(3000);

  console.log('=== Check select options ===');
  const select = page.locator('select').first();
  const options = await select.locator('option').all();
  console.log(`Options count: ${options.length}`);
  for (const opt of options) {
    const val = await opt.getAttribute('value');
    const text = await opt.textContent();
    console.log(`  Option: value="${val}" text="${text}"`);
  }

  console.log('=== Select pkg.math_utils ===');
  await select.selectOption({ label: 'pkg.math_utils' });
  await page.waitForTimeout(500);

  console.log('=== Click Compute impact ===');
  await page.locator('button:has-text("Compute impact")').click();
  await page.waitForTimeout(5000);

  console.log('=== Check page state after impact ===');
  const navLinks = await page.locator('nav a').all();
  console.log(`Nav links count: ${navLinks.length}`);
  for (const link of navLinks) {
    const isVis = await link.isVisible();
    const text = await link.textContent();
    console.log(`  Nav: visible=${isVis}, text="${text}"`);
  }

  console.log('=== Check for errors ===');
  const bodyText = await page.locator('body').textContent();
  console.log(`Body text (first 500 chars): ${bodyText?.substring(0, 500)}`);

  console.log('=== Try clicking Test Planner nav ===');
  const testPlannerLink = page.locator('nav a:has-text("Test Planner")');
  const isVis = await testPlannerLink.isVisible();
  console.log(`Test Planner link visible: ${isVis}`);
  if (isVis) {
    await testPlannerLink.click();
    await page.waitForTimeout(2000);
    console.log(`Navigated to: ${page.url()}`);
  } else {
    console.log('Test Planner link NOT visible - checking all buttons/links');
    const allClickable = await page.locator('button, a, [role="button"]').all();
    console.log(`Clickable elements: ${allClickable.length}`);
    for (const el of allClickable.slice(0, 20)) {
      const vis = await el.isVisible();
      const text = await el.textContent?.substring(0, 50);
      const tag = await el.evaluate(e => e.tagName);
      console.log(`  ${tag}: visible=${vis}, text="${text}"`);
    }
  }

  await browser.close();
})();
