// Stage 4 QA: screenshots at 1440 and 375, DESIGN.md compliance (type scale, 4px spacing,
// 4.5:1 contrast, 44px targets), every link, the mobile tab bar, every form (empty / invalid /
// valid) and keyboard tab order. Lists every failure; fixes nothing.
// Usage: serve the export on :4300, then `node qa/stage4.mjs <round>`.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright');

const round = process.argv[2] || 's4';
const base = process.env.BASE || 'http://localhost:4300';
const out = `qa/shots/${round}`;
fs.mkdirSync(out, { recursive: true });
const pages = ['/', '/explore/', '/friends/', '/lists/', '/me/', '/restaurant/?id=r_anwars', '/restaurant/?id=c_hms_0', '/post/?id=rt_0', '/user/?id=u_yasa', '/rate/', '/rate/?id=r_papi', '/order/?id=r_anwars', '/recap/', '/welcome/'];
// Type sizes allowed by DESIGN.md. Poster/giant are recap-only; 28 is the wordmark.
const TYPE = new Set([12, 14, 16, 18, 24, 32, 56, 96]);
const failures = [];
const fail = (area, where, what) => failures.push({ area, where, what });
const prefs = { prefs: { zabihaOnly: false, handSlaughterOnly: false, noPork: true, noAlcohol: false, noCrossContamination: false, trust: ['HMS', 'HFSAA', 'otherCertifier', 'team', 'restaurant'], strict: false } };

const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
const newCtx = async (width, seed = true) => {
  const ctx = await b.newContext({ viewport: { width, height: width === 375 ? 812 : 900 }, deviceScaleFactor: 1 });
  if (seed) await ctx.addInitScript((p) => { if (!localStorage.getItem('sufra-web:v1')) localStorage.setItem('sufra-web:v1', JSON.stringify(p)); }, prefs);
  // Map tiles come from a CDN; keep runs offline and fast.
  await ctx.route(/basemaps\.cartocdn\.com|tile\.openstreetmap/, (r) => r.abort());
  return ctx;
};
const watch = (p, sink) => {
  p.on('pageerror', (e) => sink.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text()) && sink.push(m.text()));
};

// In-page audit. Runs against what is visible right now.
function audit(isPhone) {
  const res = { type: [], space: [], contrast: [], tap: [], names: [], alt: [], headings: [] };
  const hex = (c) => c;
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, bl, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r, g, b: bl, a }; };
  const lum = ({ r, g, b }) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = parse(getComputedStyle(e).backgroundColor);
      if (getComputedStyle(e).backgroundImage !== 'none' && e.tagName !== 'BODY') return null; // over an image: skip
      if (c && c.a > 0.9) return c;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && !el.closest('[aria-hidden="true"]') && !el.closest('.sr-only') && !el.closest('.leaflet-container'); };
  const label = (el) => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
  const seen = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const s = getComputedStyle(el);
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (ownText) {
      const fs = parseFloat(s.fontSize);
      const k = `${fs}|${label(el)}`;
      if (!seen.has(k)) { seen.add(k); res.type.push({ fs, text: label(el) }); }
      const fg = parse(s.color), bg = bgOf(el);
      if (fg && bg && !el.closest('button:disabled, [aria-disabled="true"]')) {
        const a = fg.a; const mix = { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
        const L1 = lum(mix), L2 = lum(bg); const cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        const large = fs >= 24 || (fs >= 18.66 && +s.fontWeight >= 700);
        if (cr < (large ? 3 : 4.5)) res.contrast.push({ cr: +cr.toFixed(2), text: label(el), color: s.color });
      }
    }
    for (const prop of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) {
      const v = parseFloat(s[prop]);
      if (v && v % 4 !== 0 && Math.abs(v) > 1) res.space.push({ prop, v, el: `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 3).join('.')}`.slice(0, 70) });
    }
    if (el.matches('a[href], button, input:not([type=file]), textarea, select, [role=button], [role=radio], [role=tab], label:has(input[type=file])')) {
      const r = el.getBoundingClientRect();
      const inText = el.tagName === 'A' && el.parentElement && /^(P|SPAN|LI)$/.test(el.parentElement.tagName) && el.parentElement.textContent.trim().length > el.textContent.trim().length + 10;
      const hit = el.dataset.hit ? +el.dataset.hit : 0;
      if (isPhone && !inText && ((r.height < 43.5 && hit < 44) || r.width < 43.5)) res.tap.push({ w: Math.round(r.width), h: Math.round(r.height), el: label(el) });
      const name = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent.trim() || el.getAttribute('title') || el.querySelector('img[alt]')?.alt || (el.labels && el.labels[0]?.textContent.trim()) || el.closest('label')?.textContent.trim();
      if (!name) res.names.push(el.outerHTML.slice(0, 100));
    }
    if (el.tagName === 'IMG' && !el.hasAttribute('alt')) res.alt.push(el.src.slice(0, 80));
  }
  let last = 0;
  for (const h of document.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    if (!visible(h)) continue;
    const n = +h.tagName[1];
    if (last && n > last + 1) res.headings.push(`h${last} → h${n} "${label(h)}"`);
    last = n;
  }
  if (!document.querySelector('h1')) res.headings.push('no h1 on the page');
  return res;
}

// 1. Screenshots + DESIGN.md audit at both widths.
const links = new Map();
for (const width of [1440, 375]) {
  const ctx = await newCtx(width);
  const p = await ctx.newPage();
  const errs = []; watch(p, errs);
  for (const path of pages) {
    errs.length = 0;
    await p.goto(base + path);
    await p.waitForTimeout(700);
    const name = `${width}_${path.replace(/[/?=]+/g, '_').replace(/^_|_$/g, '') || 'feed'}`;
    await p.screenshot({ path: `${out}/${name}.png`, fullPage: false });
    const where = `${width} ${path}`;
    const a = await p.evaluate(audit, width === 375);
    const offType = [...new Set(a.type.filter((t) => !TYPE.has(t.fs) && !(t.fs === 28 && /sufra/.test(t.text)) && !(t.fs === 19 && /سفرة/.test(t.text))).map((t) => `${t.fs}px "${t.text}"`))];
    if (offType.length) fail('type', where, `${offType.length} text sizes off the 12/14/16/18/24/32 scale: ${offType.slice(0, 6).join('; ')}`);
    if (a.space.length) fail('spacing', where, `${a.space.length} values off the 4px grid: ${[...new Set(a.space.map((s) => `${s.prop} ${s.v}px on ${s.el}`))].slice(0, 4).join('; ')}`);
    if (a.contrast.length) fail('contrast', where, a.contrast.slice(0, 5).map((c) => `${c.cr}:1 "${c.text}"`).join('; '));
    if (a.tap.length) fail('tap size', where, `${a.tap.length} targets under 44px: ${[...new Set(a.tap.map((t) => `${t.w}×${t.h} "${t.el}"`))].slice(0, 6).join('; ')}`);
    if (a.names.length) fail('a11y name', where, a.names.slice(0, 3).join(' | '));
    if (a.alt.length) fail('img alt', where, a.alt.join(' | '));
    if (a.headings.length) fail('headings', where, a.headings.join('; '));
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 0) fail('overflow', where, `page scrolls sideways by ${over}px`);
    if (errs.length) fail('console', where, errs.slice(0, 2).join(' | '));
    for (const h of await p.$$eval('a[href]', (as) => as.map((x) => ({ href: x.getAttribute('href'), target: x.target, rel: x.rel, text: (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 30) })))) {
      if (!links.has(h.href)) links.set(h.href, { ...h, from: path });
    }
  }
  await ctx.close();
}

// 2. Every link.
{
  const ctx = await newCtx(1440);
  const p = await ctx.newPage();
  const errs = []; watch(p, errs);
  let internal = 0, external = 0;
  for (const [href, l] of links) {
    if (/^https?:/.test(href)) {
      external++;
      if (l.target !== '_blank' || !/noreferrer|noopener/.test(l.rel)) fail('link', href, `external link from ${l.from} doesn't open safely in a new tab`);
      continue;
    }
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
    internal++;
    errs.length = 0;
    const r = await p.goto(new URL(href, base + l.from).toString());
    await p.waitForTimeout(400);
    const notFound = await p.getByText(/could not be found|404/i).count();
    const empty = await p.evaluate(() => (document.querySelector('main')?.innerText || '').trim().length < 20);
    if (!r || r.status() >= 400 || notFound || empty || errs.length) fail('link', href, `from ${l.from}: status ${r?.status()}${notFound ? ', 404 page' : ''}${empty ? ', empty page' : ''}${errs.length ? ', ' + errs[0] : ''}`);
  }
  console.log(`links checked: ${internal} internal, ${external} external`);
  await ctx.close();
}

// 3. Mobile tab bar.
{
  const ctx = await newCtx(375);
  const p = await ctx.newPage();
  await p.goto(base + '/');
  const bar = p.locator('nav[aria-label="Main"]:visible');
  for (const [label, url] of [['Explore', /\/explore\/$/], ['Lists', /\/lists\/$/], ['You', /\/me\/$/], ['Feed', /:\d+\/$/]]) {
    await bar.getByRole('link', { name: label, exact: true }).click();
    await p.waitForURL(url).catch(() => fail('mobile nav', label, `tab didn't go to ${url}`));
    const cur = await bar.locator('[aria-current="page"]').textContent().catch(() => '');
    if (!cur?.includes(label)) fail('mobile nav', label, `current tab not marked (aria-current on "${cur}")`);
  }
  await bar.getByRole('link', { name: 'Rate a place' }).click();
  await p.waitForURL(/rate/).catch(() => fail('mobile nav', 'Rate', 'centre button did not open rate'));
  // Immersive screens hide the bar, so each needs its own way back.
  for (const path of ['/restaurant/?id=r_anwars', '/post/?id=rt_0', '/order/?id=r_anwars', '/rate/', '/recap/']) {
    await p.goto(base + path);
    await p.waitForTimeout(400);
    const back = await p.getByRole('button', { name: /back|close/i }).or(p.getByRole('link', { name: /back|close/i })).count();
    if (!back) fail('mobile nav', path, 'no Back or Close control on a screen without the tab bar');
  }
  await ctx.close();
}

// 4. Forms: empty, invalid, valid.
{
  const ctx = await newCtx(375);
  const p = await ctx.newPage();
  const errs = []; watch(p, errs);
  const shot = (n) => p.screenshot({ path: `${out}/form_${n}.png` });

  // Explore search.
  await p.goto(base + '/explore/');
  const search = p.getByPlaceholder(/Search a dish/);
  await search.fill('');
  if (!(await p.locator('main a[href*="restaurant"]').count())) fail('form', 'explore search (empty)', 'no places listed with an empty search');
  await search.fill('zzqxv');
  await p.waitForTimeout(300);
  await shot('explore_nomatch');
  if (await p.locator('main a[href*="restaurant"]').count()) fail('form', 'explore search (no match)', 'still lists places for nonsense query');
  if (!(await p.getByText(/no |nothing|try /i).count())) fail('form', 'explore search (no match)', 'no empty-state message');
  await search.fill('birria');
  await p.waitForTimeout(300);
  if (!(await p.getByText("Fatima's Grill").count())) fail('form', 'explore search (valid)', 'birria did not find Fatima’s Grill');

  // Rate: pick place.
  await p.goto(base + '/rate/');
  await p.getByPlaceholder('Restaurant, cuisine or dish').fill('zzqxv');
  await p.waitForTimeout(200);
  await shot('rate_nomatch');
  if (!(await p.getByText(/no |nothing|try /i).count())) fail('form', 'rate search (no match)', 'blank list, no empty-state message');
  await p.getByPlaceholder('Restaurant, cuisine or dish').fill('banadir');
  await p.getByRole('button', { name: /Banadir/ }).first().click();
  // Empty: no score.
  const post = p.getByRole('button', { name: /^(Pick a score|Post to your friends|Update)$/ });
  if (!(await post.isDisabled())) fail('form', 'rate (empty)', 'can post with no score');
  await shot('rate_empty');
  // Invalid: whitespace-only notes and an oversized note.
  await p.getByRole('radio', { name: '4 out of 5' }).click();
  await p.getByPlaceholder(/What should they order/).fill('   ');
  const long = 'x'.repeat(5000);
  await p.locator('input').nth(0).fill(long);
  const kept = (await p.locator('input').nth(0).inputValue()).length;
  if (kept >= 5000) fail('form', 'rate (invalid)', 'dish field accepts 5,000 characters, no length limit');
  await p.locator('input').nth(0).fill('Chicken plate');
  await post.click();
  await p.waitForTimeout(600);
  await shot('rate_valid');
  if (/\/rate/.test(p.url())) fail('form', 'rate (valid)', 'still on rate after posting');

  // Comment.
  await p.goto(base + '/post/?id=rt_0');
  const box = p.getByPlaceholder('Add a comment');
  const send = p.getByRole('button', { name: 'Send' });
  if (!(await send.isDisabled())) fail('form', 'comment (empty)', 'Send enabled with no text');
  await box.fill('    ');
  if (!(await send.isDisabled())) fail('form', 'comment (whitespace)', 'Send enabled with only spaces');
  await box.fill('Going Friday, who’s in?');
  await send.click();
  await p.waitForTimeout(300);
  if (!(await p.getByText('Going Friday, who’s in?').count())) fail('form', 'comment (valid)', 'comment did not appear');
  if (await box.inputValue()) fail('form', 'comment (valid)', 'field not cleared after sending');
  await shot('comment_valid');

  // Order note + checkout with an empty cart.
  await p.goto(base + '/order/?id=r_anwars');
  await p.waitForTimeout(300);
  if (await p.getByRole('button', { name: /Place order/ }).count()) fail('form', 'order (empty)', 'Place order offered with an empty cart');
  await shot('order_empty');

  if (errs.length) fail('console', 'forms', errs.slice(0, 2).join(' | '));
  await ctx.close();
}

// 5. Keyboard tab order.
for (const width of [1440, 375]) {
  const ctx = await newCtx(width);
  const p = await ctx.newPage();
  for (const path of ['/', '/restaurant/?id=r_anwars', '/rate/?id=r_papi']) {
    await p.goto(base + path);
    await p.waitForTimeout(500);
    const stops = [];
    for (let i = 0; i < 30; i++) {
      await p.keyboard.press('Tab');
      const s = await p.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const lab = el.closest('label'); const labRing = lab && getComputedStyle(lab).outlineStyle !== 'none' && parseFloat(getComputedStyle(lab).outlineWidth) > 0;
        const ring = labRing || (/(INPUT|TEXTAREA)/.test(el.tagName) && el.type !== 'file' && cs.borderColor.replace(/\s/g,'') === 'rgb(122,46,29)') || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none' || !!el.closest(':focus-within')?.matches('label') && getComputedStyle(el.closest('label')).boxShadow !== 'none';
        const hidden = r.width === 0 || r.height === 0 || cs.visibility === 'hidden';
        const covered = (() => { const x = r.left + r.width / 2, y = r.top + r.height / 2; if (y < 0 || y > innerHeight) return false; const top = document.elementFromPoint(x, y); return top && top !== el && !el.contains(top) && !top.contains(el); })();
        return { name: (el.getAttribute('aria-label') || el.textContent || el.placeholder || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 28), ring, hidden, covered, y: Math.round(r.top) };
      });
      if (!s) break;
      stops.push(s);
    }
    const where = `${width} ${path}`;
    if (!stops.length) { fail('keyboard', where, 'Tab reaches nothing'); continue; }
    if (!/skip/i.test(stops[0].name)) fail('keyboard', where, `first Tab stop is "${stops[0].name}", no skip-to-content link`);
    const noRing = [...new Set(stops.filter((s) => !s.ring).map((s) => s.name))];
    if (noRing.length) fail('keyboard', where, `no visible focus ring on: ${noRing.slice(0, 5).join(', ')}`);
    const hid = stops.filter((s) => s.hidden).map((s) => s.name);
    if (hid.length) fail('keyboard', where, `focus lands on hidden elements: ${hid.slice(0, 4).join(', ')}`);
    const cov = [...new Set(stops.filter((s) => s.covered).map((s) => s.name))];
    if (cov.length) fail('keyboard', where, `focused element hidden under another layer (e.g. the tab bar): ${cov.slice(0, 4).join(', ')}`);
    fs.writeFileSync(`${out}/taborder_${width}_${path.replace(/[/?=]+/g, '_')}.txt`, stops.map((s, i) => `${i + 1}. ${s.name}${s.ring ? '' : '  [no ring]'}${s.covered ? '  [covered]' : ''}`).join('\n'));
  }
  // Escape closes nothing modal? Check the rate sheet closes with Escape.
  await p.goto(base + '/');
  await p.waitForTimeout(600); // let React hydrate so the link is a client-side move
  await p.getByRole('link', { name: 'Rate a place' }).filter({ visible: true }).first().click();
  await p.waitForURL(/rate/);
  await p.waitForTimeout(600);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  if (/\/rate/.test(p.url())) fail('keyboard', `${width} /rate/`, 'Escape does not close the rate sheet');
  await ctx.close();
}

await b.close();
fs.writeFileSync(`${out}/failures.json`, JSON.stringify(failures, null, 2));
const byArea = {};
for (const f of failures) (byArea[f.area] ||= []).push(f);
for (const [area, list] of Object.entries(byArea)) {
  console.log(`\n## ${area} (${list.length})`);
  for (const f of list) console.log(`- [${f.where}] ${f.what}`);
}
console.log(`\nTOTAL FAILURES: ${failures.length}`);
