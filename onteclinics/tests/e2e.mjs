// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5702;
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
  await page.clock.setFixedTime(new Date('2026-12-21T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const msg = () => page.locator('[data-msg]').textContent();
  const href = async () => decodeURIComponent((await page.locator('[data-send]').getAttribute('href')).split('?text=')[1]);
  await check('design: beige en crème, ONTÉ-logo, 3D-woordmerk, nagelchips en BIAB-flesje', async () => {
    const body = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const logo = await page.locator('.nav__logo img').getAttribute('src');
    if (body !== 'rgb(246, 241, 234)' || !/logo/.test(logo)) throw new Error(`${body} ${logo}`);
    if ((await page.locator('.plaque .wm__l').count()) < 8 || (await page.locator('.chip').count()) !== 6 || !(await page.locator('.bottle').isVisible())) throw new Error('3D-onderdelen');
    if ((await page.locator('.hero__brand').textContent()) !== 'ONTÉ') throw new Error('merk');
  });
  await check('3D beweegt vanzelf in CSS (zonder muis)', async () => {
    for (const s of ['.stage__tilt', '.orbit__ring', '.plaque', '.bottle', '.sun', '.group', '.stack', '.ly', '.sheet', '.gal__i', '.phone', '.ribbon__t', '.foot__wm .wm']) {
      const a = await page.locator(s).first().evaluate((e) => getComputedStyle(e).animationName);
      if (!a || a === 'none') throw new Error(`${s} staat stil`);
    }
    const t0 = await page.locator('.orbit__ring').evaluate((e) => getComputedStyle(e).transform);
    await page.waitForTimeout(600);
    if (t0 === await page.locator('.orbit__ring').evaluate((e) => getComputedStyle(e).transform)) throw new Error('geen beweging');
  });
  await check('behandelingen op een rij: manicure, BIAB, pedicure', async () => {
    const h = await page.locator('.group__h').allTextContents();
    if (h.join('|') !== 'Cosmetische manicure|BIAB|Pedicure') throw new Error(h.join('|'));
    if ((await page.locator('.tbtn').count()) !== 6) throw new Error('aantal');
  });
  await check('opbouw wisselt per behandeling (BIAB → BIAB + gel = 3 lagen)', async () => {
    const g = page.locator('[data-group="biab"]');
    await g.locator('[data-show="biab"]').click({ force: true });
    if ((await g.locator('[data-layers] li').count()) !== 2 || (await g.locator('.ly').count()) !== 3) throw new Error('biab');
    await g.locator('[data-show="biabgel"]').click({ force: true });
    const t = await g.locator('[data-layers]').textContent();
    if ((await g.locator('[data-layers] li').count()) !== 3 || !t.includes('Voor extra stevigheid') || !t.includes('Gel kleur')) throw new Error(t);
  });
  await check('prijslijst letterlijk en compleet', async () => {
    const t = (await page.locator('#prijslijst .sheet').textContent()).replace(/\s+/g, ' ');
    for (const x of ['RUSSIAN MANICURE', 'GEDURENDE DE BEHANDELING WORDEN DE DODE NAGELRIEMEN EN NAGELPLAAT SCHOONGEMAAKT EN WORDEN DE NAGELS GEVIJLD IN DE VORM NAAR WENS.', '€40',
      'BIAB TREATMENT', 'WORDT ER EEN BIAB KLEUR NAAR KEUZE AANGEBRACHT.', '€60', 'BIAB TREATMENT – GEL COLOUR', 'WORDT BIAB AANGEBRACHT VOOR EXTRA STEVIGHEID', '€70',
      'GEL COLOUR TREATMENT', 'AFGEWERKT MET EEN GELLAK NAAR KEUZE.', '€50', 'RUSSIAN PEDICURE', 'WORDEN DE TEENNAGELS GRONDIG GEREINIGD, WORDEN DODE NAGELRIEMEN EN EELT VERWIJDERD',
      'PEDICURE – BIAB TREATMENT', "EXTRA'S ZOALS MINIMAL ART, FRENCH LINE EN NAGELCORRECTIES ZIJN OP AANVRAAG BIJ TE BOEKEN.", 'VA. €5', '+31 6 87153019', 'EDITIESTRAAT 31 ALMERE, UNIT 13', '@ONTE.CLINICS'])
      if (!t.includes(x)) throw new Error(`mist ${x}`);
    if ((await page.locator('.pr').count()) !== 7) throw new Error('rijen');
  });
  await check('resultaten: 24 foto\'s, filter op pedicure', async () => {
    if ((await page.locator('.gal__i').count()) !== 24) throw new Error('aantal');
    await page.locator('[data-filter="pedicure"]').click();
    const n = await page.locator('.gal__i:visible').count(), f = await page.locator('.gal__i:visible').evaluateAll((e) => e.map((x) => x.dataset.f));
    await page.locator('[data-filter="all"]').click();
    if (n !== 3 || f.some((x) => x !== 'pedicure')) throw new Error(`${n} ${f}`);
  });
  await check('zonder keuze: knop opent WhatsApp niet, wel een melding', async () => {
    await page.locator('[data-send]').click();
    if (!(await page.locator('[data-error]').textContent()).includes('behandeling')) throw new Error('geen fout');
  });
  await check('prijs aantikken zet de behandeling in het WhatsApp-bericht', async () => {
    await page.locator('.pr[data-pick="biabgel"]').click({ force: true });
    if (!(await page.locator('input[name="t"][value="biabgel"]').isChecked())) throw new Error('niet gekozen');
    if (!(await msg()).includes('Behandeling: BIAB Treatment – Gel Colour (€70)') || (await page.locator('[data-total]').textContent()) !== '€70') throw new Error(await msg());
  });
  await check('extra\'s, dagen en dagdeel komen in het bericht; max. 3 dagen', async () => {
    await page.locator('label.xopt:has(input[value="french"])').click();
    for (const d of ['2026-12-22', '2026-12-24', '2026-12-29', '2026-12-30']) await page.locator(`.day[data-date="${d}"]`).click();
    await page.locator('label.xopt:has(input[value="middag"])').click();
    const m = await msg();
    if ((await page.locator('.day[aria-pressed="true"]').count()) !== 3) throw new Error('meer dan 3');
    if (!m.includes("Extra's: French line") || !m.includes('Voorkeur: di 22 dec, do 24 dec of di 29 dec, middag')) throw new Error(m);
    if ((await page.locator('[data-total]').textContent()) !== "€70 + extra's v.a. €5") throw new Error(await page.locator('[data-total]').textContent());
  });
  await check('foto als inspiratie meesturen', async () => {
    await page.locator('[data-photo="r07"]').click({ force: true });
    await page.locator('[data-lb-use]').click();
    if (await page.locator('[data-insp]').isHidden() || !(await msg()).includes('Inspiratie: foto 07 op jullie site (Minimal art: bloemetje)')) throw new Error(await msg());
  });
  await check('zonder naam nog niet versturen', async () => {
    await page.locator('[data-send]').click();
    if (!(await page.locator('[data-error]').textContent()).includes('naam')) throw new Error('geen fout');
  });
  await check('WhatsApp-link naar het juiste nummer met het volledige bericht', async () => {
    await page.locator('#f-name').fill('Sanne'); await page.locator('#f-note').fill('Eerste keer BIAB');
    const h = await page.locator('[data-send]').getAttribute('href'), t = await href();
    if (!h.startsWith('https://wa.me/31687153019?text=')) throw new Error(h);
    for (const x of ['Hoi ONTÉ Clinics!', 'BIAB Treatment – Gel Colour (€70)', 'French line', 'Naam: Sanne', 'Opmerking: Eerste keer BIAB', 'Welke tijd past?']) if (!t.includes(x)) throw new Error(`mist ${x}`);
    await ctx.route('https://wa.me/**', (r) => r.fulfill({ body: 'ok' }));
    const [pop] = await Promise.all([ctx.waitForEvent('page'), page.locator('[data-send]').click()]);
    if (!pop.url().startsWith('https://wa.me/31687153019?text=')) throw new Error(pop.url());
    await pop.close();
    if ((await page.locator('[data-error]').textContent()) !== '') throw new Error('foutmelding');
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: prijslijst, foto\'s en WhatsApp-link werken; 3D beweegt toch', async () => {
    if ((await page.locator('.pr').count()) !== 7 || (await page.locator('.gal__i:visible').count()) !== 24 || (await page.locator('.filters').isVisible())) throw new Error('nojs');
    if (!(await page.locator('[data-send]').getAttribute('href')).startsWith('https://wa.me/31687153019?text=')) throw new Error('link');
    if ((await page.locator('.reveal').first().evaluate((e) => getComputedStyle(e).opacity)) !== '1') throw new Error('verborgen');
    if ((await page.locator('.orbit__ring').evaluate((e) => getComputedStyle(e).animationName)) === 'none') throw new Error('stil');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  const errs = []; p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero zichtbaar, geen fouten, animaties uit', async () => {
    if (!(await p2.locator('.hero__h').isVisible()) || errs.length) throw new Error(errs.join());
    for (const s of ['.stage__tilt', '.orbit__ring', '.gal__i', '.sheet']) if ((await p2.locator(s).first().evaluate((e) => getComputedStyle(e).animationName)) !== 'none') throw new Error(`${s} loopt`);
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
