'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5173';
const CHROME_PATH = 'C:/Users/Rudra/AppData/Local/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-win64/chrome-headless-shell.exe';
const VIDEO_DIR = path.join(__dirname, 'screenshots');
const OUTPUT_NAME = 'demo-RepoPilotAI.webm';
const TARGET_MODULE = 'pkg.math_utils';

async function injectCursor(page) {
  await page.evaluate(() => {
    if (document.getElementById('demo-cursor')) return;
    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    cursor.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 3L19 12L12 13L9 20L5 3Z" fill="white" stroke="black" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`;
    cursor.style.cssText = `position: fixed; z-index: 999999; pointer-events: none; width: 24px; height: 24px; transition: left 0.1s, top 0.1s; filter: drop-shadow(1px 1px 2px rgba(0,0,0,0.3)); left: 0px; top: 0px;`;
    document.body.appendChild(cursor);
    document.addEventListener('mousemove', (e) => { cursor.style.left = e.clientX + 'px'; cursor.style.top = e.clientY + 'px'; });
  });
}

async function injectSubtitleBar(page) {
  await page.evaluate(() => {
    if (document.getElementById('demo-subtitle')) return;
    const bar = document.createElement('div');
    bar.id = 'demo-subtitle';
    bar.style.cssText = `position: fixed; bottom: 0; left: 0; right: 0; z-index: 999998; text-align: center; padding: 12px 24px; background: rgba(0, 0, 0, 0.75); color: white; font-family: -apple-system, "Segoe UI", sans-serif; font-size: 16px; font-weight: 500; letter-spacing: 0.3px; transition: opacity 0.3s; pointer-events: none;`;
    bar.textContent = '';
    bar.style.opacity = '0';
    document.body.appendChild(bar);
  });
}

async function showSubtitle(page, text) {
  await page.evaluate((t) => {
    const bar = document.getElementById('demo-subtitle');
    if (!bar) return;
    if (t) { bar.textContent = t; bar.style.opacity = '1'; } else { bar.style.opacity = '0'; }
  }, text);
  if (text) await page.waitForTimeout(800);
}

async function ensureVisible(page, locator, label) {
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) {
    console.error(`REHEARSAL FAIL: "${label}" not found - ${typeof locator === 'string' ? locator : '(locator)'}`);
    return false;
  }
  console.log(`REHEARSAL OK: "${label}"`);
  return true;
}

async function moveAndClick(page, locator, label, opts = {}) {
  const { postClickDelay = 800, ...clickOpts } = opts;
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) { console.error(`WARNING: moveAndClick skipped - "${label}" not visible`); return false; }
  try {
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const box = await el.boundingBox();
    if (box) { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 }); await page.waitForTimeout(400); }
    await el.click(clickOpts);
  } catch (e) { console.error(`WARNING: moveAndClick failed on "${label}": ${e.message}`); return false; }
  await page.waitForTimeout(postClickDelay);
  return true;
}

async function typeSlowly(page, locator, text, label, charDelay = 35) {
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) { console.error(`WARNING: typeSlowly skipped - "${label}" not visible`); return false; }
  await moveAndClick(page, el, label);
  await el.fill('');
  await el.pressSequentially(text, { delay: charDelay });
  await page.waitForTimeout(500);
  return true;
}

async function panElements(page, selector, maxCount = 6) {
  const elements = await page.locator(selector).all();
  for (let i = 0; i < Math.min(elements.length, maxCount); i++) {
    try {
      const box = await elements[i].boundingBox();
      if (box && box.y < 700) { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 }); await page.waitForTimeout(600); }
    } catch (e) { console.warn(`WARNING: panElements skipped element ${i}: ${e.message}`); }
  }
}

async function gotoRobust(page, url, label) {
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1200);
      return true;
    } catch (e) {
      lastErr = e;
      console.warn(`Navigation attempt ${attempt} to "${label}" failed: ${e.message}`);
      await page.waitForTimeout(1500);
    }
  }
  console.error(`ERROR: Could not navigate to "${label}" after 3 attempts: ${lastErr.message}`);
  return false;
}

async function waitForAnalysisDone(page) {
  await page.waitForTimeout(5000);
}

async function waitForInsightsDone(page) {
  await page.waitForTimeout(5000);
}

async function waitForReportDone(page) {
  await page.waitForTimeout(8000);
}

(async () => {
  const REHEARSAL = process.argv.includes('--rehearse');
  const browser = await chromium.launch({ headless: true, executablePath: CHROME_PATH });

  if (REHEARSAL) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const steps = [
      { label: 'Overview - Load sample', selector: 'button:has-text("Load sample")', route: '/overview' },
      { label: 'Nav - Analyze', selector: 'nav a:has-text("Analyze")', route: '/overview' },
      { label: 'Analyze - Use sample repo', selector: 'button:has-text("Use sample repo")', route: '/analyze' },
      { label: 'Analyze - path input', selector: '#repo-path-input', route: '/analyze' },
      { label: 'Analyze - Run AST analysis', selector: 'button:has-text("Run AST analysis")', route: '/analyze' },
      { label: 'Analyze - Open impact graph', selector: 'button:has-text("Open impact graph")', route: '/analyze' },
      { label: 'Impact - module select', selector: '#impact-module-select', route: '/impact' },
      { label: 'Impact - Recompute', selector: 'button:has-text("Recompute")', route: '/impact' },
      { label: 'Risk - module select', selector: '#risk-module-select', route: '/risk' },
      { label: 'Risk - toggle switch', selector: 'button[role="switch"]', route: '/risk' },
      { label: 'Risk - Recalculate risk', selector: 'button:has-text("Recalculate risk")', route: '/risk' },
      { label: 'Tests - module select', selector: '#tests-module-select', route: '/tests' },
      { label: 'Tests - Refresh plan', selector: 'button:has-text("Refresh plan")', route: '/tests' },
      { label: 'Reports - module select', selector: '#report-module-select', route: '/reports' },
      { label: 'Reports - Generate report', selector: 'button:has-text("Generate report")', route: '/reports' },
    ];
    let allOk = true;
    for (const step of steps) {
      await gotoRobust(page, `${BASE_URL}${step.route}`, step.route);
      await page.waitForTimeout(500);
      if (!(await ensureVisible(page, step.selector, step.label))) allOk = false;
    }
    if (!allOk) { console.error('REHEARSAL FAILED'); process.exit(1); }
    console.log('REHEARSAL PASSED - all selectors verified');
    await browser.close();
    return;
  }

  fs.mkdirSync(VIDEO_DIR, { recursive: true });
  const context = await browser.newContext({
    recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 720 } },
    viewport: { width: 1280, height: 720 },
  });
  const page = await context.newPage();

  const step = async (name, fn) => {
    await showSubtitle(page, name);
    try { await fn(); } catch (e) { console.error(`STEP ERROR "${name}": ${e.message}`); }
    await showSubtitle(page, '');
  };

  try {
    await injectCursor(page);
    await injectSubtitleBar(page);

    await step('Step 1 - Overview dashboard', async () => {
      await gotoRobust(page, `${BASE_URL}/overview`, 'Overview');
      await injectCursor(page);
      await injectSubtitleBar(page);
      await page.waitForTimeout(1500);
      await panElements(page, 'button:has-text("Load sample")', 2);
      await moveAndClick(page, 'button:has-text("Load sample")', 'Load sample');
      await page.waitForTimeout(2500);
    });

    await step('Step 2 - Analyze repository', async () => {
      await gotoRobust(page, `${BASE_URL}/analyze`, 'Analyze');
      await injectCursor(page);
      await injectSubtitleBar(page);
      await page.waitForTimeout(1000);
      await moveAndClick(page, 'button:has-text("Use sample repo")', 'Use sample repo');
      await page.waitForTimeout(500);
      await moveAndClick(page, '#repo-path-input', 'Repository path input');
      await page.waitForTimeout(300);
      await moveAndClick(page, 'button:has-text("Run AST analysis")', 'Run AST analysis');
      await waitForAnalysisDone(page);
      await panElements(page, 'button:has-text("Open impact graph")', 1);
      await moveAndClick(page, 'button:has-text("Open impact graph")', 'Open impact graph');
      await page.waitForTimeout(1500);
    });

    await step('Step 3 - Impact graph', async () => {
      await gotoRobust(page, `${BASE_URL}/impact`, 'Impact');
      await injectCursor(page);
      await injectSubtitleBar(page);
      await page.waitForTimeout(1000);
      await moveAndClick(page, '#impact-module-select', 'Module select');
      await page.waitForTimeout(500);
      await page.selectOption('#impact-module-select', { value: TARGET_MODULE });
      await page.waitForTimeout(800);
      await moveAndClick(page, 'button:has-text("Recompute")', 'Recompute impact');
      await waitForInsightsDone(page);
      await page.waitForTimeout(1500);
    });

    await step('Step 4 - Risk intelligence', async () => {
      await gotoRobust(page, `${BASE_URL}/risk`, 'Risk');
      await injectCursor(page);
      await injectSubtitleBar(page);
      await page.waitForTimeout(1000);
      await moveAndClick(page, '#risk-module-select', 'Module select');
      await page.waitForTimeout(500);
      await page.selectOption('#risk-module-select', { value: TARGET_MODULE });
      await page.waitForTimeout(800);
      await moveAndClick(page, 'button[role="switch"]', 'Related tests toggle');
      await page.waitForTimeout(500);
      await moveAndClick(page, 'button:has-text("Recalculate risk")', 'Recalculate risk');
      await waitForInsightsDone(page);
      await page.waitForTimeout(1500);
    });

    await step('Step 5 - Test planner', async () => {
      await gotoRobust(page, `${BASE_URL}/tests`, 'Tests');
      await injectCursor(page);
      await injectSubtitleBar(page);
      await page.waitForTimeout(1000);
      await moveAndClick(page, '#tests-module-select', 'Module select');
      await page.waitForTimeout(500);
      await page.selectOption('#tests-module-select', { value: TARGET_MODULE });
      await page.waitForTimeout(800);
      await moveAndClick(page, 'button:has-text("Refresh plan")', 'Refresh plan');
      await waitForInsightsDone(page);
      await page.waitForTimeout(1500);
    });

    await step('Step 6 - Report generation', async () => {
      await gotoRobust(page, `${BASE_URL}/reports`, 'Reports');
      await injectCursor(page);
      await injectSubtitleBar(page);
      await page.waitForTimeout(1000);
      await moveAndClick(page, '#report-module-select', 'Module select');
      await page.waitForTimeout(500);
      await page.selectOption('#report-module-select', { value: TARGET_MODULE });
      await page.waitForTimeout(800);
      await moveAndClick(page, 'button:has-text("Generate report")', 'Generate report');
      await waitForReportDone(page);
      await page.waitForTimeout(1500);
    });

    await showSubtitle(page, 'RepoPilot AI - complete demo');
    await page.waitForTimeout(3000);

  } catch (err) {
    console.error('DEMO ERROR:', err.message);
  } finally {
    await context.close();
    const video = page.video();
    if (video) {
      const src = await video.path();
      const dest = path.join(VIDEO_DIR, OUTPUT_NAME);
      try { fs.copyFileSync(src, dest); console.log('Video saved:', dest); } catch (e) { console.error('ERROR copying video:', e.message); }
    }
    await browser.close();
  }
})();
