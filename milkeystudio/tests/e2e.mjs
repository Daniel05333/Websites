// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5706;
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
  await check('prijslijst klopt met de story', async () => {
    const rows = await page.$$eval('.pl li', (l) => l.map((li) => li.querySelector('.pl__n').textContent.trim() + '=' + li.querySelector('.pl__p').innerText.replace(/\s+/g, ' ').trim()));
    const want = ['Buildergel + Russian manicure=€50', 'Russian manicure=€25', 'Japanese manicure (natuurlijke nagels)=€25', 'Builder gel removal (alleen builder gel van Milkey Studio)=€15', 'French=€5', 'Milkey Mini Spa (moeder-dochter)=€30', 'Fake Blow Out=€20'];
    const miss = want.filter((w) => !rows.includes(w)); if (miss.length) throw new Error(miss.join(' | ')); return rows.length === 10;
  });
  await check('December Deal zichtbaar in december (€55 → €45, €40 → €35)', async () => (await page.isVisible('.deal--wide')) && /€55\s*€45/.test(await page.innerText('.deal--wide')) && /€40\s*€35/.test(await page.innerText('.deal--wide')));
  await check('behandelteksten letterlijk', () => txt.includes('Met behulp van sjablonen worden de nagels met buildergel verlengd') && txt.includes('We werken met de luxe TGB spa-verzorgingslijn') && txt.includes('zonder telefoons of iPads'));
  await check('drink menu compleet (12 drankjes)', async () => (await page.$$eval('.dl li', (l) => l.length)) === 12 && (await page.$$eval('.drink', (l) => l.length)) === 12);
  await check('7 policy-tabs, één paneel zichtbaar', async () => (await page.$$eval('[role=tab]', (l) => l.length)) === 7 && (await page.$$eval('.pol__p', (l) => l.filter((p) => p.offsetParent).length)) === 1);
  await check('tab wisselen met klik en pijltjestoets', async () => {
    await page.click('#tab-garantie');
    const a = await page.isVisible('#pol-garantie') && (await page.textContent('#pol-garantie')).includes('Na 5 dagen vervalt de garantie.');
    await page.focus('#tab-garantie'); await page.keyboard.press('ArrowDown');
    return a && (await page.isVisible('#pol-eerste')) && (await page.evaluate(() => document.activeElement.id)) === 'tab-eerste';
  });
  await check('policies letterlijk (annuleren, huisregels, mini spa)', () => txt.includes('Afspraken kunnen tot 24 uur van tevoren kosteloos worden geannuleerd of gewijzigd.') && txt.includes('Onderhandelen over prijzen is niet mogelijk.') && txt.includes('Per afspraak mag er één kindje meekomen.'));
  await check('echte review uit de highlight, niet verzonnen', () => txt.includes('oprecht heb me eigen nagels nog nooit zo erg zien shinen') && txt.includes('Hygiene'));
  await check('3D-beker bestaat uit 16 panelen', async () => (await page.$$eval('.stage .mcup__spin i', (l) => l.length)) === 16);
  await check('noindex en robots', async () => (await page.getAttribute('meta[name=robots]', 'content')).includes('noindex') && (await (await page.request.get(base + '/robots.txt')).text()).includes('Disallow: /'));
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2027-01-05T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('na 31 december verdwijnt de deal vanzelf', async () => !(await page.isVisible('.deal--wide')) && (await page.innerText('.pl li:nth-child(2) .pl__p')).trim() === '€55');
  await ctx.close();
}

console.log('Direct plannen');
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-22T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder keuze: duidelijke foutmelding', async () => { await page.click('[data-send]', { force: true }); return (await page.textContent('[data-error]')) === 'Kies eerst een behandeling.'; });
  await check('Luxury Hand Spa en French alleen bij buildergel', async () => {
    await page.check('input[value="halal"]', { force: true });
    return (await page.isDisabled('input[value="spa"]')) && (await page.isDisabled('input[value="french"]')) && !(await page.isDisabled('input[value="mini"]'));
  });
  await check('hand spa toevoegen vanuit de prijslijst zet buildergel erbij', async () => {
    await page.click('.pl [data-pick-x="spa"]', { force: true });
    return (await page.isChecked('input[value="bg"]')) && (await page.isChecked('input[value="spa"]')) && (await page.textContent('[data-total]')) === '€60';
  });
  await check('December Deal in het totaal (New Set €45)', async () => {
    await page.click('.pl [data-pick="bgv"]', { force: true });
    return (await page.textContent('[data-total]')) === '€55' && /bespaart €10/.test(await page.textContent('[data-save]'));
  });
  await check('afspraak in januari: normale prijs', async () => {
    await page.click('[data-wk="1"]', { force: true }); await page.click('[data-wk="1"]', { force: true });
    await page.click('[data-date="2027-01-05"]', { force: true });
    const t = await page.textContent('[data-total]');
    await page.click('[data-wk="-1"]', { force: true }); await page.click('[data-wk="-1"]', { force: true });
    return t === '€65';
  });
  await check('melkkeuze bij de pink cold foam matcha', async () => {
    await page.check('input[value="Iced strawberry pink cold foam matcha"]', { force: true });
    await page.check('input[value="vanillemelk"]', { force: true });
    return (await page.isVisible('[data-milk]')) && (await page.textContent('[data-a-drink]')) === 'Iced strawberry pink cold foam matcha met vanillemelk';
  });
  await check('eerste afspraak: vraag naar product op de nagels', async () => { await page.check('[name=first]', { force: true }); return page.isVisible('[data-first]'); });
  await page.check('input[value="biab"]', { force: true });
  await page.click('[data-date="2026-12-23"]', { force: true });
  await page.click('.slot', { force: true });
  await page.fill('[name=name]', 'Test Klant'); await page.fill('[name=phone]', '0612345678'); await page.fill('[name=email]', 'test@example.com');
  await check('zonder akkoord op de policies geen afspraak', async () => { await page.click('[data-send]', { force: true }); return (await page.textContent('[data-error]')).includes('policies'); });
  await page.check('[name=agree]', { force: true });
  await page.click('[data-send]', { force: true });
  await check('bevestiging met MK-nummer', async () => { const e = await page.textContent('[data-error]'); if (e) throw new Error(e); return /^MK-[A-Z0-9]{5}$/.test(await page.textContent('[data-d-ref]')) && (await page.isVisible('[data-done]')); });
  await check('bevestiging: drankje, contant, garantie en BIAB-melding', async () => {
    const t = await page.textContent('[data-done]');
    return t.includes('met vanillemelk') && t.includes('Contant') && t.includes('5 dagen, t/m maandag 28 december') && t.includes('BIAB');
  });
  await check('agenda-bestand (.ics)', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-ics]', { force: true })]);
    return dl.suggestedFilename().startsWith('MK-');
  });
  await check('annuleren binnen 24 uur: eerst de 50%-regel', async () => {
    await page.click('[data-cancel]', { force: true });
    const w = await page.textContent('[data-late]');
    const stillOpen = await page.isVisible('[data-cancel]');
    await page.click('[data-cancel]', { force: true });
    return /50% van de behandeling \(€27,50\)/.test(w) && stillOpen && (await page.textContent('.done__h')) === 'Je afspraak is geannuleerd.';
  });
  await check('afspraak in de inbox van Sonja', async () => /Test Klant[\s\S]*eerste keer \(product: biab\)/.test(await page.textContent('[data-inbox]')));
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 860 } });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: alle policies leesbaar, DM-link als alternatief', async () => (await page.$$eval('.pol__p', (l) => l.filter((p) => p.offsetParent).length)) === 7 && (await page.isVisible('.nojs-only')));
  await ctx.close();
  const c2 = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
  const p2 = await c2.newPage();
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('reduced motion: geen animaties', async () => (await p2.$eval('.mcup__spin', (e) => getComputedStyle(e).animationName)) === 'none');
  await check('effecten lopen zonder muis (CSS-animatie)', async () => {
    const c3 = await browser.newContext({ viewport: { width: 390, height: 860 }, isMobile: true, hasTouch: true });
    const p3 = await c3.newPage(); await p3.goto(base + '/', { waitUntil: 'networkidle' });
    const names = await p3.evaluate(() => ['.mcup__spin', '.stage__tilt', '.hero__brand', '.card', '.appt', '.feat__media', '.price-tag'].map((s) => getComputedStyle(document.querySelector(s)).animationName));
    await c3.close();
    return names.every((n) => n && n !== 'none');
  });
  await c2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
