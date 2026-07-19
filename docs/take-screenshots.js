const http = require('http');
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const SCREENSHOT_DIR = path.join(__dirname, '..', 'docs', 'screenshots');

async function checkServer(url) {
  return new Promise((resolve) => {
    http.get(url, (res) => {
      resolve(res.statusCode === 200);
    }).on('error', () => resolve(false));
  });
}

async function takeScreenshots() {
  // Ensure servers are running
  const frontendOk = await checkServer('http://localhost:5173/');
  const backendOk = await checkServer('http://localhost:8000/api/dashboard');

  if (!frontendOk || !backendOk) {
    console.error('Servers not running. Start backend on 8000 and frontend on 5173');
    process.exit(1);
  }

  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  // Try playwright first, then puppeteer
  let browser, chromium;
  try {
    ({ chromium } = require('playwright'));
    browser = await chromium.launch({ headless: true });
    console.log('Using Playwright');
  } catch {
    try {
      const puppeteer = require('puppeteer');
      browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
      console.log('Using Puppeteer');
    } catch {
      console.error('Install playwright or puppeteer: npm i -g playwright');
      process.exit(1);
    }
  }

  const isPlaywright = !!chromium;

  const pages = [
    { name: 'dashboard-empty', url: 'http://localhost:5173/', wait: 2000 },
    { name: 'upload', url: 'http://localhost:5173/upload', wait: 1500 },
  ];

  for (const p of pages) {
    const page = isPlaywright ? await browser.newPage() : await browser.newPage();
    await page.setViewportSize?.({ width: 1440, height: 900 }) || await page.setViewport({ width: 1440, height: 900 });
    await page.goto(p.url, { waitUntil: 'networkidle' });
    await new Promise(r => setTimeout(r, p.wait));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${p.name}.png`), fullPage: false });
    console.log(`Screenshot: ${p.name}.png`);
    await page.close();
  }

  // Create sample audit to get populated screenshots
  const samplePage = isPlaywright ? await browser.newPage() : await browser.newPage();
  await samplePage.setViewportSize?.({ width: 1440, height: 900 }) || await samplePage.setViewport({ width: 1440, height: 900 });
  await samplePage.goto('http://localhost:5173/upload', { waitUntil: 'networkidle' });
  await new Promise(r => setTimeout(r, 1000));

  // Click "Try Sample Data"
  const sampleBtn = isPlaywright
    ? await samplePage.getByText('Try Sample Data')
    : await samplePage.waitForXPath("//button[contains(., 'Try Sample Data')]");

  if (sampleBtn) {
    await sampleBtn.click();
    await new Promise(r => setTimeout(r, 3000));
    await samplePage.screenshot({ path: path.join(SCREENSHOT_DIR, 'audit-detail.png'), fullPage: false });
    console.log('Screenshot: audit-detail.png');

    // Scroll down for findings
    await samplePage.evaluate(() => window.scrollBy(0, 600));
    await new Promise(r => setTimeout(r, 500));
    await samplePage.screenshot({ path: path.join(SCREENSHOT_DIR, 'findings.png'), fullPage: false });
    console.log('Screenshot: findings.png');
  }

  // Go to dashboard now that we have data
  await samplePage.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await new Promise(r => setTimeout(r, 2000));
  await samplePage.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard.png'), fullPage: false });
  console.log('Screenshot: dashboard.png');

  // Scroll dashboard
  await samplePage.evaluate(() => window.scrollBy(0, 600));
  await new Promise(r => setTimeout(r, 500));
  await samplePage.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-charts.png'), fullPage: false });
  console.log('Screenshot: dashboard-charts.png');

  // History page
  await samplePage.goto('http://localhost:5173/history', { waitUntil: 'networkidle' });
  await new Promise(r => setTimeout(r, 1500));
  await samplePage.screenshot({ path: path.join(SCREENSHOT_DIR, 'history.png'), fullPage: false });
  console.log('Screenshot: history.png');

  // Config viewer - go back to audit detail and click config tab
  await samplePage.goto('http://localhost:5173/audit/1', { waitUntil: 'networkidle' });
  await new Promise(r => setTimeout(r, 2000));
  const configTab = isPlaywright
    ? await samplePage.getByText('Configuration Files')
    : await samplePage.waitForXPath("//button[contains(., 'Configuration Files')]");
  if (configTab) {
    await configTab.click();
    await new Promise(r => setTimeout(r, 1500));
    await samplePage.screenshot({ path: path.join(SCREENSHOT_DIR, 'config-viewer.png'), fullPage: false });
    console.log('Screenshot: config-viewer.png');
  }

  await browser.close();
  console.log('All screenshots saved to docs/screenshots/');
}

takeScreenshots().catch(err => {
  console.error(err);
  process.exit(1);
});
