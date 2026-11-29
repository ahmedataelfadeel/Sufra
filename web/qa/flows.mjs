// Playwright flow checks: search, map, like, rate a place, recap navigation.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright');
const base = process.env.BASE || 'http://localhost:4300';
const out = process.argv[2] || 'qa/shots/flows';
require('node:fs').mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 375, height: 812 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
const check = (name, ok) => console.log(ok ? 'PASS' : 'FAIL', name);

// First open: redirected to the halal-standard questionnaire.
await p.goto(base + '/');
await p.waitForURL(/welcome/);
check('first open shows questionnaire', true);
await p.getByRole('button', { name: 'Set my standard' }).click();
await p.getByRole('radio', { name: /Zabiha only/ }).click();
await p.getByRole('button', { name: 'Next' }).click();
await p.getByRole('radio', { name: /Skip places that serve pork/ }).click();
await p.getByRole('radio', { name: /Skip places that serve alcohol/ }).click();
await p.getByRole('button', { name: 'Next' }).click();
await p.getByRole('radio', { name: /Not a dealbreaker/ }).click();
await p.getByRole('button', { name: 'Next' }).click();
await p.screenshot({ path: `${out}/welcome-trust.png` });
await p.getByRole('button', { name: 'Next' }).click();
await p.screenshot({ path: `${out}/welcome-last.png` });
await p.getByRole('button', { name: 'Show me places' }).click();
await p.waitForURL((u) => !u.pathname.includes('welcome'));
check('standard saved', !!(await p.evaluate(() => JSON.parse(localStorage.getItem('sufra-web:v1') || '{}').prefs?.zabihaOnly)));
await p.goto(base + '/explore/');
check('explore is tailored', await p.getByText('fit your halal standard').isVisible());
await p.screenshot({ path: `${out}/explore-tailored.png` });

// Order: add items, check out, place a demo order.
await p.goto(base + '/restaurant/?id=r_anwars');
await p.screenshot({ path: `${out}/restaurant-standard.png` });
await p.getByRole('link', { name: 'Order' }).click();
await p.waitForURL(/order/);
await p.getByRole('button', { name: /^Add / }).first().click();
await p.getByRole('button', { name: /^Add another/ }).first().click();
await p.getByRole('button', { name: 'Add Soft drink' }).click();
check('cart counts 3 items', await p.getByText('View cart · 3 items').isVisible());
await p.screenshot({ path: `${out}/order-menu.png` });
await p.getByText('View cart · 3 items').click();
await p.screenshot({ path: `${out}/order-checkout.png` });
await p.getByRole('button', { name: /Place order/ }).click();
check('order placed', await p.getByText('Order placed').isVisible());
await p.screenshot({ path: `${out}/order-placed.png` });

await p.goto(base + '/explore/');
await p.getByPlaceholder('Search a dish').fill('birria');
await p.waitForTimeout(300);
check('search birria finds Fatima’s Grill', await p.getByText("Fatima's Grill").first().isVisible());
await p.getByRole('button', { name: 'Map' }).click();
await p.waitForTimeout(1500);
check('map renders', (await p.locator('.leaflet-container').count()) === 1);
await p.screenshot({ path: `${out}/map.png` });

await p.goto(base + '/');
const like = p.getByRole('button', { name: 'Like' }).first();
const before = await like.getAttribute('aria-pressed');
await like.click();
check('like toggles', (await like.getAttribute('aria-pressed')) !== before);

await p.goto(base + '/restaurant/?id=r_banadir');
await p.getByRole('link', { name: 'Rate', exact: true }).click();
await p.waitForURL(/rate/);
await p.getByRole('radio', { name: '4.5 out of 5' }).click();
await p.getByPlaceholder('What should they order?').fill('Goat and rice, then tea.');
await p.getByRole('button', { name: 'Post to your friends' }).click();
await p.waitForURL(/restaurant/);
await p.waitForTimeout(600);
check('rating shows on the place', await p.getByRole('link', { name: 'Rate again' }).isVisible());
await p.screenshot({ path: `${out}/rated.png` });

await p.goto(base + '/recap/');
await p.mouse.click(300, 400);
await p.waitForTimeout(400);
check('recap advances on tap', await p.getByText('2 of').isVisible());
await p.getByRole('button', { name: 'Back' }).click();
check('recap goes back', await p.getByText('1 of').isVisible());

await p.setViewportSize({ width: 1440, height: 900 });
await p.goto(base + '/explore/');
await p.getByRole('button', { name: 'Map' }).click();
await p.waitForTimeout(1500);
await p.screenshot({ path: `${out}/map1440.png` });
console.log('page errors:', errors.length ? errors : 'none');
await b.close();
