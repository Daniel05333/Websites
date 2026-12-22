// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5704;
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

console.log('Inhoud');
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-22T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const txt = await page.textContent('body');
  await check('alle vijf behandelingen met prijs', async () => (await page.$$eval('.plist li', (l) => l.length)) === 5 && /Korean Lash Lift \+ Tint[\s\S]*€45/.test(txt));
  await check('prijzen gemarkeerd als voorbeeld', () => /Voorbeeldprijzen/.test(txt));
  await check('reviews zijn duidelijk voorbeeldkaarten', async () => (await page.$$eval('.rev__tag', (l) => l.filter((x) => x.textContent === 'Voorbeeld').length)) === 3);
  await check('nazorgtips letterlijk (8 regels)', async () => (await page.$$eval('.clip__l li', (l) => l.length)) === 8 && txt.includes('Gebruik de eerste 24 uur geen producten op je wenkbrauwen') && txt.includes('(Vraag naar onze aanbevolen serums!)'));
  await check('Over mij-tekst letterlijk', () => txt.includes('Hi! Ik ben Seyma Köse, gecertificeerd Make-up Artist en gespecialiseerd in Korean Lash Lift & Brow Lamination.'));
  await check('resultaten filteren', async () => {
    await page.click('[data-filter="brow"]');
    const n = await page.$$eval('.gal__i', (l) => l.filter((x) => !x.hidden).length);
    await page.click('[data-filter="all"]');
    return n === 3;
  });
  await check('nazorg-timer rekent 24 uur', async () => {
    await page.fill('[data-timer-in]', '2026-12-22T10:00');
    return /woensdag 23 december om 10:00/.test(await page.textContent('[data-timer-out]'));
  });
  await check('noindex en robots', async () => (await page.getAttribute('meta[name=robots]', 'content')).includes('noindex') && (await (await page.request.get(base + '/robots.txt')).text()).includes('Disallow: /'));
  await ctx.close();
}

console.log('Direct boeken');
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-22T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder keuze: duidelijke foutmelding', async () => { await page.click('[data-send]', { force: true }); return (await page.textContent('[data-error]')) === 'Kies eerst een behandeling.'; });
  await check('"Boek" bij prijs vinkt behandeling aan', async () => { await page.click('[data-pick="kll"]', { force: true }); return page.isChecked('input[value="kll"]'); });
  await check('totaal en duur rekenen mee', async () => {
    await page.check('input[value="bl"]', { force: true });
    return (await page.textContent('[data-total]')) === '€85' && (await page.textContent('[data-a-dur]')) === '1 uur 45 min';
  });
  await check('verleden dagen en zondag zijn niet kiesbaar', async () => (await page.getAttribute('[data-date="2026-12-21"]', 'aria-disabled')) === 'true' && (await page.getAttribute('[data-date="2026-12-27"]', 'aria-disabled')) === 'true');
  await check('vandaag: alleen tijden vanaf 2 uur vooruit', async () => {
    if (await page.getAttribute('[data-date="2026-12-22"]', 'aria-disabled')) return true;
    await page.click('[data-date="2026-12-22"]', { force: true });
    const t = await page.$$eval('.slot', (l) => l.map((b) => b.dataset.time));
    return t.every((x) => x >= '14:00');
  });
  await check('locatie Gronau in de kaart', async () => { await page.check('input[value="gronau"]', { force: true }); return (await page.textContent('[data-a-place]')) === 'Gronau'; });
  await page.click('[data-date="2026-12-23"]', { force: true });
  const slot = await page.$eval('.slot', (b) => b.dataset.time);
  await page.click('.slot', { force: true });
  await check('ongeldige telefoon wordt geweigerd', async () => {
    await page.fill('[name=name]', 'Test Klant'); await page.fill('[name=phone]', '0612'); await page.fill('[name=email]', 'test@example.com');
    await page.click('[data-send]', { force: true });
    return (await page.textContent('[data-error]')).includes('telefoonnummer');
  });
  await page.fill('[name=phone]', '0612345678');
  await page.click('[data-send]', { force: true });
  await check('bevestiging met SK-nummer', async () => { const e = await page.textContent('[data-error]'); if (e) throw new Error(e); return true; });
  await check('bevestiging zichtbaar', async () => /^SK-[A-Z0-9]{5}$/.test(await page.textContent('[data-d-ref]')) && (await page.isVisible('[data-done]')));
  await check('bevestiging toont nazorgtips van beide behandelingen', async () => (await page.$$eval('[data-d-care-l] li', (l) => l.length)) === 8);
  await check('agenda-bestand (.ics)', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-ics]', { force: true })]);
    return dl.suggestedFilename().startsWith('SK-');
  });
  await check('geboekt tijdstip is daarna bezet', async () => {
    await page.click('[data-again]', { force: true });
    await page.check('input[value="kll"]', { force: true }); await page.check('input[value="bl"]', { force: true });
    await page.click('[data-date="2026-12-23"]', { force: true });
    return !(await page.$$eval('.slot', (l) => l.map((b) => b.dataset.time))).includes(slot);
  });
  await check('afspraak in de inbox van Seyma', async () => /Test Klant/.test(await page.textContent('[data-inbox]')));
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 860 } });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: inhoud zichtbaar, DM-link als alternatief', async () => (await page.isVisible('.clip')) && (await page.isVisible('.nojs-only')) && !(await page.isVisible('.filters')));
  await ctx.close();
  const c2 = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
  const p2 = await c2.newPage();
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('reduced motion: geen animaties', async () => (await p2.$eval('.coin__spin', (e) => getComputedStyle(e).animationName)) === 'none');
  await check('effecten lopen zonder muis (CSS-animatie)', async () => {
    const c3 = await browser.newContext({ viewport: { width: 390, height: 860 }, isMobile: true, hasTouch: true });
    const p3 = await c3.newPage(); await p3.goto(base + '/', { waitUntil: 'networkidle' });
    const names = await p3.evaluate(() => ['.coin__spin', '.stage__tilt', '.clip', '.appt', '.cat'].map((s) => getComputedStyle(document.querySelector(s)).animationName));
    await c3.close();
    return names.every((n) => n && n !== 'none');
  });
  await c2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
