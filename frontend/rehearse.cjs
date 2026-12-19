'use strict';
const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:5173';
const CHROME_PATH = 'C:\\Users\\Rudra\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1259\\chrome-headless-shell-win64\\chrome-headless-shell.exe';

async function ensureVisible(page, locator, label) {
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) {
    console.error(`REHEARSAL FAIL: "${label}" not found - selector: ${typeof locator === 'string' ? locator : '(locator object)'}`);
    return false;
  }
  console.log(`REHEARSAL OK: "${label}"`);
  return true;
}

async function moveAndClick(page, locator, label, opts = {}) {
  const { postClickDelay = 800, ...clickOpts } = opts;
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) {
    console.error(`WARNING: moveAndClick skipped - "${label}" not visible`);
    return false;
  }
  try {
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const box = await el.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
      await page.waitForTimeout(400);
    }
    await el.click(clickOpts);
  } catch (e) {
    console.error(`WARNING: moveAndClick failed on "${label}": ${e.message}`);
    return false;
  }
  await page.waitForTimeout(postClickDelay);
  return true;
}

async function typeSlowly(page, locator, text, label, charDelay = 35) {
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) {
    console.error(`WARNING: typeSlowly skipped - "${label}" not visible`);
    return false;
  }
  await moveAndClick(page, el, label);
  await el.fill('');
  await el.pressSequentially(text, { delay: charDelay });
  await page.waitForTimeout(500);
  return true;
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME_PATH
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  let allOk = true;

  // Step 1: Overview
  console.log('\n--- Step 1: Overview ---');
  await page.goto(`${BASE_URL}/overview`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  if (!await ensureVisible(page, 'nav a:has-text("Overview")', 'Overview nav link')) allOk = false;
  if (!await ensureVisible(page, 'nav a:has-text("Analyze Repository")', 'Analyze Repository nav link')) allOk = false;

  // Step 2: Analyze page
  console.log('\n--- Step 2: Analyze Repository ---');
  await page.goto(`${BASE_URL}/analyze`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  if (!await ensureVisible(page, 'input[placeholder*="e.g."]', 'Path input field')) allOk = false;
  if (!await ensureVisible(page, 'button:has-text("Load sample")', 'Load sample button')) allOk = false;
  if (!await ensureVisible(page, 'button:has-text("Analyze repository")', 'Analyze repository button')) allOk = false;

  // Step 3: Impact Graph page
  console.log('\n--- Step 3: Impact Graph ---');
  await page.goto(`${BASE_URL}/impact`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  if (!await ensureVisible(page, 'input[placeholder*="e.g."]', 'Path input field')) allOk = false;
  if (!await ensureVisible(page, 'button:has-text("Load modules")', 'Load modules button')) allOk = false;
  if (!await ensureVisible(page, 'select', 'Module select dropdown')) allOk = false;
  if (!await ensureVisible(page, 'button:has-text("Compute impact")', 'Compute impact button')) allOk = false;

  // Step 4: Risk Intelligence page
  console.log('\n--- Step 4: Risk Intelligence ---');
  await page.goto(`${BASE_URL}/risk`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  if (!await ensureVisible(page, 'input[placeholder*="e.g."]', 'Path input field')) allOk = false;
  if (!await ensureVisible(page, 'input[placeholder*="pkg."]', 'Module input field')) allOk = false;
  if (!await ensureVisible(page, 'button:has-text("Compute risk")', 'Compute risk button')) allOk = false;

  // Step 5: Test Planner page
  console.log('\n--- Step 5: Test Planner ---');
  await page.goto(`${BASE_URL}/tests`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  if (!await ensureVisible(page, 'input[placeholder*="e.g."]', 'Path input field')) allOk = false;
  if (!await ensureVisible(page, 'input[placeholder*="pkg."]', 'Module input field')) allOk = false;
  if (!await ensureVisible(page, 'button:has-text("Recommend tests")', 'Recommend tests button')) allOk = false;

  // Step 6: Reports page
  console.log('\n--- Step 6: Reports ---');
  await page.goto(`${BASE_URL}/reports`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  if (!await ensureVisible(page, 'input[placeholder*="e.g."]', 'Path input field')) allOk = false;
  if (!await ensureVisible(page, 'input[placeholder*="pkg."]', 'Module input field')) allOk = false;
  if (!await ensureVisible(page, 'button:has-text("Generate report")', 'Generate report button')) allOk = false;

  if (!allOk) {
    console.error('\nREHEARSAL FAILED - fix selectors before recording');
    process.exit(1);
  }
  console.log('\nREHEARSAL PASSED - all selectors verified');
  await browser.close();
})();
