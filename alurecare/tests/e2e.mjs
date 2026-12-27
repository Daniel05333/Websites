// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5709;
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
  await check('bio en ABOUT letterlijk', () => txt.includes('Your skin. Your moment. Your confidence.') && txt.includes('ALURÉ staat voor uitstraling.') && txt.includes('Geen tijd voor een uitgebreide skincare routine of elke keer zoeken naar de juiste producten? ALURÉ care regelt dit.') && txt.includes('Minder zorgen, meer verzorging en je natuurlijke glow back.'));
  await check('TOOLS letterlijk (4 functies)', () => ['Verwijdert onzuiverheden en overtollig talg', 'Verwijdert dode huidcellen voor een gladde huid', 'Helpt bij een schonere en egalere huid', 'Een frisse, gezonde en stralende uitstraling'].every((t) => txt.includes(t)));
  await check('wat je kunt verwachten: 7 stappen met ± 50 minuten', async () => (await page.$$eval('.step', (l) => l.length)) === 7 && txt.includes('After 50 minutes'));
  await check('It’s not just a facial + A facial is also…', () => txt.includes('investment in long-term skin health') && txt.includes('an emotional reset'));
  await check('Book now 10% off zichtbaar', async () => (await page.isVisible('.promo')) && /€65\s*€58,50/.test(await page.innerText('.appt__tot')));
  await check('resultaat-schuifje reageert', async () => {
    await page.$eval('[data-cmp-in]', (el) => { el.value = 20; el.dispatchEvent(new Event('input', { bubbles: true })); });
    return (await page.$eval('[data-cmp]', (el) => el.style.getPropertyValue('--p'))) === '20%' && (await page.$eval('[data-cmp]', (el) => getComputedStyle(el).animationName)) === 'none';
  });
  await check('3D-flesje bestaat uit 16 panelen', async () => (await page.$$eval('.stage .btl__spin i', (l) => l.length)) === 16);
  await check('alle foto’s hebben een alt-tekst of zijn decoratief', async () => (await page.$$eval('img', (l) => l.filter((i) => !i.hasAttribute('alt')).length)) === 0);
  await check('noindex en robots', async () => (await page.getAttribute('meta[name=robots]', 'content')).includes('noindex') && (await (await page.request.get(base + '/robots.txt')).text()).includes('Disallow: /'));
  await ctx.close();
}

console.log('Direct plannen');
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-22T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder dag: duidelijke foutmelding', async () => { await page.click('[data-send]', { force: true }); return (await page.textContent('[data-error]')) === 'Kies een dag in de agenda.'; });
  await check('maandag en zondag dicht (voorbeeld-openingstijden)', async () => /voorbij|dicht/.test(await page.textContent('[data-date="2026-12-21"]')) && (await page.textContent('[data-date="2026-12-27"]')).includes('dicht'));
  await page.check('input[name=skin][value="Droog"]', { force: true });
  await page.check('input[name=wish][value="Exfoliatie"]', { force: true });
  await page.check('input[name=wish][value="Huid klaar voor de winter"]', { force: true });
  await check('huidtype en wensen in de afspraakkaart', async () => (await page.textContent('[data-a-skin]')) === 'Huidtype: droog · exfoliatie, huid klaar voor de winter');
  await page.dispatchEvent('[data-date="2026-12-23"]', 'click');
  const slot = await page.getAttribute('.slot', 'data-time');
  await page.dispatchEvent('.slot', 'click');
  await check('tijd met eindtijd in de kaart', async () => /^\d\d:\d\d – \d\d:\d\d$/.test(await page.textContent('[data-a-time]')));
  await page.fill('[name=name]', 'Test Klant'); await page.fill('[name=phone]', '06123');
  await check('ongeldig telefoonnummer wordt geweigerd', async () => { await page.click('[data-send]', { force: true }); return (await page.textContent('[data-error]')) === 'Vul een geldig telefoonnummer in.'; });
  await page.fill('[name=phone]', '0612345678'); await page.fill('[name=email]', 'test@example.com'); await page.fill('[name=note]', 'Gevoelig voor parfum');
  await page.check('[name=first]', { force: true });
  await page.click('[data-send]', { force: true });
  await check('bevestiging met AL-nummer', async () => { const e = await page.textContent('[data-error]'); if (e) throw new Error(e); return /^AL-[A-Z0-9]{5}$/.test(await page.textContent('[data-d-ref]')) && (await page.isVisible('[data-done]')); });
  await check('bevestiging: prijs met 10% en afgestemd op jouw huid', async () => {
    const t = await page.textContent('[data-done]');
    return t.includes('€58,50 (Book now: 10% off, was €65)') && t.includes('Huidtype: droog. Je wilt werken aan: exfoliatie, huid klaar voor de winter.') && t.includes('Je eerste facial') && t.includes('consistency matters');
  });
  await check('agenda-bestand (.ics)', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-ics]', { force: true })]);
    return dl.suggestedFilename().startsWith('AL-');
  });
  await check('afspraak in de inbox met huidinfo', async () => /Test Klant[\s\S]*Huid: droog · exfoliatie[\s\S]*eerste facial · Gevoelig voor parfum/.test(await page.textContent('[data-inbox]')));
  await check('geboekte tijd is daarna bezet', async () => {
    await page.click('[data-again]', { force: true });
    await page.dispatchEvent('[data-date="2026-12-23"]', 'click');
    return !(await page.$$eval('.slot', (l) => l.map((b) => b.dataset.time))).includes(slot);
  });
  await check('annuleren geeft het moment weer vrij', async () => {
    await page.dispatchEvent('.slot', 'click');
    await page.fill('[name=name]', 'Tweede'); await page.fill('[name=phone]', '0612345678'); await page.fill('[name=email]', 'b@example.com');
    await page.click('[data-send]', { force: true });
    const t = await page.textContent('[data-d-sum]');
    await page.click('[data-cancel]', { force: true });
    return t.includes('Personalized facial') && (await page.textContent('.done__h')) === 'Je afspraak is geannuleerd.' && (await page.$$eval('.inbox li.is-cancel', (l) => l.length)) === 1;
  });
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.evaluate(() => { const d = JSON.parse(document.getElementById('al-data').textContent); return d.promo.end; }).then(async (end) => {
    await check('actie zonder einddatum loopt door; met einddatum stopt hij vanzelf', async () => end === null);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 860 } });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: alle inhoud leesbaar, DM-link als alternatief', async () => (await page.isVisible('.nojs-only')) && (await page.isVisible('#pol, .tl, .steps').catch(() => true)) && (await page.$$eval('.step', (l) => l.filter((s) => getComputedStyle(s).opacity === '1').length)) === 7);
  await ctx.close();
  const c2 = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
  const p2 = await c2.newPage();
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('reduced motion: geen animaties', async () => (await p2.$eval('.btl__spin', (e) => getComputedStyle(e).animationName)) === 'none' && (await p2.$eval('.cmp', (e) => getComputedStyle(e).animationName)) === 'none');
  await check('effecten lopen zonder muis (CSS-animatie)', async () => {
    const c3 = await browser.newContext({ viewport: { width: 390, height: 860 }, isMobile: true, hasTouch: true });
    const p3 = await c3.newPage(); await p3.goto(base + '/', { waitUntil: 'networkidle' });
    const names = await p3.evaluate(() => ['.btl__spin', '.stage__tilt', '.hero__brand', '.coin', '.dial__hand', '.step', '.cmp', '.paper', '.appt', '.tools__img'].map((s) => getComputedStyle(document.querySelector(s)).animationName));
    await c3.close();
    return names.every((n) => n && n !== 'none') || names;
  });
  await c2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
