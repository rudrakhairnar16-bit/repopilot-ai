'use strict';
const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:5173';
const CHROME_PATH = 'C:/Users/Rudra/AppData/Local/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-win64/chrome-headless-shell.exe';

const ROUTES = ['/', '/analyze', '/impact', '/risk', '/tests', '/reports'];

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: CHROME_PATH });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  for (const route of ROUTES) {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(1000);
    const fields = await page.evaluate(() => {
      const els = [];
      document.querySelectorAll('input, select, textarea, button, [contenteditable]').forEach(el => {
        if (el.offsetParent !== null) {
          els.push({
            tag: el.tagName,
            type: el.type || '',
            name: el.name || '',
            placeholder: el.placeholder || '',
            text: (el.textContent || '').trim().substring(0, 40),
            value: el.value || '',
            role: el.getAttribute('role') || '',
          });
        }
      });
      document.querySelectorAll('select').forEach((sel, i) => {
        const opts = Array.from(sel.options).map(o => ({ value: o.value, text: o.text.trim() }));
        els.push({ tag: 'SELECT_OPTIONS', selectIndex: i, options: opts });
      });
      return els;
    });
    console.log(`\n===== PAGE: ${route} =====`);
    console.log(JSON.stringify(fields, null, 2));
  }

  await browser.close();
})();
