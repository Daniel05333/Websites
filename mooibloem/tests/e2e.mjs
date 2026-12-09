// Browsertests op ./public met Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5668;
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
  await check('hero: pioenroos bloeit open en kleurt rood tijdens scrollen', async () => {
    await page.waitForTimeout(800);
    const red = () => page.locator('[data-bloom]').evaluate((c) => { const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < x.length; i += 16) if (x[i + 3] > 200 && x[i] > 110 && x[i + 1] < 70) n++; return n; });
    const a = await red(), b0 = await page.locator('[data-bloom]').getAttribute('data-bloom');
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(1800);
    const b = await red(), b1 = await page.locator('[data-bloom]').getAttribute('data-bloom');
    if (!(b > a + 500) || !(+b1 > +b0 + 0.3)) throw new Error(`rood ${a} → ${b}, bloei ${b0} → ${b1}`);
  });
  await check('stylings: filter Henna night toont alleen henna-opstellingen', async () => {
    await page.locator('[data-f=henna]').click();
    const v = await page.evaluate(() => [...document.querySelectorAll('[data-setups] > li')].filter((l) => !l.hidden).map((l) => l.dataset.occ));
    if (v.length < 3 || v.some((o) => !o.includes('henna'))) throw new Error(v.join('|'));
    await page.locator('[data-f=alle]').click();
  });
  await check('“Kies deze styling” zet Light Waves in de aanvraag', async () => {
    await page.locator('[data-pick=waves]').click();
    if ((await page.locator('[name=setup]').inputValue()) !== 'waves' || (await page.locator('[data-pick=waves]').getAttribute('aria-pressed')) !== 'true') throw new Error('niet gekozen');
  });
  await check('extra’s aantikken: candy wall en neon bord gaan mee', async () => {
    await page.locator('[data-extra=candy]').click(); await page.locator('[data-extra=neon]').click();
    const t = await page.locator('[data-preview]').textContent();
    if (!t.includes('Neon bord') || !t.includes('Candy wall')) throw new Error(t);
  });
  await check('galerij schuift in 3D door de zaal tijdens scrollen', async () => {
    const top = await page.evaluate(() => document.querySelector('[data-gal]').offsetTop);
    await page.evaluate((y) => scrollTo(0, y), top); await page.waitForTimeout(800);
    const a = +(await page.locator('[data-gal]').getAttribute('data-x'));
    await page.evaluate((y) => scrollTo(0, y + innerHeight * 1.2), top); await page.waitForTimeout(1200);
    const b = +(await page.locator('[data-gal]').getAttribute('data-x'));
    if (!(a - b > 300)) throw new Error(`${a} → ${b}`);
  });
  await check('lightbox opent en bladert met de pijltjes', async () => {
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-gal]').offsetTop)); await page.waitForTimeout(1200);
    await page.locator('[data-zoom]').nth(1).click();
    const c1 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('ArrowRight');
    const c2 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('Escape');
    if (!c1.includes('2 / 16') || !c2.includes('3 / 16')) throw new Error(`${c1} | ${c2}`);
  });
  await check('kalender: geboekte datum geeft “al geboekt”, vrije datum wordt gekozen', async () => {
    await page.locator('[data-day="2026-12-19"]').click();
    if (!(await page.locator('[data-cal-status]').textContent()).includes('al geboekt')) throw new Error('busy');
    if (await page.locator('[name=date]').inputValue()) throw new Error('busy gekozen');
    await page.locator('[data-cal-next]').click(); await page.locator('[data-cal-next]').click();
    if (!(await page.locator('[data-cal-title]').textContent()).includes('februari 2027')) throw new Error('maand');
    await page.locator('[data-day="2027-02-20"]').click();
    if (!(await page.locator('[data-cal-status]').textContent()).includes('nog vrij') || (await page.locator('[name=date]').inputValue()) !== '2027-02-20') throw new Error('vrij');
  });
  await check('verleden data zijn niet te kiezen', async () => {
    await page.locator('[data-cal-prev]').click(); await page.locator('[data-cal-prev]').click();
    if (!(await page.locator('[data-day="2026-12-08"]').isDisabled()) || !(await page.locator('[data-cal-prev]').isDisabled())) throw new Error('niet uit');
  });
  await check('aanvraag zonder naam en telefoon geeft een melding', async () => {
    await page.locator('[data-form="aanvraag"] button[type=submit]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('naam') || !t.includes('telefoon') || t.includes('datum')) throw new Error(t);
  });
  await check('aanvraag compleet: gekopieerd en Instagram opent', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    const f = page.locator('[data-form="aanvraag"]');
    await f.locator('.chips span', { hasText: 'Bruiloft' }).click();
    await f.locator('[name=place]').fill('Rotterdam'); await f.locator('[name=guests]').fill('250');
    await f.locator('[name=name]').fill('Test (voorbeeld)'); await f.locator('[name=phone]').fill('06 12345678');
    await f.locator('button[type=submit]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''); const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/mooibloemevents')) throw new Error(url);
    for (const t of ['zaterdag 20 februari 2027', 'Gelegenheid: Bruiloft', 'Styling: Light Waves', 'Neon bord, Candy wall', 'Rotterdam', 'ongeveer 250', 'Test (voorbeeld)']) if (!clip.includes(t)) throw new Error(`mist: ${t}`);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, stylings en galerij zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.setup').first().isVisible()) || !(await page.locator('.gshot img').first().isVisible())) throw new Error('onzichtbaar');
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
