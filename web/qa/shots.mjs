// Playwright QA: screenshots every screen at 375 (phone) and 1440 (desktop), and logs page
// errors and horizontal overflow. Usage: serve the export on :4300, then `node qa/shots.mjs <round>`.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright');

const round = process.argv[2] || 'r1';
const base = process.env.BASE || 'http://localhost:4300';
const pages = ['/welcome/', '/order/?id=r_anwars', '/', '/explore/', '/lists/', '/me/', '/restaurant/?id=r_anwars', '/restaurant/?id=c_hms_0', '/post/?id=rt_0', '/user/?id=u_yasa', '/rate/?id=r_papi', '/recap/'];
const out = `qa/shots/${round}`;
fs.mkdirSync(out, { recursive: true });

const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
const report = [];
for (const width of [375, 1440]) {
  const ctx = await b.newContext({ viewport: { width, height: width === 375 ? 812 : 900 }, deviceScaleFactor: 1 });
  // Seed a saved halal standard so the first-open questionnaire doesn't redirect every page.
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('sufra-web:v1')) localStorage.setItem('sufra-web:v1', JSON.stringify({ prefs: { zabihaOnly: false, handSlaughterOnly: false, noPork: true, noAlcohol: false, noCrossContamination: false, trust: ['HMS', 'HFSAA', 'otherCertifier', 'team', 'restaurant'], strict: false } }));
  });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  for (const path of pages) {
    errors.length = 0;
    await p.goto(base + path);
    await p.waitForTimeout(900);
    const name = `${width}_${path.replace(/[/?=]+/g, '_').replace(/^_|_$/g, '') || 'feed'}`;
    await p.screenshot({ path: `${out}/${name}.png` });
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    report.push({ name, overflow, errors: [...errors] });
  }
  await ctx.close();
}
await b.close();
for (const r of report) console.log(r.name.padEnd(40), r.overflow > 0 ? `OVERFLOW ${r.overflow}px` : 'ok', r.errors.length ? r.errors.slice(0, 2).join(' | ') : '');
