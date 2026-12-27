// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5691;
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
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-18T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
  await check('design: crème en bruin, eigen logo, 3D-cookie met dikte en baan', async () => {
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const logo = await page.locator('img[src$="logo.webp"]').count(), layers = await page.locator('.coin__l').count(), orbit = await page.locator('.orbit__c').count();
    if (bg !== 'rgb(243, 234, 219)' || logo < 3 || layers < 8 || orbit !== 6) throw new Error(`${bg} ${logo} ${layers} ${orbit}`);
  });
  await check('3D beweegt vanzelf in CSS (zonder muis): cookie, baan, kaarten, doos', async () => {
    for (const s of ['.coin__spin', '.orbit', '.stage__tilt', '.ck__disc', '.cube', '.obox', '.pola--a']) {
      const a = await page.locator(s).first().evaluate((e) => getComputedStyle(e).animationName);
      if (!a || a === 'none') throw new Error(`${s} staat stil`);
    }
    const t0 = await page.locator('.orbit').evaluate((e) => getComputedStyle(e).transform);
    await page.waitForTimeout(700);
    if (t0 === await page.locator('.orbit').evaluate((e) => getComputedStyle(e).transform)) throw new Error('geen beweging');
  });
  await check('alle 7 cookies met uitleg en prijs', async () => {
    const n = await page.locator('.ck:not(.ck--mix)').count();
    const names = await page.locator('.ck:not(.ck--mix) .ck__n').allTextContents();
    const d = await page.locator('.ck:not(.ck--mix) .ck__d').allTextContents(), p = await page.locator('.ck:not(.ck--mix) .ck__p').allTextContents();
    for (const x of ['Biscoff', 'Oreo', 'Brownie', 'Raspberry', 'M&M', 'Chocolate chip', 'Broockie']) if (!names.includes(x)) throw new Error(`mist ${x}`);
    if (n !== 7 || d.some((x) => x.length < 40) || p.some((x) => x !== '€3,50')) throw new Error(`${n} ${p}`);
  });
  await check('verzending: heel Nederland, stappen, kosten en gratis-grens', async () => {
    const t = await page.locator('#verzending').textContent();
    for (const x of ['heel Nederland', 'Apart verpakt', '€6,95', 'vanaf 12 cookies', 'voorbeelden']) if (!t.includes(x)) throw new Error(`mist ${x}`);
    if ((await page.locator('.route li').count()) !== 4) throw new Error('stappen');
  });
  await check('"In mijn box" vult de box en de teller in de nav', async () => {
    await page.locator('[data-add="biscoff"]').click(); await page.locator('[data-add="oreo"]').click();
    const c = await page.locator('[data-count]').textContent(), on = await page.locator('[data-tray] .slot.is-on').count();
    if (c !== '2' || on !== 2) throw new Error(`${c} ${on}`);
  });
  await check('minimaal 4 cookies voor je kunt bestellen', async () => {
    await page.locator('[data-send]').click();
    const e = await page.locator('[data-error]').textContent();
    if (!e.includes('minimaal 4')) throw new Error(e);
  });
  await check('prijs en verzending tellen live op, gratis vanaf 12', async () => {
    await page.locator('.chip[data-mix="4"]').click();
    let t = await page.locator('[data-s-tot]').textContent();
    if (t !== '€20,95') throw new Error(t);
    await page.locator('.chip[data-mix="12"]').click();
    t = await page.locator('[data-s-tot]').textContent(); const s = await page.locator('[data-s-ship]').textContent();
    if (t !== '€42,00' || s !== 'gratis') throw new Error(`${t} ${s}`);
    await page.locator('[data-q="biscoff"][data-d="-1"]').click();
    if ((await page.locator('[data-s-tot]').textContent()) !== '€45,45') throw new Error('11 cookies');
  });
  await check('"Alle smaken" in de menukaart zet 7 cookies klaar', async () => {
    await page.locator('.ck--mix [data-mix]').click();
    const lines = await page.locator('[data-s-lines] li').count();
    if (lines !== 7 || (await page.locator('[data-count]').textContent()) !== '7') throw new Error(`${lines}`);
  });
  await check('bakdagen: donderdagen, gesloten na de deadline', async () => {
    const days = await page.locator('.bday').evaluateAll((b) => b.map((x) => x.dataset.day));
    if (days.join() !== '2026-12-24,2026-12-31,2027-01-07,2027-01-14') throw new Error(days.join());
    if (await page.locator('.bday[aria-disabled]').count()) throw new Error('vandaag is alles nog open');
  });
  await check('zonder bakdag of met foute postcode geen bestelling', async () => {
    await page.locator('[data-send]').click();
    if (!(await page.locator('[data-error]').textContent()).includes('bakdag')) throw new Error('bakdag');
    await page.locator('.bday[data-day="2026-12-24"]').click();
    await page.locator('[name=name]').fill('Test Klant'); await page.locator('[name=email]').fill('t@example.nl');
    await page.locator('[name=zip]').fill('12345'); await page.locator('[name=nr]').fill('12');
    await page.locator('[name=street]').fill('Bakkerstraat'); await page.locator('[name=city]').fill('Utrecht');
    await page.locator('[data-send]').click();
    if (!(await page.locator('[data-error]').textContent()).includes('postcode')) throw new Error('postcode');
  });
  let ref;
  await check('bestellen: direct bevestigd met nummer, zonder DM', async () => {
    await page.locator('[name=zip]').fill('3511ab');
    await page.locator('.chk').click(); await page.locator('[name=card]').fill('Fijne verjaardag!');
    await page.locator('[data-send]').click(); await page.waitForTimeout(300);
    ref = await page.locator('[data-d-ref]').textContent();
    const s = await page.locator('[data-d-sum]').textContent();
    for (const x of ['1× Biscoff', 'donderdag 24 december', 'vrijdag 25 december', 'Bakkerstraat 12, 3511 AB Utrecht', '€31,45', 'Fijne verjaardag!']) if (!s.includes(x)) throw new Error(`mist ${x}: ${s}`);
    if (!/^MC-/.test(ref) || (await page.evaluate(() => window.__o.length))) throw new Error(ref);
  });
  await check('achter de schermen: bestelling en bakplanning per smaak', async () => {
    await page.locator('[data-backstage] summary').click();
    const t = await page.locator('[data-inbox]').textContent(), pl = await page.locator('[data-plan]').textContent();
    if (!t.includes(ref) || !t.includes('cadeau') || !pl.includes('7 cookies') || !pl.includes('1× Broockie')) throw new Error(`${t} | ${pl}`);
  });
  await check('nog een box: formulier weer leeg', async () => {
    await page.locator('[data-again]').click();
    if ((await page.locator('[data-s-n]').textContent()) !== '0 cookies' || !(await page.locator('[data-order]').isVisible())) throw new Error('reset');
  });
  await check('na de deadline is die bakdag dicht', async () => {
    await page.clock.setFixedTime(new Date('2026-12-23T09:00:00')); await page.reload({ waitUntil: 'networkidle' });
    const first = page.locator('.bday').first();
    if ((await first.getAttribute('data-day')) !== '2026-12-24' || (await first.getAttribute('aria-disabled')) !== 'true') throw new Error('open');
  });
  await check('footer: e-mail, Instagram en TikTok', async () => {
    const h = await page.locator('.foot nav a').evaluateAll((as) => as.map((a) => a.href).join(' '));
    if (!h.includes('mailto:mycookies.nl@outlook.com') || !h.includes('instagram.com/mycookies.nl') || !h.includes('tiktok.com/@mycookies.nl')) throw new Error(h);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: cookies, prijzen, verzending en mail-link zichtbaar; 3D beweegt toch', async () => {
    if ((await page.locator('.ck__p:visible').count()) !== 8 || !(await page.locator('#verzending .facts').isVisible()) || !(await page.locator('.nojs-only a[href^="mailto"]').isVisible())) throw new Error('nojs');
    const a = await page.locator('.coin__spin').evaluate((e) => getComputedStyle(e).animationName);
    if (a === 'none') throw new Error('stil');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  const errs = []; p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero zichtbaar, geen fouten', async () => {
    if (!(await p2.locator('.hero__h').isVisible()) || errs.length) throw new Error(errs.join());
    const anim = await p2.locator('.coin__spin').evaluate((e) => getComputedStyle(e).animationName);
    if (anim !== 'none') throw new Error('animatie loopt ondanks minder beweging');
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
