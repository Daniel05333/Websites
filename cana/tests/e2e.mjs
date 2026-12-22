// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5687;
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
  await check('design: zwart-wit met eigen CANA-logo en tagline, 3D-hero', async () => {
    const t = await page.locator('.hero').textContent(), emb = await page.locator('.emb').count(), arches = await page.locator('.arch').count(), logo = await page.locator('img[src$="logo.webp"]').count();
    if (!t.includes('From water to wine') || emb < 10 || arches !== 5 || logo < 1) throw new Error(`${emb} ${arches} ${logo}`);
  });
  await check('gelegenheden: doop, verjaardag, baby, love met eigen styling (pijltjes werken)', async () => {
    const d = await page.locator('[data-pane]:visible h3').textContent();
    await page.locator('[data-otab=baby]').click();
    const b = await page.locator('[data-pane]:visible h3').textContent(), n = await page.locator('[data-pane]:visible').count();
    await page.locator('[data-otab=baby]').press('ArrowRight');
    const l = await page.locator('[data-pane]:visible h3').textContent();
    if (d !== 'Doop' || !b.includes('Baby') || n !== 1 || !l.includes('Love')) throw new Error(`${d} ${b} ${l}`);
  });
  await check('"Check je datum voor een love" kiest de gelegenheid in de aanvraag', async () => {
    await page.locator('[data-pane]:visible [data-occ]').click(); await page.waitForTimeout(300);
    if (!(await page.locator('input[name=occ][value=love]').isChecked())) throw new Error('occ');
  });
  await check('photobooth: startscherm, strip en rand veranderen live', async () => {
    await page.locator('[name=bname]').fill('Sara & Mo'); await page.locator('[name=bocc]').fill('Engagement'); await page.locator('.led', { hasText: 'Goud' }).click();
    const n = await page.locator('[data-b-name]').textContent(), s = await page.locator('[data-s-name]').textContent(), o = await page.locator('[data-b-occ]').textContent(), led = await page.locator('[data-booth]').evaluate((e) => e.style.getPropertyValue('--led'));
    if (n !== 'Sara & Mo' || s !== 'Sara & Mo' || o !== 'Engagement' || led !== '#e7c27d') throw new Error(`${n} ${o} ${led}`);
  });
  await check('verhuur: welkomstborden, seating charts en photobooth met prijsplek per item', async () => {
    const t = await page.locator('#verhuur').textContent(), n = await page.locator('.rti').count(), p = await page.locator('.rti .price').count();
    for (const x of ['Welkomstbord', 'Seating chart', 'CANA photobooth', 'Ballonslinger', 'Dessertcups']) if (!t.includes(x)) throw new Error(`mist ${x}`);
    if (n !== p || n < 15) throw new Error(`${n} ${p}`);
  });
  await check('verhuur: filter Borden & spiegels', async () => {
    await page.locator('[data-rtab=borden]').click();
    const n = await page.locator('.rti:visible').count(), bad = await page.locator('.rti:visible:not([data-cat=borden])').count();
    await page.locator('[data-rtab=all]').click();
    if (n !== 4 || bad) throw new Error(`${n} ${bad}`);
  });
  await check('op aanvraag zetten: teller en aanvinken in het formulier', async () => {
    await page.locator('#photobooth [data-add=photobooth]').click();
    await page.locator('.add[data-add=seating]').click(); await page.locator('.add[data-add=welkom]').click(); await page.locator('.add[data-add=welkom]').click();
    const n = await page.locator('[data-wish-n]').textContent(), on = await page.locator('input[name=items][value=seating]').isChecked(), off = await page.locator('input[name=items][value=welkom]').isChecked();
    if (n !== '2' || !on || off || !(await page.locator('[data-wishbar]').isVisible())) throw new Error(`${n} ${on} ${off}`);
  });
  await check('kalender: verleden, vrij, optie en volgeboekt; volgeboekt geeft melding', async () => {
    const past = await page.locator('[data-date="2026-12-16"]').getAttribute('class'), full = await page.locator('[data-date="2026-12-19"]').getAttribute('class'), opt = await page.locator('[data-date="2026-12-20"]').getAttribute('class');
    await page.locator('[data-date="2026-12-19"]').click({ force: true });
    const tst = await page.locator('[data-toast]').textContent();
    if (!past.includes('is-past') || !full.includes('is-full') || !opt.includes('is-opt') || !tst.includes('volgeboekt')) throw new Error(`${past} ${full} ${opt} ${tst}`);
  });
  await check('vrije datum: status direct "vrij" en datum ingevuld', async () => {
    await page.locator('[data-date="2026-12-22"]').click();
    const t = await page.locator('[data-st-text]').textContent(), v = await page.locator('[data-request] [name=date]').inputValue();
    if (!t.includes('vrij') || v !== '2026-12-22') throw new Error(`${t} ${v}`);
  });
  await check('datum typen werkt ook, en een volgeboekte datum wordt geweigerd', async () => {
    await page.locator('[data-request] [name=date]').fill('2027-01-09'); await page.locator('[data-request] [name=date]').dispatchEvent('change');
    const t = await page.locator('[data-st-text]').textContent(), m = await page.locator('[data-cal-title]').textContent();
    if (!t.includes('volgeboekt') || !m.includes('januari')) throw new Error(`${t} ${m}`);
    await page.locator('[data-request] [name=date]').fill('2026-12-22'); await page.locator('[data-request] [name=date]').dispatchEvent('change');
  });
  await check('aanvraag: zonder plaats geeft melding', async () => {
    await page.locator('[data-request] button[type=submit]').click();
    const e = await page.locator('[data-error]').textContent();
    if (!e.includes('plaats')) throw new Error(e);
  });
  let ref;
  await check('aanvraag direct verstuurd: nummer, optie 48 uur, geen DM of WhatsApp nodig', async () => {
    const f = page.locator('[data-request]');
    await f.locator('[name=place]').fill('Enschede'); await f.locator('[name=venue]').fill('kerk + zaal'); await f.locator('[name=guests]').fill('120');
    await f.locator('.sw', { hasText: 'Lichtblauw' }).click(); await f.locator('[name=text]').fill('Welcome to the christening');
    await f.locator('[name=name]').fill('Test Klant'); await f.locator('[name=phone]').fill('0612345678'); await f.locator('[name=email]').fill('t@example.nl');
    await f.locator('button[type=submit]').click(); await page.waitForTimeout(400);
    ref = await page.locator('[data-d-ref]').textContent();
    const s = await page.locator('[data-d-sum]').textContent(), n = await page.evaluate(() => window.__o.length);
    for (const x of ['Love & feest', '22 december 2026', 'Seating chart', 'CANA photobooth', 'Lichtblauw', '120']) if (!s.includes(x)) throw new Error(`mist ${x}: ${s}`);
    if (!/^CANA-/.test(ref) || n !== 0 || !(await page.locator('[data-d-until]').textContent())) throw new Error(`${ref} ${n}`);
  });
  await check('daarna: datum in optie en aanvraag in de inbox', async () => {
    const c = await page.locator('[data-date="2026-12-22"]').getAttribute('class');
    await page.locator('[data-backstage] summary').click();
    const t = await page.locator('[data-inbox]').textContent();
    if (!c.includes('is-opt') || !t.includes('Test Klant') || !t.includes(ref) || !t.includes('120 gasten')) throw new Error(`${c} ${t}`);
  });
  await check('footer: Instagram en WhatsApp als extra contact', async () => {
    const h = await page.locator('.foot nav a').evaluateAll((as) => as.map((a) => a.href).join(' '));
    if (!h.includes('instagram.com/cana.moments') || !h.includes('wa.me/31616123344')) throw new Error(h);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: alle gelegenheden, verhuur en aanvraagformulier zichtbaar', async () => {
    if ((await page.locator('[data-pane]:visible').count()) !== 4 || !(await page.locator('.rti').first().isVisible()) || !(await page.locator('[data-request] [name=date]').isVisible())) throw new Error('nojs');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  const errs = []; p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero zichtbaar, geen fouten', async () => {
    if (!(await p2.locator('.hero__h').isVisible()) || errs.length) throw new Error(errs.join());
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
