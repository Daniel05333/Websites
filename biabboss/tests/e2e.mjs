// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5686;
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
  for (const p of ['/', '/#voorwaarden', '/404.html']) {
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
  await check('design: eigen BB-logo in nav, hero en footer; 3D-hand met nagels', async () => {
    const logos = await page.locator('img[src$="logo.webp"]').count(), nails = await page.locator('[data-hand="hero"] .nl__top').count(), layers = await page.locator('[data-hand="hero"] .nl i').count();
    if (logos < 4 || nails !== 4 || layers < 20) throw new Error(`${logos} ${nails} ${layers}`);
  });
  await check('prijslijst: exacte prijzen uit de highlight', async () => {
    const rows = await page.locator('.menu__list li').evaluateAll((ls) => ls.map((l) => `${l.querySelector('h3').textContent}=${l.querySelector('.price').textContent}`));
    for (const x of ['BIAB treatment=€55', 'BIAB French / Nail art=€60', 'BIAB tenen=€60', 'Russian manicure=€25', 'Alleen product verwijderen=€10']) if (!rows.includes(x)) throw new Error(`mist ${x}: ${rows}`);
    const t = await page.locator('.menu').textContent();
    if (!t.includes('door mij gezet') || !t.includes('gratis') || !t.includes('door een ander gezet')) throw new Error('nieuwe set');
  });
  await check('prijscalculator: French + door ander gezet = €70', async () => {
    await page.selectOption('[name=calc-t]', 'french'); await page.selectOption('[name=calc-r]', 'ander');
    const v = await page.locator('[data-calc-out]').textContent();
    await page.selectOption('[name=calc-r]', 'eigen');
    const v2 = await page.locator('[data-calc-out]').textContent();
    if (v !== '€70' || v2 !== '€60') throw new Error(`${v} ${v2}`);
  });
  await check('kleuren: kiezen verandert de 3D-nagels en de naam', async () => {
    await page.locator('[data-studio] .sw__i', { hasText: 'Classic red' }).click();
    await page.locator('[data-studio] .seg label', { hasText: 'Square' }).click();
    await page.locator('[data-studio] .seg label', { hasText: 'Witte' }).click();
    const h = page.locator('[data-hand="studio"]');
    const c = await h.evaluate((e) => e.style.getPropertyValue('--c')), shape = await h.getAttribute('data-shape'), fr = await h.evaluate((e) => e.classList.contains('is-french')), n = await page.locator('[data-studio-name]').textContent();
    if (c !== '#9d1f2b' || shape !== 'square' || !fr || !n.includes('Classic red')) throw new Error(`${c} ${shape} ${fr} ${n}`);
  });
  await check('werk: filter Nail art (pijltjes werken)', async () => {
    await page.locator('[data-wtab=art]').click();
    const n = await page.locator('.wks__i:visible').count(), bad = await page.locator('.wks__i:visible:not([data-cat=art])').count();
    await page.locator('[data-wtab=art]').press('ArrowLeft');
    const sel = await page.locator('[data-wtab=french]').getAttribute('aria-selected');
    await page.locator('[data-wtab=all]').click();
    if (!n || bad || sel !== 'true') throw new Error(`${n} ${bad} ${sel}`);
  });
  await check('voor & na: kaart draait om', async () => {
    const b = page.locator('[data-flip]').first();
    await b.click();
    if ((await b.getAttribute('aria-pressed')) !== 'true') throw new Error('flip');
  });
  await check('"Boek met deze look" neemt kleur, vorm en french mee naar de afspraak', async () => {
    await page.locator('[data-take-look]').click(); await page.waitForTimeout(400);
    const ok = await page.locator('[data-book] input[name=color][value=red]').isChecked() && await page.locator('[data-book] input[name=shape][value=square]').isChecked() && await page.locator('[data-book] input[name=french][value=white]').isChecked();
    const treat = await page.locator('input[name=treat][value=french]').isChecked(), look = await page.locator('[data-k-look]').textContent();
    if (!ok || !treat || !(await page.locator('[data-step="1"]').isVisible()) || !look.includes('Classic red')) throw new Error(`${ok} ${treat} ${look}`);
  });
  await check('stap 1: verwijderen door ander telt €10 op, Russian manicure verbergt de vraag', async () => {
    await page.locator('[data-prev]').click();
    await page.locator('.chip', { hasText: 'andere salon' }).click();
    const p = await page.locator('[data-k-price]').textContent();
    await page.locator('.opt', { hasText: 'Russian' }).click();
    const hidden = !(await page.locator('[data-rem]').isVisible()), p2 = await page.locator('[data-k-price]').textContent();
    await page.locator('.opt', { hasText: 'French' }).click();
    if (!p.startsWith('€70') || !hidden || p2 !== '€25') throw new Error(`${p} ${hidden} ${p2}`);
    await page.locator('[data-next]').click(); await page.locator('[data-next]').click();
  });
  await check('stap 3: zonder dag geen verder, zondag dicht, vol geeft melding', async () => {
    await page.locator('[data-next]').click();
    const e = await page.locator('[data-error]').textContent();
    await page.locator('[data-date="2026-12-19"]').click({ force: true });
    const tst = await page.locator('[data-toast]').textContent();
    const sun = await page.locator('[data-date="2026-12-20"]').getAttribute('class'), past = await page.locator('[data-date="2026-12-16"]').getAttribute('class');
    if (!e.includes('dag') || !tst.includes('vol') || !sun.includes('is-closed') || !past.includes('is-past')) throw new Error(`${e} ${tst} ${sun} ${past}`);
  });
  let slot;
  await check('vrije dag: bezette tijden uit, kiezen vult het ticket', async () => {
    await page.locator('[data-date="2026-12-22"]').click();
    const n = await page.locator('[name=time]').count(), off = await page.locator('[name=time]:disabled').count();
    slot = await page.locator('[name=time]:not(:disabled)').first().getAttribute('value');
    await page.locator('.slot', { hasText: slot }).click();
    const w = await page.locator('[data-k-when]').textContent();
    if (n !== 5 || off < 1 || off >= 5 || !w.includes('22 december') || !w.includes(slot)) throw new Error(`${n} ${off} ${w}`);
    await page.locator('[data-book] [name=wish]').fill('liever na 18:00');
  });
  await check('stap 4: e-mail verplicht', async () => {
    await page.locator('[data-next]').click();
    await page.locator('[data-book] [name=name]').fill('Test Klant'); await page.locator('[data-book] [name=phone]').fill('06 12345678'); await page.locator('[data-book] [name=email]').fill('geen-mail');
    await page.locator('[data-next]').click();
    const e = await page.locator('[data-error]').textContent();
    if (!e.includes('e-mail')) throw new Error(e);
    await page.locator('[data-book] [name=email]').fill('test@example.nl');
    await page.locator('[data-next]').click();
  });
  await check('stap 5: overzicht met look, totaal, betaling en akkoord voorwaarden verplicht', async () => {
    const s = await page.locator('[data-sum]').textContent();
    await page.locator('[data-submit]').click();
    const e = await page.locator('[data-error]').textContent();
    for (const x of ['BIAB French / Nail art', 'Classic red', '€70', 'liefst contant', 'liever na 18:00']) if (!s.includes(x)) throw new Error(`mist ${x}: ${s}`);
    if (!e.includes('voorwaarden')) throw new Error(e);
  });
  let ref;
  await check('bevestigen: afspraak direct vast met nummer, zonder DM of Instagram', async () => {
    await page.locator('[data-book] .check', { hasText: 'voorwaarden' }).click({ position: { x: 10, y: 10 } });
    await page.locator('[data-submit]').click(); await page.waitForTimeout(400);
    ref = await page.locator('[data-d-ref]').textContent();
    const n = await page.evaluate(() => window.__o.length);
    if (!(await page.locator('[data-done]').isVisible()) || !/^BB-/.test(ref) || n !== 0) throw new Error(`${ref} ${n}`);
  });
  await check('agenda-bestand (.ics) downloadt', async () => {
    const [d] = await Promise.all([page.waitForEvent('download'), page.locator('[data-ics]').click()]);
    if (!d.suggestedFilename().endsWith('.ics')) throw new Error(d.suggestedFilename());
  });
  await check('achter de schermen: afspraak met look staat in de agenda', async () => {
    await page.locator('[data-backstage] summary').click();
    const t = await page.locator('[data-agenda]').textContent();
    if (!t.includes('Test Klant') || !t.includes(ref) || !t.includes('Classic red')) throw new Error(t);
  });
  await check('afmelden meer dan 24 uur vooraf kan zelf', async () => {
    await page.locator('[data-cancel]').click();
    const t = await page.locator('[data-toast]').textContent();
    if (!t.includes('afgemeld') || !(await page.locator('[data-book]').isVisible())) throw new Error(t);
  });
  await check('geboekte tijd is bezet, na afmelden weer vrij', async () => {
    await page.evaluate(() => localStorage.setItem('bb-bookings', JSON.stringify([{ ref: 'BB-X', treat: 'biab', removal: 'geen', look: { color: 'nude', shape: 'almond', french: 'none' }, date: '2026-12-22', time: '09:30', name: 'X' }])));
    await page.locator('.opt', { hasText: 'BIAB treatment' }).click(); await page.locator('[data-next]').click(); await page.locator('[data-next]').click();
    await page.locator('[data-date="2026-12-22"]').click();
    if (!(await page.locator('[name=time][value="09:30"]').isDisabled())) throw new Error('niet bezet');
  });
  await check('cursus: aanmelden zonder maand geeft melding, certificaat krijgt je naam, daarna bevestiging', async () => {
    const f = page.locator('[data-course]');
    await f.locator('[name=name]').fill('Cursist Test');
    await f.locator('button[type=submit]').click();
    const e = await page.locator('[data-course-error]').textContent(), cert = await page.locator('[data-cert-name]').textContent();
    await f.locator('.mo', { hasText: 'Mrt' }).or(f.locator('.mo', { hasText: 'Maa' })).click(); await f.locator('[name=phone]').fill('0612345678'); await f.locator('[name=email]').fill('c@example.nl');
    await f.locator('button[type=submit]').click(); await page.waitForTimeout(300);
    const r = await page.locator('[data-c-ref]').textContent(), m = await page.locator('[data-c-month]').textContent();
    const t = await page.locator('[data-agenda]').textContent();
    if (!e.includes('maand') || cert !== 'Cursist Test' || !/^BBC-/.test(r) || !m.includes('Maart 2027') || !t.includes('Cursist Test')) throw new Error(`${e} ${cert} ${r} ${m}`);
  });
  await check('voorwaarden: eigen pagina, letterlijke regels, terug naar home', async () => {
    await page.locator('.nav__links a[href="#voorwaarden"]').click(); await page.waitForTimeout(400);
    const home = await page.locator('#prijzen').isVisible(), t = await page.locator('#voorwaarden').textContent(), title = await page.title();
    for (const x of ['uiterlijk 24 uur', '50%', 'vijftien minuten', 'Het liefst contant', 'Kom alleen naar de afspraak']) if (!t.includes(x)) throw new Error(`mist ${x}`);
    if (home || !title.startsWith('Voorwaarden')) throw new Error(`${home} ${title}`);
    await page.locator('#voorwaarden .back').click(); await page.waitForTimeout(300);
    if (!(await page.locator('#prijzen').isVisible())) throw new Error('terug');
  });
  await check('voorwaarden-link in de afspraak opent de voorwaarden-pagina', async () => {
    await page.goto(base + '/#vw-1'); await page.waitForTimeout(400);
    if (!(await page.locator('#vw-1').isVisible()) || (await page.locator('#prijzen').isVisible())) throw new Error('vw-1');
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, prijslijst, alle stappen, voor & na en voorwaarden zichtbaar', async () => {
    if (!(await page.locator('.hero__h').isVisible()) || !(await page.locator('.menu').isVisible())) throw new Error('titel/prijs');
    for (const n of [0, 1, 2, 3, 4]) if (!(await page.locator(`[data-step="${n}"]`).isVisible())) throw new Error(`stap ${n}`);
    if (!(await page.locator('.flip__b img').first().isVisible()) || !(await page.locator('#voorwaarden .vw-h').isVisible())) throw new Error('na/voorwaarden');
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
