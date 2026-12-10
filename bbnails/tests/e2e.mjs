// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5676;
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
  await check('hero: nageltips vallen tijdens scrollen in een press-on set', async () => {
    await page.waitForTimeout(600);
    const a = +(await page.locator('[data-tips]').getAttribute('data-set'));
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(1200);
    const b = +(await page.locator('[data-tips]').getAttribute('data-set'));
    const op = +(await page.locator('[data-set-lbl]').evaluate((e) => e.style.opacity));
    if (!(a < 0.1 && b > 0.95 && op > 0.9)) throw new Error(`${a} → ${b}, label ${op}`);
  });
  await check('prijslijst: zes prijzen uit de highlight', async () => {
    const t = await page.locator('.menu').textContent();
    for (const s of ['BIAB behandeling', '50 €', 'BIAB + Gellac', '55 €', 'French tip', '60 €', '20 €', '25 €', 'niet door mij gezet', '€1,00']) if (!t.includes(s)) throw new Error(`mist ${s}`);
  });
  await check('“Kies” bij French tip zet hem in de boeking (€60)', async () => {
    await page.locator('[data-pick=french]').click(); await page.waitForTimeout(400);
    if (!(await page.locator('input[name=treat][value=french]').isChecked()) || (await page.locator('[data-pick=french]').getAttribute('aria-pressed')) !== 'true') throw new Error('niet gekozen');
    if ((await page.locator('[data-t-sum]').textContent()) !== '€60') throw new Error(await page.locator('[data-t-sum]').textContent());
  });
  await check('nail art en removal tellen op in het totaal', async () => {
    for (let i = 0; i < 3; i++) await page.locator('[data-art="1"]').click();
    await page.locator('[name=removal]').selectOption('rem2');
    const t = await page.locator('[data-t-sum]').textContent();
    if (t !== '€88') throw new Error(t);
  });
  await check('press-ons: vorm en kleur passen het voorbeeld aan', async () => {
    await page.locator('.cfg label', { hasText: 'Amandel' }).click(); await page.locator('.cfg label', { hasText: 'Rode french' }).click();
    const k = page.locator('[data-kit-svg]');
    if ((await k.getAttribute('data-shape')) !== 'almond' || (await k.getAttribute('data-color')) !== 'red') throw new Error('kit');
    if (!(await page.locator('[data-kit-lbl]').textContent()).includes('Amandel · Rode french')) throw new Error('label');
  });
  await check('press-ons bestellen zet een pasafspraak met jouw set in de boeking', async () => {
    await page.locator('[data-order]').click(); await page.waitForTimeout(400);
    if (!(await page.locator('input[name=treat][value=press]').isChecked())) throw new Error('niet press');
    const h = await page.locator('[data-press-cfg]').textContent();
    if (!h.includes('Amandel · Rode french · Kort · met manicure vooraf')) throw new Error(h);
    if (!(await page.locator('[data-t-sum]').textContent()).includes('op aanvraag')) throw new Error('prijs');
  });
  await check('werk: filter Nail art toont alleen nail art', async () => {
    await page.locator('[data-f=art]').click();
    const v = await page.evaluate(() => [...document.querySelectorAll('[data-wall] > li')].filter((l) => !l.hidden).map((l) => l.dataset.cat));
    if (v.length !== 5 || v.some((c) => c !== 'art')) throw new Error(v.join('|'));
  });
  await check('lightbox bladert binnen het filter', async () => {
    await page.locator('[data-wall] > li:not([hidden]) [data-zoom]').first().click();
    const c1 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('ArrowRight');
    const c2 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('Escape');
    if (!c1.includes('1 / 5') || !c2.includes('2 / 5')) throw new Error(`${c1} | ${c2}`);
    await page.locator('[data-f=alle]').click();
  });
  await check('kalender: zondag/maandag dicht, volgeboekt geeft een melding', async () => {
    if (!(await page.locator('[data-day="2026-12-13"]').isDisabled()) || !(await page.locator('[data-day="2026-12-14"]').isDisabled())) throw new Error('dicht');
    if (!(await page.locator('[data-day="2026-12-08"]').isDisabled())) throw new Error('verleden');
    await page.locator('[data-day="2026-12-19"]').click();
    if (!(await page.locator('[data-cal-status]').textContent()).includes('volgeboekt') || await page.locator('[name=date]').inputValue()) throw new Error('vol');
  });
  await check('vrije dag kiezen toont tijden, bezette tijden zijn uit', async () => {
    await page.locator('[data-day="2026-12-17"]').click();
    const n = await page.locator('[name=time]').count(), off = await page.locator('[name=time]:disabled').count();
    if (n !== 7 || off < 1 || off >= 7) throw new Error(`${n} tijden, ${off} bezet`);
  });
  await check('zonder tijd, naam en telefoon: duidelijke melding', async () => {
    await page.locator('[data-form="boek"] button[type=submit]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('een tijd') || !t.includes('naam') || !t.includes('telefoon')) throw new Error(t);
  });
  await check('boeking compleet: gekopieerd en Instagram opent', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    const f = page.locator('[data-form="boek"]');
    await f.locator('.opts--t label', { hasText: 'BIAB + Gellac' }).click();
    const t = await f.locator('[name=time]:not(:disabled)').first().getAttribute('value');
    await f.locator('.slots label', { hasText: t }).click();
    await f.locator('[name=name]').fill('Test (voorbeeld)'); await f.locator('[name=phone]').fill('06 12345678');
    await f.locator('button[type=submit]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''); const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/bbnails.nl')) throw new Error(url);
    for (const s of ['BIAB + Gellac (€55)', 'Removal (niet door mij gezet) (€25)', 'Nail art: 3 nagels (€3)', `donderdag 17 december 2026 om ${t}`, 'Totaal: €83', 'Test (voorbeeld)']) if (!clip.includes(s)) throw new Error(`mist: ${s} in ${clip}`);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, prijslijst en werk zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.menu').isVisible()) || !(await page.locator('.shot img').first().isVisible())) throw new Error('onzichtbaar');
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
