// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5685;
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
  await page.clock.setFixedTime(new Date('2026-12-17T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
  await check('hero: merknaam, landen en tagline', async () => {
    const t = await page.locator('h1').textContent(), f = await page.locator('.hero__flags li').count(), l = await page.locator('.hero__lead').textContent();
    if (!t.includes('Giorgio') || f !== 7 || !l.includes('right vibe')) throw new Error(`${t} ${f}`);
  });
  await check('sets: weddings, events en clubs met avondverloop; tabs met pijltjes', async () => {
    await page.locator('#tab-event').click();
    const ev = await page.locator('#pane-event').isVisible(), wd = await page.locator('#pane-wedding').isVisible();
    await page.locator('#tab-event').press('ArrowRight');
    const cl = await page.locator('#pane-club').isVisible(), steps = await page.locator('#pane-club .flow li').count();
    if (!ev || wd || !cl || steps !== 4) throw new Error(`${ev} ${wd} ${cl} ${steps}`);
  });
  await check('"Check je datum voor clubs" zet het type in de aanvraag', async () => {
    await page.locator('#pane-club [data-type=club]').click(); await page.waitForTimeout(300);
    if (!(await page.locator('[name=type][value=club]').isChecked())) throw new Error('type');
  });
  await check('videowand: 16 video\'s, pijl draait naar de volgende, klik opent de video', async () => {
    await page.locator('#videos').scrollIntoViewIfNeeded();
    const n = await page.locator('.reel').count(), a = await page.locator('[data-wall-now]').textContent();
    await page.locator('[data-wall-next]').click(); await page.waitForTimeout(900);
    const b = await page.locator('[data-wall-now]').textContent();
    await page.locator('.reel.is-front').click(); await page.waitForTimeout(300);
    const open = await page.locator('[data-lb]').isVisible(), t = await page.locator('[data-lb-t]').textContent();
    await page.locator('[data-lb-close]').click();
    if (n !== 16 || a === b || !open || t !== b) throw new Error(`${n} ${a} ${b} ${open} ${t}`);
  });
  await check('landen: 7 landen, hover zet de globe op dat land', async () => {
    await page.locator('#landen').scrollIntoViewIfNeeded();
    await page.locator('[data-land=ch]').hover(); await page.waitForTimeout(200);
    const t = await page.locator('[data-globe-tag]').textContent(), n = await page.locator('[data-land]').count();
    if (n !== 7 || t !== 'Zwitserland') throw new Error(`${n} ${t}`);
  });
  await check('kalender: geboekte datum zegt "geboekt", aanvragen wordt geweigerd', async () => {
    await page.locator('#datum').scrollIntoViewIfNeeded();
    let full = page.locator('.day.is-full').first();
    if (!(await full.count())) { await page.locator('[data-cal-next]').click(); full = page.locator('.day.is-full').first(); }
    await full.click();
    const s = await page.locator('[data-status-s]').textContent(), cls = await page.locator('[data-status]').getAttribute('class');
    await page.locator('[data-quote] button[type=submit]').click();
    const e = await page.locator('[data-error]').textContent();
    if (!s.includes('geboekt') || !cls.includes('is-full') || !e.includes('geboekt')) throw new Error(`${s} ${e}`);
  });
  let date;
  await check('vrije datum: groen "Vrij!" en datum staat in het formulier', async () => {
    const free = page.locator('.day.is-free').nth(2); date = await free.getAttribute('data-date');
    await free.click();
    const s = await page.locator('[data-status-s]').textContent(), v = await page.locator('[data-quote] [name=date]').inputValue();
    if (!s.startsWith('Vrij') || v !== date) throw new Error(`${s} ${v} ${date}`);
  });
  await check('verleden is dicht', async () => {
    const c = await page.locator('[data-date="2026-12-10"]').getAttribute('class');
    if (!c.includes('is-past')) throw new Error(c);
  });
  await check('zonder plaats, naam, telefoon of e-mail: duidelijke melding', async () => {
    await page.locator('[data-quote] button[type=submit]').click();
    const e = await page.locator('[data-error]').textContent();
    if (!e.includes('plaats')) throw new Error(e);
  });
  await check('gastenschuif toont aantal', async () => {
    await page.locator('[data-guests]').fill('400');
    if ((await page.locator('[data-guests-out]').textContent()) !== '400') throw new Error('gasten');
  });
  let ref;
  await check('offerte aanvragen: bevestiging op de site met nummer, geen DM', async () => {
    const f = page.locator('[data-quote]');
    await f.locator('[name=place]').fill('Zürich'); await f.locator('[name=venue]').fill('Testzaal');
    await f.locator('.chip', { hasText: 'Low fog' }).click(); await f.locator('.chip', { hasText: 'Koude vonken' }).click();
    await f.locator('[name=name]').fill('Test Klant'); await f.locator('[name=phone]').fill('06 12345678'); await f.locator('[name=email]').fill('test@example.nl');
    await f.locator('button[type=submit]').click(); await page.waitForTimeout(400);
    ref = await page.locator('[data-s-ref]').textContent();
    const sum = await page.locator('[data-s-sum]').textContent(), n = await page.evaluate(() => window.__o.length);
    for (const s of ['Clubs & party\'s', 'Testzaal, Zürich', '400', 'Low fog voor de openingsdans, Koude vonken']) if (!sum.includes(s)) throw new Error(`mist ${s}: ${sum}`);
    if (!(await page.locator('[data-sent]').isVisible()) || !/^DJG-/.test(ref) || n !== 0) throw new Error(`${ref} ${n}`);
  });
  await check('kalender markeert de aanvraag, inbox van Giorgio toont hem', async () => {
    const c = await page.locator(`[data-date="${date}"]`).getAttribute('class');
    await page.locator('[data-backstage] summary').click();
    const t = await page.locator('[data-inbox]').textContent();
    if (!c.includes('is-mine') || !t.includes('Test Klant') || !t.includes(ref)) throw new Error(`${c} ${t}`);
  });
  await check('nog een datum: formulier terug', async () => {
    await page.locator('[data-again]').click();
    if (!(await page.locator('[data-quote]').isVisible()) || await page.locator('[data-quote] [name=name]').inputValue()) throw new Error('reset');
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, alle sets, video\'s en formulier zichtbaar', async () => {
    if (!(await page.locator('.hero__h').isVisible())) throw new Error('titel');
    for (const id of ['wedding', 'event', 'club']) if (!(await page.locator(`#pane-${id}`).isVisible())) throw new Error(id);
    if (!(await page.locator('.reel').nth(5).isVisible()) || !(await page.locator('[data-quote] [name=date]').isVisible())) throw new Error('video/form');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  const errs = []; p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero statisch, geen fouten', async () => {
    if (!(await p2.locator('.hero__h').isVisible()) || errs.length) throw new Error(errs.join());
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
