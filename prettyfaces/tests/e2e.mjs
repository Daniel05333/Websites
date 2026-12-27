// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5683;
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
  page.on('console', (m) => m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text()) && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => r.status() >= 400 && !r.url().endsWith('/404.html') && problems.push(`${r.status()} ${r.url()}`));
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
  await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
  const toHero = (f) => page.evaluate((f) => scrollTo(0, (document.querySelector('[data-hero]').offsetHeight - innerHeight) * f), f);
  await check('hero: oog wisselt van classic → hybrid → volume → lashlift tijdens scrollen', async () => {
    await page.waitForTimeout(500);
    const c = page.locator('[data-eye]'), got = [];
    for (const f of [0, 0.36, 0.7, 1]) { await toHero(f); await page.waitForTimeout(600); got.push(await c.getAttribute('data-style')); }
    const on = await page.locator('[data-styles] li.on').getAttribute('data-style');
    if (got.join() !== 'classic,hybrid,volume,lift' || on !== 'lift') throw new Error(`${got} ${on}`);
  });
  await check('acties: Beauty Date duodeal met tot €21 voordeel', async () => {
    const t = await page.locator('#acties').textContent();
    if (!t.includes('Beauty Date') || !t.includes('2 personen deal') || !t.includes('€21')) throw new Error(t);
  });
  await check('extensions: volume bijvullen na 3 weken = €50, langer dan 4 weken = nieuwe set €60', async () => {
    await page.locator('#prijzen').scrollIntoViewIfNeeded();
    await page.locator('.sets label:has(input[value=volume])').click(); await page.locator('.when label', { hasText: '3 wk' }).click();
    const a = await page.locator('[data-ext-price]').textContent(), w = await page.locator('[data-ext-what]').textContent();
    await page.locator('.when label', { hasText: 'Langer dan 4' }).click();
    const b = await page.locator('[data-ext-price]').textContent(), on = await page.locator('[data-row].on').getAttribute('data-row');
    if (a !== '€50' || !w.includes('bijvullen na 3 weken') || b !== '€60' || on !== 'volume') throw new Error(`${a} ${w} ${b} ${on}`);
    await page.locator('.when label', { hasText: '3 wk' }).click();
  });
  await check('alle prijzen uit de pricelist staan erop', async () => {
    const t = await page.locator('#prijzen').evaluate((e) => e.textContent);
    for (const s of ['€7,50', 'Lashlift incl. verven', '€45', 'Meten & mappen', 'Brow lamination + hybrid', '€60', 'Lashlift + Lamination + Hybrid', '€100', 'Verwijderen i.c.m. nieuwe set']) if (!t.includes(s)) throw new Error(`mist ${s}`);
  });
  await check('tabs: wenkbrauwen tonen, combi-bouwer rekent Lashlift + Hybrid Brows = €80', async () => {
    await page.locator('#tab-brows').click();
    if (!(await page.locator('#pane-brows').isVisible()) || await page.locator('#pane-ext').isVisible()) throw new Error('tab');
    await page.locator('#tab-combi').click();
    await page.locator('.combi label', { hasText: 'Hybrid Brows' }).click();
    if ((await page.locator('[data-combi-price]').textContent()) !== '€80') throw new Error(await page.locator('[data-combi-price]').textContent());
  });
  await check('werk: 3D-coverflow bladert, filter Brows toont alleen brows', async () => {
    await page.locator('#werk').scrollIntoViewIfNeeded();
    const f = page.locator('[data-flow]'), a = await f.getAttribute('data-at');
    await page.locator('[data-flow-next]').click(); await page.locator('[data-flow-next]').click(); await page.waitForTimeout(300);
    const b = await f.getAttribute('data-at');
    await page.locator('[data-filter=b]').click(); await page.waitForTimeout(300);
    const n = await page.locator('[data-flow-n]').textContent(), k = await page.locator('.card.is-c').getAttribute('data-k');
    if (a !== '0' || b !== '2' || n !== '1 / 6' || k !== 'b') throw new Error(`${a} ${b} ${n} ${k}`);
  });
  await check('reviews: negen reviews met vijf sterren', async () => {
    const n = await page.locator('.rvc').count(), t = await page.locator('.rvs').textContent();
    if (n !== 9 || !t.includes('zonder enige mascara') || !t.includes('eerste keer wimperlift')) throw new Error(n);
  });
  await check('salonbeleid: annuleren tot 24 uur, 15 minuten te laat', async () => {
    const t = await page.locator('#beleid').evaluate((e) => e.textContent);
    if (!t.includes('24 uur') || !t.includes('15 minuten') || !t.includes('allergieën')) throw new Error(t);
  });
  await check('“Boek deze combi” zet de combi in de afspraak', async () => {
    await page.locator('#prijzen').scrollIntoViewIfNeeded();
    await page.locator('#tab-combi').click(); await page.locator('[data-book=combi]').click(); await page.waitForTimeout(500);
    if (!(await page.locator('input[name=bcombi][value=hybrid-brows]').isChecked()) || (await page.locator('[data-t-sum]').textContent()) !== '€80') throw new Error('combi');
  });
  await check('kalender: zondag dicht, verleden dicht, volgeboekt geeft een melding', async () => {
    if (!(await page.locator('[data-day="2026-12-13"]').isDisabled()) || !(await page.locator('[data-day="2026-12-08"]').isDisabled())) throw new Error('dicht');
    await page.locator('[data-day="2026-12-19"]').click();
    if (!(await page.locator('[data-cal-status]').textContent()).includes('volgeboekt') || await page.locator('[name=date]').inputValue()) throw new Error('vol');
  });
  await check('vrije dag kiezen toont tijden, bezette tijden zijn uit', async () => {
    await page.locator('[data-day="2026-12-17"]').click();
    const n = await page.locator('[name=time]').count(), off = await page.locator('[name=time]:disabled').count();
    if (n !== 7 || off < 1 || off >= 7) throw new Error(`${n} tijden, ${off} bezet`);
  });
  await check('zonder tijd, naam, telefoon en akkoord: duidelijke melding', async () => {
    await page.locator('[data-via=ig]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('een tijd') || !t.includes('naam') || !t.includes('telefoon') || !t.includes('salonbeleid')) throw new Error(t);
  });
  await check('Beauty Date: knop zet duo aan, naam van je date is nodig', async () => {
    await page.locator('#acties').scrollIntoViewIfNeeded();
    await page.locator('[data-duo]').click(); await page.waitForTimeout(500);
    if (!(await page.locator('[name=duo]').isChecked()) || !(await page.locator('[name=name2]').isVisible())) throw new Error('duo');
  });
  await check('afspraak compleet: Instagram opent en het bericht is gekopieerd met alles erin', async () => {
    const f = page.locator('[data-form="boek"]');
    await f.locator('.cats label', { hasText: 'Extensions' }).click();
    await f.locator('.opts label', { hasText: 'Hybrid / whispy' }).click(); await f.locator('.opts label', { hasText: 'Bijvullen 2 wk' }).click();
    const t = await f.locator('[name=time]:not(:disabled)').first().getAttribute('value');
    await f.locator('.slots label', { hasText: t }).click();
    await f.locator('[name=name]').fill('Test (voorbeeld)'); await f.locator('[name=phone]').fill('06 12345678');
    await f.locator('[name=name2]').fill('Zus'); await f.locator('[name=treat2]').fill('lashlift');
    await f.locator('.check', { hasText: 'allergieën' }).click(); await f.locator('[name=allergyText]').fill('gevoelige ogen');
    await f.locator('.check', { hasText: 'salonbeleid' }).click({ position: { x: 10, y: 10 } });
    await page.locator('[data-via=ig]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''), clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/prettyfaces.nl')) throw new Error(url);
    for (const s of ['Hybrid / whispy, bijvullen na 2 weken (€40)', 'Beauty Date (2 personen deal) met Zus: lashlift', `donderdag 17 december 2026 om ${t}`, 'gevoelige ogen', 'Test (voorbeeld)']) if (!clip.includes(s)) throw new Error(`mist: ${s} in ${clip}`);
  });
  await check('kopieer bericht: alleen kopiëren, geen Instagram', async () => {
    await page.evaluate(() => navigator.clipboard.writeText(''));
    await page.locator('[data-via=copy]').click(); await page.waitForTimeout(300);
    const n = await page.evaluate(() => window.__o.length), clip = await page.evaluate(() => navigator.clipboard.readText());
    if (n !== 1 || !clip.includes('Hybrid / whispy')) throw new Error(`${n}`);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, alle prijzen en werk zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.card img').first().isVisible())) throw new Error('titel/werk');
    for (const id of ['ext', 'lift', 'brows', 'combi']) if (!(await page.locator(`#pane-${id}`).isVisible())) throw new Error(id);
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero zonder scroll-effect, eindresultaat direct te zien', async () => {
    const h = await p2.locator('[data-hero]').evaluate((e) => e.offsetHeight);
    if (h > 1300 || !(await p2.locator('.hero__title').isVisible()) || (await p2.locator('[data-eye]').getAttribute('data-style')) !== 'classic') throw new Error(`hoogte ${h}`);
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
