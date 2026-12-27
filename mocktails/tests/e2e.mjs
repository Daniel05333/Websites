// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5677;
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
  await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
  await check('hero: het glas vult zich tijdens scrollen en proost met een tweede glas', async () => {
    await page.waitForTimeout(600);
    const c = page.locator('[data-coupe]'), a = +(await c.getAttribute('data-fill'));
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(1200);
    const b = +(await c.getAttribute('data-fill')), ch = await c.getAttribute('data-clink');
    const op = +(await page.locator('[data-cheers]').evaluate((e) => e.style.opacity));
    if (!(a < 0.15 && b > 0.7 && ch === 'true' && op > 0.9)) throw new Error(`${a} → ${b}, proost ${ch} ${op}`);
  });
  await check('prijzenlijsten: alle cupcake- en taartprijzen uit de highlight', async () => {
    const t = await page.locator('.lists').textContent();
    for (const s of ['12 cupcakes', '€30', '2,50', '24 cupcakes', '€55', '2,29', '36 cupcakes', '€80', '48 cupcakes', '€100', '60 cupcakes', '€120', '72 cupcakes', '€140', '1,94', '+€0,50 per cupcake', '2 lagen', '€35', '3 lagen', '€45', '4 lagen', '€52,50', '6 lagen', '€70', '+€20', '+€3 tussen elke laag']) if (!t.includes(s)) throw new Error(`mist ${s}`);
    if (!(await page.locator('.pr__ps').textContent()).includes('vanaf-prijzen')) throw new Error('PS');
  });
  await check('cupcakes: 24 met speciale vulling = €67, twee dozen', async () => {
    await page.locator('.prow', { hasText: '24 cupcakes' }).click(); await page.locator('.opt', { hasText: 'Speciale vulling' }).click();
    const t = await page.locator('[data-cup-sum]').textContent(), n = await page.locator('[data-boxes] > span').count();
    if (t !== '€67' || n !== 2) throw new Error(`${t}, ${n} dozen`);
  });
  await check('taart: 4 lagen + eetbaar papier + marmelade = €81,50 en de taart groeit mee', async () => {
    await page.locator('.prow', { hasText: '4 lagen' }).click(); await page.locator('.opt', { hasText: 'Eetbaar papier' }).click(); await page.locator('.opt', { hasText: 'Fruit marmelade' }).click();
    const t = await page.locator('[data-cake-sum]').textContent(), l = await page.locator('[data-cake]').getAttribute('data-layers');
    if (t !== '€81,50' || l !== '4') throw new Error(`${t}, lagen ${l}`);
  });
  await check('“Zet in aanvraag” zet cupcakes en taart met vanaf-prijs in de aanvraag', async () => {
    await page.locator('[data-take=cups]').click(); await page.locator('[data-take=cake]').click(); await page.waitForTimeout(300);
    if (!(await page.locator('input[name=want][value=cakes]').isChecked())) throw new Error('cakes niet aangevinkt');
    const l = await page.locator('[data-lines]').textContent(), s = await page.locator('[data-s-total]').textContent();
    if (!l.includes('24 cupcakes met speciale vulling') || !l.includes('4 lagen') || s !== 'vanaf €148,50') throw new Error(`${l} | ${s}`);
  });
  await check('aanbod: Mocktailtafel toevoegen zet hem in de aanvraag (prijs op maat)', async () => {
    await page.locator('[data-add=mocktail]').click();
    if ((await page.locator('[data-add=mocktail]').getAttribute('aria-pressed')) !== 'true' || !(await page.locator('input[name=want][value=mocktail]').isChecked())) throw new Error('niet gekozen');
    if (!(await page.locator('[data-s-total]').textContent()).includes('+ op maat')) throw new Error('op maat');
  });
  await check('verhuur: verhogers en backdrop aanvinken zet verhuur in de aanvraag', async () => {
    await page.locator('.ritem', { hasText: 'Buffet verhogers' }).click(); await page.locator('.ritem', { hasText: 'Backdrop' }).click();
    if (!(await page.locator('input[name=want][value=verhuur]').isChecked())) throw new Error('verhuur');
    if (!(await page.locator('[data-preview]').textContent()).includes('Verhuur: Buffet verhogers, Backdrop met wit gordijn')) throw new Error('preview');
  });
  await check('setups: Verjaardag toont alleen verjaardag-setups in de 3D-carrousel', async () => {
    await page.locator('[data-occ-btn=bday]').click();
    const v = await page.evaluate(() => [...document.querySelectorAll('[data-cards] > li')].filter((l) => !l.hidden).map((l) => l.dataset.cat));
    if (v.length !== 7 || v.some((c) => c !== 'bday')) throw new Error(v.join('|'));
    await page.locator('[data-next]').click();
    if ((await page.locator('[data-count]').textContent()) !== '2 / 7') throw new Error(await page.locator('[data-count]').textContent());
  });
  await check('setups: middelste kaart opent de lightbox, pijltjes bladeren', async () => {
    await page.locator('[data-cards] li.is-c .shot').click(); await page.waitForTimeout(300);
    const c1 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('ArrowRight');
    const c2 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('Escape');
    if (!c1.includes('2 / 7') || !c2.includes('3 / 7')) throw new Error(`${c1} | ${c2}`);
  });
  await check('kalender: verleden dicht, geboekte datum geeft een melding', async () => {
    if (!(await page.locator('[data-day="2026-12-08"]').isDisabled())) throw new Error('verleden');
    await page.locator('[data-day="2026-12-19"]').click();
    if (!(await page.locator('[data-cal-status]').textContent()).includes('al geboekt') || await page.locator('[name=date]').inputValue()) throw new Error('geboekt');
  });
  await check('zonder datum, naam en telefoon: duidelijke melding', async () => {
    await page.locator('[data-via=mail]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('datum') || !t.includes('naam') || !t.includes('telefoon')) throw new Error(t);
  });
  await check('aanvraag per e-mail: mail opent met datum, keuzes en vanaf-prijzen', async () => {
    await page.locator('[data-cal-next]').click(); await page.locator('[data-day="2027-01-23"]').click();
    await page.locator('[name=occ]').selectOption('Henna night'); await page.locator('[name=guests]').fill('120');
    await page.locator('[name=name]').fill('Test (voorbeeld)'); await page.locator('[name=phone]').fill('06 12345678');
    await page.locator('[data-via=mail]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''), body = decodeURIComponent(url.split('body=')[1] || '');
    if (!url.startsWith('mailto:mocktailstreats@outlook.com?subject=')) throw new Error(url);
    for (const s of ['zaterdag 23 januari 2027', 'Henna night · ±120 gasten', 'Graag: Mocktailtafel', 'Cupcakes: 24 cupcakes met speciale vulling (vanaf €67)', 'Taart: taart met 4 lagen + eetbaar papier deco + fruit marmelade vulling (vanaf €81,50)', 'Verhuur: Buffet verhogers', 'Test (voorbeeld)']) if (!body.includes(s)) throw new Error(`mist: ${s} in ${body}`);
  });
  await check('aanvraag via Instagram: gekopieerd en Instagram opent', async () => {
    await page.locator('[data-via=ig]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[1] ?? ''), clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/mocktails.treats') || !clip.includes('zaterdag 23 januari 2027')) throw new Error(url);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, prijzenlijsten en setups zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.plist').first().isVisible()) || !(await page.locator('.shot img').first().isVisible())) throw new Error('onzichtbaar');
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
