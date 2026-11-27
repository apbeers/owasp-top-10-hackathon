// Runs Google Lighthouse (performance, accessibility, best practices) against
// the main pages, on both mobile and desktop settings, and fails if any score
// is below the minimum (default 100).
//
// Run with:  npm run lighthouse            (or: MIN_SCORE=95 npm run lighthouse)
// Full HTML reports are saved in .lighthouse/
import fs from 'node:fs';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { chromium } from 'playwright';
import { startServer } from './server.mjs';

const MIN = Number(process.env.MIN_SCORE || 100);
const PAGES = [
  ['home', ''],
  ['challenges', '#/hq'],
  ['help', '#/help/a05-sqli-login'],
  ['product', '#/product/2'],
  ['search', '#/search?q=chips'],
  ['login', '#/login'],
  ['cart', '#/cart'],
  ['staff-door', '#/staff'],
  ['contact', '#/contact'],
  ['staff-notes', 'staff-notes.html'],
];
const CATEGORIES = ['performance', 'accessibility', 'best-practices'];

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const chrome = await chromeLauncher.launch({
  chromePath: process.env.CHROME_PATH || chromium.executablePath(),
  chromeFlags: ['--headless=new', '--no-sandbox'],
});
fs.mkdirSync('.lighthouse', { recursive: true });

let failed = false;
try {
  for (const formFactor of ['mobile', 'desktop']) {
    console.log(`\n== ${formFactor} ==`);
    for (const [name, path] of PAGES) {
      const url = path.endsWith('.html') ? base + path : base + path;
      const config = formFactor === 'desktop'
        ? (await import('lighthouse/core/config/desktop-config.js')).default
        : undefined;
      const result = await lighthouse(url, {
        port: chrome.port, output: 'html', logLevel: 'error', onlyCategories: CATEGORIES,
      }, config);
      fs.writeFileSync(`.lighthouse/${formFactor}-${name}.html`, result.report);
      const { categories, audits } = result.lhr;
      const scores = CATEGORIES.map(c => Math.round(categories[c].score * 100));
      const ok = scores.every(s => s >= MIN);
      if (!ok) failed = true;
      console.log(`${ok ? '✔' : '✖'} ${name.padEnd(12)} ${CATEGORIES.map((c, i) => `${c}=${scores[i]}`).join('  ')}`);
      if (!ok) {
        for (const c of CATEGORIES) {
          for (const ref of categories[c].auditRefs) {
            const a = audits[ref.id];
            if (ref.weight > 0 && a.score !== null && a.score < 1) {
              console.log(`    ${c}: ${a.title} ${a.displayValue ? `(${a.displayValue})` : ''}`);
            }
          }
        }
      }
    }
  }
} finally {
  await chrome.kill();
  server.close();
}
console.log(failed ? `\nSome pages scored below ${MIN}. Reports are in .lighthouse/` : `\nAll pages scored ${MIN}+.`);
process.exit(failed ? 1 : 0);
