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

  // Check Analyze page - click Local path tab first
  console.log('=== Analyze page - before clicking Local path ===');
  await page.goto(`${BASE_URL}/analyze`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  const inputsBefore = await page.locator('input[type="text"]').count();
  console.log(`Inputs before clicking Local path: ${inputsBefore}`);

  await page.locator('button:has-text("Local path")').click();
  await page.waitForTimeout(1000);

  const inputsAfter = await page.locator('input[type="text"]').count();
  console.log(`Inputs after clicking Local path: ${inputsAfter}`);

  const visibleInputs = await page.locator('input[type="text"]').all();
  for (let i = 0; i < visibleInputs.length; i++) {
    const isVis = await visibleInputs[i].isVisible();
    const placeholder = await visibleInputs[i].getAttribute('placeholder');
    console.log(`  Input ${i}: visible=${isVis}, placeholder="${placeholder}"`);
  }

  // Check Risk page
  console.log('\n=== Risk page ===');
  await page.goto(`${BASE_URL}/risk`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  const riskInputs = await page.locator('input[type="text"]').all();
  console.log(`Risk inputs: ${riskInputs.length}`);
  for (let i = 0; i < riskInputs.length; i++) {
    const isVis = await riskInputs[i].isVisible();
    const placeholder = await riskInputs[i].getAttribute('placeholder');
    console.log(`  Input ${i}: visible=${isVis}, placeholder="${placeholder}"`);
  }

  await browser.close();
})();
