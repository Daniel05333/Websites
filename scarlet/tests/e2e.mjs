// Browser tests on ./public with Playwright + axe-core. Usage: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5671;
const base = `http://localhost:${PORT}`;
const axeSrc = await readFile(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');

let failed = 0, passed = 0;
const check = async (name, fn) => {
  try { const r = await fn(); if (r === false) throw new Error('false'); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { failed++; console.log(`  ✗ ${name}\n      ${String(e.message).split('\n')[0]}`); }
};
const revealAll = (page) => page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 25)); }
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
});

await new Promise((r) => server.listen(PORT, r));
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

console.log('Layout, console en toegankelijkheid');
for (const width of [320, 390, 768, 1024, 1440]) {
  const mobile = width < 768;
  const ctx = await browser.newContext({ viewport: { width, height: 860 }, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  const problems = [];
  page.on('console', (m) => m.type() === 'error' && !/salonized|ERR_|Failed to load resource/.test(m.text()) && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => r.status() >= 400 && !r.url().endsWith('/404.html') && !r.url().includes('salonized') && problems.push(`${r.status()} ${r.url()}`));
  for (const p of ['/', '/404.html']) {
    await page.goto(base + p, { waitUntil: 'networkidle' });
    await revealAll(page);
    await check(`${width}px ${p} — geen horizontale scroll`, async () => {
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) throw new Error(`${over}px te breed`);
    });
    if (width === 390 || width === 1440) await check(`${width}px ${p} — axe (WCAG 2.1 AA)`, async () => {
      await page.waitForTimeout(1200);
      await page.addScriptTag({ content: axeSrc });
      const res = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }));
      const bad = res.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
      if (bad.length) throw new Error(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`).join(' | '));
    });
  }
  await check(`${width}px — geen consolefouten of kapotte bestanden`, () => { if (problems.length) throw new Error(problems.join(' | ')); });
  await ctx.close();
}

console.log('Interactie');
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-09T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('hero: 3D phone on the gimbal turns while scrolling', async () => {
    await page.waitForTimeout(600);
    const a = +(await page.locator('[data-rig]').getAttribute('data-turn'));
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(1500);
    const b = +(await page.locator('[data-rig]').getAttribute('data-turn'));
    if (!(b - a > 250)) throw new Error(`${a} → ${b}`);
  });
  await check('hero: screen cycles reels and the REC timecode runs', async () => {
    const t1 = await page.locator('[data-tc]').textContent(); const s1 = await page.locator('img[data-screen].on').getAttribute('src');
    await page.waitForTimeout(2700);
    const t2 = await page.locator('[data-tc]').textContent(); const s2 = await page.locator('img[data-screen].on').getAttribute('src');
    if (t1 === t2 || s1 === s2) throw new Error(`${t1}/${t2} ${s1}/${s2}`);
  });
  await check('packages: four packages, Christmas shows $250', async () => {
    const n = await page.locator('.pack').count(); const x = await page.locator('.pack--xmas').textContent();
    if (n !== 4 || !x.includes('$250')) throw new Error(`${n}`);
  });
  await check('“Choose this” on Christenings fills the booking form', async () => {
    await page.locator('[data-pick=christening]').click(); await page.waitForTimeout(400);
    if ((await page.locator('[name=pkg]').inputValue()) !== 'christening' || (await page.locator('[data-pick=christening]').getAttribute('aria-pressed')) !== 'true') throw new Error('not picked');
    if (!(await page.locator('[data-s-price]').textContent()).includes('Quote')) throw new Error('price');
  });
  await check('reels: next button moves the 3D deck', async () => {
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-deck]').offsetTop - 100)); await page.waitForTimeout(500);
    const a = await page.locator('[data-count]').textContent(); await page.locator('[data-next]').click(); await page.waitForTimeout(300);
    const b = await page.locator('[data-count]').textContent();
    if (!a.startsWith('1 / 16') || !b.startsWith('2 / 16')) throw new Error(`${a} | ${b}`);
  });
  await check('reels: filter Brands shows only brand reels', async () => {
    await page.locator('[data-f=brand]').click(); await page.waitForTimeout(300);
    const c = await page.locator('[data-count]').textContent();
    if (!c.startsWith('1 / 4')) throw new Error(c);
    await page.locator('[data-f=all]').click();
  });
  await check('reels: centred reel opens full screen, arrows browse', async () => {
    await page.locator('[data-cards] li.is-on [data-zoom]').click(); await page.waitForTimeout(300);
    const c1 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('ArrowRight');
    const c2 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('Escape');
    if (!c1.includes('1 / 16') || !c2.includes('2 / 16')) throw new Error(`${c1} | ${c2}`);
  });
  await check('reviews are clearly marked as placeholders', async () => {
    if ((await page.locator('.quote__ex').count()) !== (await page.locator('.quote').count())) throw new Error('unmarked');
  });
  await check('calendar: booked date says “already booked”, past date disabled', async () => {
    await page.locator('[data-day="2026-12-19"]').click();
    if (!(await page.locator('[data-cal-status]').textContent()).includes('already booked') || await page.locator('[name=date]').inputValue()) throw new Error('busy');
    if (!(await page.locator('[data-day="2026-12-08"]').isDisabled())) throw new Error('past');
  });
  await check('Christmas day switches to the $250 session with time slots, taken slots disabled', async () => {
    await page.locator('[data-day="2026-12-16"]').click(); await page.waitForTimeout(200);
    if ((await page.locator('[name=pkg]').inputValue()) !== 'xmas' || !(await page.locator('[data-xmas]').isVisible())) throw new Error('no xmas');
    if (!(await page.locator('[name=slot][value="11:00"]').isDisabled()) || (await page.locator('[name=slot]').count()) !== 24) throw new Error('slots');
    if ((await page.locator('[data-s-price]').textContent()) !== '$250') throw new Error('price');
    if (!(await page.locator('[data-day="2026-12-22"]').isDisabled())) throw new Error('other days open');
  });
  await check('submit without slot, name and phone lists what is missing', async () => {
    await page.locator('[data-form="book"] button[type=submit]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('time slot') || !t.includes('name') || !t.includes('phone') || t.includes('a date')) throw new Error(t);
  });
  await check('complete Christmas booking: copied and Instagram opens', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    const f = page.locator('[data-form="book"]');
    await f.locator('.slots span', { hasText: /^1:20pm/ }).click();
    await f.locator('[name=name]').fill('Test (example)'); await f.locator('[name=phone]').fill('0412 345 678');
    await f.locator('button[type=submit]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''); const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/socialsbyscarlet')) throw new Error(url);
    for (const t of ['Christmas Mini Reel Sessions ($250)', 'Wednesday 16 December', '1:20', 'Oatlands', 'Test (example)']) if (!clip.includes(t)) throw new Error(`missing: ${t} in ${clip}`);
  });
  await check('wedding booking: venue and hours go into the message', async () => {
    await page.locator('[name=pkg]').selectOption('wedding');
    await page.locator('[data-cal-next]').click(); await page.locator('[data-cal-next]').click();
    await page.locator('[data-day="2027-02-20"]').click();
    await page.locator('[name=venue]').fill('Parramatta'); await page.locator('[name=hours]').selectOption('6');
    const t = await page.locator('[data-preview]').textContent();
    for (const s of ['Package: Weddings', '20 February 2027', '6 hours', 'Venue: Parramatta']) if (!t.includes(s)) throw new Error(`missing ${s}: ${t}`);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('no JS: title, packages and reels visible', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.pack').first().isVisible()) || !(await page.locator('.reel img').first().isVisible())) throw new Error('hidden');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('reduced motion: hero without scroll effect, text readable', async () => {
    const h = await p2.locator('[data-hero]').evaluate((e) => e.offsetHeight);
    if (h > 1300 || !(await p2.locator('.hero__title').isVisible())) throw new Error(`height ${h}`);
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
