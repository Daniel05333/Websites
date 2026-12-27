// Browsertests op ./public met Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5652;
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
  await check('WebGL-haar wordt getekend en kleurt naar blond bij scrollen', async () => {
    await page.waitForTimeout(800);
    const ready = await page.locator('[data-strands]').evaluate((c) => c.classList.contains('is-ready'));
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(1500);
    const t = Number(await page.locator('[data-tone-bar]').evaluate((e) => e.style.getPropertyValue('--t')));
    if (!ready || t < 0.9) throw new Error(`${ready} ${t}`);
  });
  await check('regels uit de highlights staan erin', async () => {
    const t = await page.locator('.rules').innerText();
    for (const s of ['kinderen', '15 minuten', 'toilet', '€20', 'aanbetaling']) if (!t.toLowerCase().includes(s.toLowerCase())) throw new Error(s);
  });
  await check('filter Balayage toont alleen balayage', async () => {
    await page.locator('[data-f=balayage]').click();
    const v = await page.evaluate(() => [...document.querySelectorAll('[data-grid] li')].filter((l) => !l.hidden).map((l) => l.dataset.cat));
    if (!v.length || v.some((c) => c !== 'balayage')) throw new Error(v.join());
  });
  await check('voor/na-schuif werkt met het toetsenbord', async () => {
    const r = page.locator('.ba__range').first(); await r.focus(); for (let i = 0; i < 10; i++) await r.press('ArrowRight');
    if ((await page.locator('[data-ba]').first().evaluate((e) => e.style.getPropertyValue('--x'))) !== '60%') throw new Error('niet');
  });
  await check('kerstagenda: vrije dag en tijd komen in de aanvraag', async () => {
    await page.locator('.day[data-day="2026-12-19"]').click();
    await page.locator('.slot').nth(1).click();
    if (!(await page.locator('[data-ticket-when]').textContent()).includes('zaterdag 19 december om 11:30')) throw new Error('niet');
  });
  await check('+ bij dienst zet hem in de aanvraag; zwart + balayage geeft eerlijk advies', async () => {
    await page.locator('.svc [data-add=balayage]').click();
    await page.locator('#afspraak .chips span', { hasText: 'Zwart of heel donker' }).click();
    if (!(await page.locator('[data-hint]').textContent()).includes('meerdere sessies')) throw new Error('geen hint');
  });
  await check('versturen zonder naam en regels geeft een melding', async () => {
    await page.locator('[data-form] button[type=submit]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('naam') || !t.includes('regels')) throw new Error(t);
  });
  await check('compleet: aanvraag gekopieerd en Instagram opent', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    await page.locator('#afspraak .chips span', { hasText: 'Ash / koel' }).click();
    await page.fill('[name=name]', 'Test (voorbeeld)'); await page.fill('[name=phone]', '06 12345678');
    await page.locator('.check span').click();
    await page.locator('[data-form] button[type=submit]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''); const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/theconfidence._')) throw new Error(url);
    for (const t of ['Balayage', 'Zwart of heel donker', 'Ash / koel', 'zaterdag 19 december om 11:30', 'Test (voorbeeld)', 'Ik ken de regels']) if (!clip.includes(t)) throw new Error(`mist: ${t}`);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, regels en foto’s zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.rule').first().isVisible()) || !(await page.locator('.shot img').first().isVisible())) throw new Error('onzichtbaar');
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
