// Capture the four submission screenshots from the running local site.
// Usage: NODE_PATH=/tmp/node_modules node scripts/shoot.mjs
import { createRequire } from 'node:module';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const root = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch({
  executablePath: '/root/.cache/ms-playwright/chromium-1208/chrome-linux64/chrome',
  args: ['--no-sandbox'],
  headless: true,
});

const shots = [
  { file: 'screenshots/1-overview.jpg', url: 'http://localhost:8137/#/overview', w: 1280, h: 800 },
  { file: 'screenshots/2-budgets.jpg', url: 'http://localhost:8137/#/budgets', w: 1280, h: 800 },
  { file: 'screenshots/3-planning.jpg', url: 'http://localhost:8137/#/planning', w: 1280, h: 800 },
  { file: 'screenshots/4-overview-phone.jpg', url: 'http://localhost:8137/#/overview', w: 390, h: 844 },
];

try {
  for (const shot of shots) {
    const context = await browser.newContext({ viewport: { width: shot.w, height: shot.h }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.goto(shot.url, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const path = join(root, shot.file);
    await page.screenshot({ path, type: 'jpeg', quality: 88, fullPage: false });
    console.log(`${shot.file}: ${statSync(path).size} bytes (${shot.w}x${shot.h})`);
    await context.close();
  }
} finally {
  await browser.close();
}
