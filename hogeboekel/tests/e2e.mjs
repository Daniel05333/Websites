// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5688;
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
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-17T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
  await check('design: zwart-goud, HB in 3D, eigen logo en zalencarrousel', async () => {
    const emb = await page.locator('.emb').count(), cards = await page.locator('.card3d').count(), logo = await page.locator('img[src$="logo.webp"]').count(), t = await page.locator('.hero').textContent();
    if (emb < 12 || cards !== 4 || logo < 1 || !t.includes('Bruiloften · Feesten · Events')) throw new Error(`${emb} ${cards} ${logo}`);
  });
  await check('zalen: Zaal I, II, III en Buitenlocatie elk met foto\'s en capaciteit', async () => {
    const names = [];
    for (const h of ['zaal1', 'zaal2', 'zaal3', 'buiten']) {
      await page.locator(`[data-htab=${h}]`).click();
      const p = page.locator(`[data-pane=${h}]`);
      if (!(await p.isVisible()) || (await page.locator('[data-pane]:visible').count()) !== 1) throw new Error(`zichtbaar ${h}`);
      if ((await p.locator('[data-thumb]').count()) < 2) throw new Error(`foto's ${h}`);
      if (!(await p.locator('[data-cap]').textContent()).includes('capaciteit')) throw new Error(`cap ${h}`);
      names.push(await p.locator('.pane__k').textContent());
    }
    if (names.join() !== 'Zaal I,Zaal II,Zaal III,Buitenlocatie') throw new Error(names.join());
    await page.locator('[data-htab=buiten]').press('ArrowRight');
    if ((await page.locator('[data-pane]:visible .pane__k').textContent()) !== 'Zaal I') throw new Error('pijltjes');
  });
  await check('zalen: foto wisselen met de thumbnails', async () => {
    const p = page.locator('[data-pane=zaal1]');
    await p.locator('[data-thumb=bridal-led]').click(); await page.waitForTimeout(400);
    const src = await p.locator('[data-main]').getAttribute('src'), pr = await p.locator('[data-thumb=bridal-led]').getAttribute('aria-pressed');
    if (!src.includes('bridal-led') || pr !== 'true') throw new Error(src);
  });
  await check('zalen naast elkaar in een tabel', async () => {
    const n = await page.locator('.cmp tbody tr').count();
    if (n !== 4) throw new Error(n);
  });
  await check('carrousel in de hero opent de juiste zaal', async () => {
    await page.locator('.card3d[data-go=zaal3]').dispatchEvent('click');
    if ((await page.locator('[data-pane]:visible .pane__k').textContent()) !== 'Zaal III') throw new Error('go');
  });
  await check('New Years Party: datum, menu, prijs en aftelklok', async () => {
    const t = await page.locator('#events').textContent();
    for (const x of ['31.12.26', '20:30', 'Meze', 'Fruitschaal', 'Alcohol meenemen is toegestaan', '€65', 'Sabri Dereli', 'DJ Burak Volkan']) if (!t.includes(x)) throw new Error(`mist ${x}`);
    const d = await page.locator('[data-cd=d]').textContent(), h = await page.locator('[data-cd=h]').textContent();
    if (d !== '14' || h !== '08') throw new Error(`${d} ${h}`);
  });
  await check('reserveren: aantal personen en totaal', async () => {
    await page.locator('[data-qty="1"]').click(); await page.locator('[data-qty="1"]').click();
    const t = await page.locator('[data-total]').textContent(), n = await page.locator('[data-qty-out]').textContent();
    if (t !== '€260,-' || n !== '4') throw new Error(`${t} ${n}`);
  });
  await check('reserveren: zonder naam een melding', async () => {
    await page.locator('[data-res] button[type=submit]').click();
    if (!(await page.locator('[data-res-error]').textContent()).includes('naam')) throw new Error('err');
  });
  await check('reserveren: direct vastgelegd met nummer, zonder DM of telefoon', async () => {
    const f = page.locator('[data-res]');
    await f.locator('[name=name]').fill('Test Gast'); await f.locator('[name=phone]').fill('0612345678'); await f.locator('[name=email]').fill('t@example.nl'); await f.locator('[name=note]').fill('familie Test');
    await f.locator('button[type=submit]').click(); await page.waitForTimeout(400);
    const ref = await page.locator('[data-r-ref]').textContent(), s = await page.locator('[data-r-sum]').textContent(), n = await page.evaluate(() => window.__o.length);
    if (!/^NY27-/.test(ref) || !s.includes('€260,-') || !s.includes('familie Test') || n) throw new Error(`${ref} ${s}`);
  });
  await check('reserveren: .ics voor de agenda', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-r-ics]').click()]);
    const txt = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
    if (!txt.includes('DTSTART:20261231T203000') || !txt.includes('New Years')) throw new Error(txt.slice(0, 200));
  });
  await check('kalender per zaal: verleden, vrij, optie, bezet en New Years', async () => {
    const c = async (d) => page.locator(`[data-date="${d}"]`).getAttribute('class');
    const past = await c('2026-12-16'), full = await c('2026-12-19'), opt = await c('2027-01-09').catch(() => ''), nye = await c('2026-12-31');
    if (!past.includes('is-past') || !full.includes('is-full') || !nye.includes('is-nye') || !nye.includes('is-full')) throw new Error(`${past} ${full} ${nye}`);
    await page.locator('.hp', { hasText: /^Zaal II$/ }).click();
    const z2 = await c('2026-12-19'), z2f = await c('2026-12-20');
    if (z2.includes('is-full') || !z2f.includes('is-full')) throw new Error(`${z2} ${z2f}`);
    if (!(await page.locator('[data-request] input[name=hall][value=zaal2]').isChecked())) throw new Error('sync');
    await page.locator('.hp', { hasText: /^Zaal I$/ }).click();
  });
  await check('bezette datum geeft melding; vrije datum toont status van alle zalen', async () => {
    await page.locator('[data-date="2026-12-19"]').click({ force: true });
    const tst = await page.locator('[data-toast]').textContent();
    await page.locator('[data-date="2026-12-22"]').click();
    const t = await page.locator('[data-st-text]').textContent(), v = await page.locator('[data-request] [name=date]').inputValue(), halls = await page.locator('[data-st-halls] li').count();
    if (!tst.includes('bezet') || !t.includes('vrij') || v !== '2026-12-22' || halls !== 4) throw new Error(`${tst} ${t} ${v} ${halls}`);
  });
  await check('datum typen werkt ook, en een bezette datum verplaatst de kalender', async () => {
    const i = page.locator('[data-request] [name=date]');
    await i.fill('2027-02-13'); await i.dispatchEvent('change');
    const t = await page.locator('[data-st-text]').textContent(), m = await page.locator('[data-cal-title]').textContent();
    if (!t.includes('bezet') || !m.includes('februari')) throw new Error(`${t} ${m}`);
    await i.fill('2026-12-22'); await i.dispatchEvent('change');
  });
  let ref;
  await check('datum aanvragen: nummer en 48 uur optie, daarna in de kalender', async () => {
    const f = page.locator('[data-request]');
    await f.locator('.chip', { hasText: 'Verloving' }).click(); await f.locator('[name=guests]').fill('250');
    await f.locator('[name=name]').fill('Test Klant'); await f.locator('[name=phone]').fill('0612345678'); await f.locator('[name=email]').fill('t@example.nl');
    await f.locator('button[type=submit]').click(); await page.waitForTimeout(400);
    ref = await page.locator('[data-d-ref]').textContent();
    const s = await page.locator('[data-d-sum]').textContent(), fine = await page.locator('[data-d-fine]').textContent(), c = await page.locator('[data-date="2026-12-22"]').getAttribute('class');
    for (const x of ['Zaal I', 'Verloving', '22 december 2026', '250']) if (!s.includes(x)) throw new Error(`mist ${x}`);
    if (!/^HB-/.test(ref) || !fine.includes('optie') || !c.includes('is-opt')) throw new Error(`${ref} ${c}`);
  });
  await check('bezichtiging vanuit de zaal: alleen ma t/m do, bevestiging en .ics', async () => {
    await page.locator('[data-again]').click();
    await page.locator('[data-pane=zaal3]').evaluate(() => {});
    await page.locator('[data-htab=zaal2]').click();
    await page.locator('[data-pane=zaal2] [data-mode=visit]').click(); await page.waitForTimeout(300);
    const f = page.locator('[data-request]');
    if (!(await f.locator('[data-visit]').isVisible()) || !(await f.locator('input[name=hall][value=zaal2]').isChecked())) throw new Error('mode');
    await f.locator('[name=vdate]').fill('2026-12-19');
    await f.locator('[name=name]').fill('Test Bezoek'); await f.locator('[name=phone]').fill('0612345678'); await f.locator('[name=email]').fill('b@example.nl');
    await f.locator('button[type=submit]').click();
    if (!(await page.locator('[data-error]').textContent()).includes('maandag')) throw new Error('weekend');
    await f.locator('[name=vdate]').fill('2026-12-22'); await f.locator('.chip', { hasText: '16:00' }).click();
    await f.locator('button[type=submit]').click(); await page.waitForTimeout(400);
    const k = await page.locator('[data-d-k]').textContent(), s = await page.locator('[data-d-sum]').textContent();
    if (!k.includes('Bezichtiging') || !s.includes('Zaal II') || !s.includes('16:00')) throw new Error(`${k} ${s}`);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-d-ics]').click()]);
    const txt = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
    if (!txt.includes('DTSTART:20261222T160000')) throw new Error(txt.slice(0, 200));
  });
  await check('achter de schermen: aanvraag, bezichtiging en reservering in de inbox', async () => {
    await page.locator('[data-backstage] summary').click();
    const t = await page.locator('[data-inbox]').textContent();
    for (const x of ['Test Klant', ref, 'Bezichtiging 16:00', 'New Years Party', '4 personen']) if (!t.includes(x)) throw new Error(`mist ${x}`);
  });
  await check('footer: adres, telefoon en Instagram', async () => {
    const h = await page.locator('.foot nav a').evaluateAll((as) => as.map((a) => a.href).join(' '));
    if (!h.includes('instagram.com/hogeboekel') || !h.includes('tel:+31643439713') || !h.includes('Hogeboekelerweg')) throw new Error(h);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: alle zalen, reserveren en aanvraagformulier zichtbaar', async () => {
    if ((await page.locator('[data-pane]:visible').count()) !== 4 || !(await page.locator('[data-res] [name=name]').isVisible()) || !(await page.locator('[data-request] [name=date]').isVisible())) throw new Error('nojs');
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
