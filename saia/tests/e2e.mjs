// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5684;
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
  for (const p of ['/', '/#academy', '/404.html']) {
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
  await check('hero: 3D SAiA-wordmark en tagline', async () => {
    const layers = await page.locator('.emboss__l').count(), t = await page.locator('h1').first().textContent();
    if (layers < 10 || !t.includes('natural beauty')) throw new Error(`${layers} ${t}`);
  });
  await check('behandelingen: van PMU tot hydrafacial, elk met uitleg en prijsplek', async () => {
    const t = await page.locator('#behandelingen').evaluate((e) => e.textContent);
    for (const s of ['PMU lipblush', 'PMU ombre brows', 'Deepclean facial', 'Microneedling', 'Skinboosters', 'Hydrafacial', 'PDRN microneedling', 'Brow lamination']) if (!t.includes(s)) throw new Error(`mist ${s}`);
    if ((await page.locator('.tr').count()) !== (await page.locator('.tr .price').count())) throw new Error('prijs ontbreekt');
    if ((await page.locator('.tr__how').count()) !== 9) throw new Error('uitleg');
  });
  await check('tabs: PMU toont alleen PMU (pijltjes werken)', async () => {
    await page.locator('[data-tab=pmu]').click();
    const vis = await page.locator('.tr:visible').count();
    await page.locator('[data-tab=pmu]').press('ArrowRight');
    const sel = await page.locator('[data-tab=brows]').getAttribute('aria-selected');
    await page.locator('[data-tab=all]').click();
    if (vis !== 2 || sel !== 'true') throw new Error(`${vis} ${sel}`);
  });
  await check('PDRN: poriën, littekens, fijne lijntjes', async () => {
    const t = await page.locator('#pdrn').textContent();
    if (!t.includes('Vergrote poriën') || !t.includes('Littekens') || !t.includes('Fijne lijntjes')) throw new Error(t);
  });
  await check('werk: filter Brows', async () => {
    await page.locator('[data-wtab=brows]').click();
    const n = await page.locator('.wks__i:visible').count(), bad = await page.locator('.wks__i:visible:not([data-cat=brows])').count();
    await page.locator('[data-wtab=all]').click();
    if (!n || bad) throw new Error(`${n} ${bad}`);
  });
  await check('salonbeleid: alle 12 punten, 24 uur en 50%', async () => {
    const n = await page.locator('.pl').count(), t = await page.locator('#beleid').evaluate((e) => e.textContent);
    if (n !== 12 || !t.includes('24 uur') || !t.includes('50%') || !t.includes('15 minuten') || !t.includes('één jaar geldig')) throw new Error(n);
  });
  await check('"Boek Hydrafacial" kiest de behandeling en springt naar stap 2', async () => {
    await page.locator('[data-pick=hydrafacial]').first().click(); await page.waitForTimeout(400);
    if (!(await page.locator('input[name=treat][value=hydrafacial]').isChecked()) || !(await page.locator('[data-step="1"]').isVisible()) || !(await page.locator('[data-k-treat]').textContent()).includes('Hydrafacial')) throw new Error('pick');
  });
  await check('stap 2: zonder dag geen verder, zondag dicht, volgeboekt geeft melding', async () => {
    await page.locator('[data-next]').click();
    const e = await page.locator('[data-error]').textContent();
    await page.locator('[data-date="2026-12-19"]').click({ force: true });
    const tst = await page.locator('[data-toast]').textContent();
    const sun = await page.locator('[data-date="2026-12-13"]').getAttribute('class'), past = await page.locator('[data-date="2026-12-08"]').getAttribute('class');
    if (!e.includes('dag') || !tst.includes('volgeboekt') || !sun.includes('is-closed') || !past.includes('is-past')) throw new Error(`${e} ${tst} ${sun} ${past}`);
  });
  let slot;
  await check('vrije dag: tijden met bezette tijden uit, kiezen vult het ticket', async () => {
    await page.locator('[data-date="2026-12-17"]').click();
    const n = await page.locator('[name=time]').count(), off = await page.locator('[name=time]:disabled').count();
    slot = await page.locator('[name=time]:not(:disabled)').first().getAttribute('value');
    await page.locator('.slot', { hasText: slot }).click();
    const w = await page.locator('[data-k-when]').textContent();
    if (n !== 6 || off < 1 || off >= 6 || !w.includes('17 december') || !w.includes(slot)) throw new Error(`${n} ${off} ${w}`);
  });
  await check('stap 3: e-mail verplicht', async () => {
    await page.locator('[data-next]').click();
    await page.locator('[data-book] [name=name]').fill('Test Klant'); await page.locator('[data-book] [name=phone]').fill('06 12345678'); await page.locator('[data-book] [name=email]').fill('geen-mail');
    await page.locator('[data-next]').click();
    const e = await page.locator('[data-error]').textContent();
    if (!e.includes('e-mail')) throw new Error(e);
    await page.locator('[data-book] [name=email]').fill('test@example.nl'); await page.locator('[data-book] [name=medical]').fill('gevoelige huid');
    await page.locator('[data-next]').click();
  });
  await check('stap 4: overzicht en akkoord salonbeleid verplicht', async () => {
    const s = await page.locator('[data-sum]').textContent();
    await page.locator('[data-submit]').click();
    const e = await page.locator('[data-error]').textContent();
    if (!s.includes('Hydrafacial') || !s.includes('gevoelige huid') || !e.includes('salonbeleid')) throw new Error(`${s} ${e}`);
  });
  let ref;
  await check('bevestigen: in-site bevestiging met boekingsnummer, geen DM of Instagram', async () => {
    await page.locator('[data-book] .check', { hasText: 'salonbeleid' }).click({ position: { x: 10, y: 10 } });
    await page.locator('[data-submit]').click(); await page.waitForTimeout(400);
    ref = await page.locator('[data-d-ref]').textContent();
    const n = await page.evaluate(() => window.__o.length);
    if (!(await page.locator('[data-done]').isVisible()) || !/^SAIA-/.test(ref) || n !== 0) throw new Error(`${ref} ${n}`);
  });
  await check('agenda-bestand (.ics) downloadt', async () => {
    const [d] = await Promise.all([page.waitForEvent('download'), page.locator('[data-ics]').click()]);
    if (!d.suggestedFilename().endsWith('.ics')) throw new Error(d.suggestedFilename());
  });
  await check('achter de schermen: boeking staat in SAIA-agenda', async () => {
    await page.locator('[data-backstage] summary').click();
    const t = await page.locator('[data-agenda]').textContent();
    if (!t.includes('Test Klant') || !t.includes(ref) || !t.includes('gevoelige huid')) throw new Error(t);
  });
  await check('geboekte tijd is daarna bezet', async () => {
    await page.locator('[data-again]').click();
    await page.locator('.opt', { hasText: 'Deepclean' }).click(); await page.locator('[data-next]').click();
    await page.locator('[data-date="2026-12-17"]').click();
    if (!(await page.locator(`[name=time][value="${slot}"]`).isDisabled())) throw new Error('niet bezet');
  });
  await check('academy: aparte pagina met fully booked en aanmelden', async () => {
    await page.locator('.nav__ac').click(); await page.waitForTimeout(500);
    const home = await page.locator('#behandelingen').isVisible(), t = await page.locator('#academy').textContent(), title = await page.title();
    if (home || !t.includes('fully booked') || !t.includes('3-daagse') || !title.includes('Academy')) throw new Error(`${home} ${title}`);
  });
  await check('academy: aanmelden zonder maand geeft melding, daarna bevestiging', async () => {
    const f = page.locator('[data-ac]');
    await f.locator('[name=name]').fill('Cursist Test');
    await f.locator('button[type=submit]').click();
    const e = await page.locator('[data-ac-error]').textContent(), cert = await page.locator('[data-cert-name]').textContent();
    await f.locator('.mo', { hasText: 'Maart' }).click(); await f.locator('[name=phone]').fill('0612345678'); await f.locator('[name=email]').fill('c@example.nl');
    await f.locator('button[type=submit]').click(); await page.waitForTimeout(300);
    const r = await page.locator('[data-a-ref]').textContent(), m = await page.locator('[data-a-month]').textContent();
    if (!e.includes('maand') || cert !== 'Cursist Test' || !/^ACA-/.test(r) || m !== 'Maart 2027') throw new Error(`${e} ${cert} ${r} ${m}`);
  });
  await check('terug naar home: aanmelding staat ook in de agenda', async () => {
    await page.locator('[data-ac-done] a').click(); await page.waitForTimeout(400);
    const t = await page.locator('[data-agenda]').textContent();
    if (!(await page.locator('#behandelingen').isVisible()) || !t.includes('Cursist Test')) throw new Error(t);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, behandelingen, alle stappen en Academy zichtbaar', async () => {
    if (!(await page.locator('.hero__h').isVisible()) || !(await page.locator('.tr img').first().isVisible())) throw new Error('titel/werk');
    for (const n of [0, 1, 2, 3]) if (!(await page.locator(`[data-step="${n}"]`).isVisible())) throw new Error(`stap ${n}`);
    if (!(await page.locator('#academy .ac-h').isVisible())) throw new Error('academy');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  const errs = []; p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero statisch en zichtbaar, geen fouten', async () => {
    if (!(await p2.locator('.hero__h').isVisible()) || errs.length) throw new Error(errs.join());
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
