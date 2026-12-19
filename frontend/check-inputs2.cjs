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

  console.log('=== Analyze page - long wait ===');
  await page.goto(`${BASE_URL}/analyze`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(3000);

  const allInputs = await page.locator('input').count();
  console.log(`All inputs: ${allInputs}`);

  const textInputs = await page.locator('input[type="text"]').all();
  console.log(`Text inputs: ${textInputs.length}`);
  for (let i = 0; i < textInputs.length; i++) {
    const isVis = await textInputs[i].isVisible();
    const placeholder = await textInputs[i].getAttribute('placeholder');
    console.log(`  Input ${i}: visible=${isVis}, placeholder="${placeholder}"`);
  }

  // Check for tabs - click Local path
  const localPathBtn = page.locator('button:has-text("Local path")');
  const lpVisible = await localPathBtn.isVisible();
  console.log(`Local path button visible: ${lpVisible}`);
  if (lpVisible) {
    await localPathBtn.click();
    await page.waitForTimeout(2000);
    const textInputs2 = await page.locator('input[type="text"]').all();
    console.log(`Text inputs after Local path click: ${textInputs2.length}`);
    for (let i = 0; i < textInputs2.length; i++) {
      const isVis = await textInputs2[i].isVisible();
      const placeholder = await textInputs2[i].getAttribute('placeholder');
      console.log(`  Input ${i}: visible=${isVis}, placeholder="${placeholder}"`);
    }
  }

  await browser.close();
})();
