// Browsertests op ./public met Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5642;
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
  await page.clock.setFixedTime(new Date('2026-12-08T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('klok draait tijdens scrollen naar 11:11', async () => {
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(1800);
    const t = await page.locator('[data-time]').textContent();
    if (t !== '11:11' && t !== '11:10') throw new Error(t);
  });
  await check('prijslijst klopt met de highlight', async () => {
    const all = await page.evaluate(() => [...document.querySelectorAll('.sheet')].map((m) => m.textContent).join(' '));
    for (const s of ['€35,-', '€45,-', '€60,-', '€7,50', '€2,-', '€30,-', '€22,50', '€52,50', '€80,-']) if (!all.includes(s)) throw new Error(s);
  });
  await check('kerstbanner opent de agenda op 18 december', async () => {
    await page.locator('[data-xmas]').click(); await page.waitForTimeout(400);
    const h = await page.locator('[data-slots] h3').textContent();
    const s = await page.locator('.day[data-day="2026-12-18"]').getAttribute('data-s');
    if (!h.includes('18 december') || !h.includes('extra openingsdag') || s !== 'xmas') throw new Error(`${h} ${s}`);
  });
  await check('vrije tijd kiezen zet het moment in de aanvraag', async () => {
    await page.locator('.slot:not([disabled])').first().click();
    const w = await page.locator('[data-ticket-when]').textContent();
    if (!w.includes('vrijdag 18 december')) throw new Error(w);
  });
  await check('+ telt op: BIAB i.c.m. gellak + nailart 2 = €65,-', async () => {
    await page.locator('#p-handen [data-add=h-icm]').click(); await page.locator('#p-handen [data-add=h-art2]').click();
    const s = await page.locator('[data-ticket-sum]').textContent();
    if (s !== '€65,-') throw new Error(s);
  });
  await check('product van andere salon geeft een tip', async () => {
    await page.locator('#afspraak .chips span', { hasText: 'Van een andere salon' }).click();
    if (!(await page.locator('[data-hint]').textContent()).includes('€17')) throw new Error('geen hint');
  });
  await check('versturen zonder naam en voorwaarden geeft een melding', async () => {
    await page.locator('[data-form] button[type=submit]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('naam') || !t.includes('annulering')) throw new Error(t);
  });
  await check('compleet: aanvraag gekopieerd en Instagram opent', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    await page.fill('[data-form] [name=name]', 'Test (voorbeeld)'); await page.fill('[name=phone]', '06 12345678');
    await page.locator('.check span').click();
    await page.locator('[data-form] button[type=submit]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''); const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/elevenelevenbyhannah')) throw new Error(url);
    for (const t of ['BIAB i.c.m. gellak', 'Nailart 2', 'Totaal: €65,-', 'vrijdag 18 december', 'extra openingsdag', 'andere salon', 'Test (voorbeeld)']) if (!clip.includes(t)) throw new Error(`mist: ${t}`);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, prijzen en foto’s zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.row').first().isVisible()) || !(await page.locator('.shot img').first().isVisible())) throw new Error('onzichtbaar');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero zonder scroll-effect, tekst leesbaar', async () => {
    const h = await p2.locator('[data-hero]').evaluate((e) => e.offsetHeight);
    if (h > 1300 || !(await p2.locator('.hero__title').isVisible())) throw new Error(`hoogte ${h}`);
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
