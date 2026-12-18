// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5689;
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
  await check('design: zwart-wit woordmerk in 3D, eigen logo, nageltips-waaier', async () => {
    const emb = await page.locator('.emb').count(), tips = await page.locator('.tip').count(), logo = await page.locator('img[src$="logo.webp"]').count();
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    if (emb < 9 || tips !== 7 || logo < 1 || bg !== 'rgb(255, 255, 255)') throw new Error(`${emb} ${tips} ${logo} ${bg}`);
  });
  await check('3D-effecten lopen vanzelf (CSS), zonder muis', async () => {
    const snap = () => page.evaluate(() => ['.fan', '.hero__logo', '.badge svg', '.menu', '.phone'].map((s) => getComputedStyle(document.querySelector(s)).transform));
    const a = await snap(); await page.waitForTimeout(900); const b = await snap();
    const still = a.filter((x, i) => x === b[i]);
    if (still.length) throw new Error(`stil: ${still.length}`);
  });
  await check('behandelingen: acryl, BIAB, hardgel en voetspa met prijzen', async () => {
    const t = await page.locator('#behandelingen').textContent();
    for (const x of ['Acryl', 'BIAB', 'Hardgel', 'Voetspa', 'Nieuwe set acryl€55,-', 'Nieuwe set hardgel€60,-', 'Nieuwe set biab€50,-', 'Voetspa deluxe 60 min€55,-']) if (!t.includes(x)) throw new Error(`mist ${x}`);
  });
  await check('prijslijst letterlijk: handen, voeten en extra\'s', async () => {
    const rows = await page.locator('.pl__r').evaluateAll((rs) => rs.map((r) => `${r.querySelector('.pl__n').textContent}=${r.querySelector('.pl__p').textContent}`));
    const want = ['Nieuwe set acryl=€55,-', 'Bijvullen hardgel=€55,-', 'Japanese Manicure=€40,-', 'Handspa=€35,-', 'Gellak=€45,-', 'Japanese Pedicure=€50,-', 'Voetspa 30 min=€40,-', '+ French tip=€10,-', 'Versiering per nagel=€2,-', 'Nagels verwijderen=€15,-'];
    for (const w of want) if (!rows.includes(w)) throw new Error(`mist ${w}`);
    if (rows.length !== 18) throw new Error(rows.length);
  });
  await check('ervaring sinds 2014 en resultaten met filter (pijltjes werken)', async () => {
    const t = await page.locator('#werk').textContent();
    if (!t.includes('sinds 2014') || !t.includes('12')) throw new Error('since');
    await page.locator('[data-filter=french]').click();
    const n = await page.locator('.wki:visible').count(), bad = await page.locator('.wki:visible:not([data-tag=french])').count();
    await page.locator('[data-filter=french]').press('ArrowRight');
    const k = await page.locator('.wki:visible').count(), sel = await page.locator('[data-filter=kleur]').getAttribute('aria-selected');
    await page.locator('[data-filter=all]').click();
    if (n !== 6 || bad || k !== 6 || sel !== 'true') throw new Error(`${n} ${bad} ${k} ${sel}`);
  });
  await check('"Plan dit" zet de behandeling klaar in de afspraak', async () => {
    await page.locator('[data-plan="voetspa-30"]').click({ force: true });
    if (!(await page.locator('input[name=treat][value=voetspa-30]').isChecked())) throw new Error('plan');
  });
  await check('afspraak: zonder naam een melding, geen WhatsApp', async () => {
    await page.locator('[data-send]').click();
    const e = await page.locator('[data-error]').textContent(), n = await page.evaluate(() => window.__o.length);
    if (!e.includes('naam') || n) throw new Error(`${e} ${n}`);
  });
  await check('afspraak: prijs telt live op met extra\'s en versiering', async () => {
    await page.locator('input[name=treat][value=biab-new] + span').click({ force: true });
    await page.locator('input[name=extra][value=french] + span').click({ force: true });
    await page.locator('[data-vs="1"]').click(); await page.locator('[data-vs="1"]').click(); await page.locator('[data-vs="1"]').click();
    const t = await page.locator('[data-total]').textContent();
    if (t !== '€66,-') throw new Error(t);
  });
  await check('bericht-voorbeeld in de WhatsApp-telefoon werkt live mee', async () => {
    await page.locator('[name=date]').fill('2027-01-08'); await page.locator('.chip', { hasText: 'Middag' }).click({ force: true });
    await page.locator('[name=name]').fill('Test Klant'); await page.locator('[name=note]').fill('kort square'); await page.locator('.chk', { hasText: 'eerst' }).click({ force: true });
    const b = await page.locator('[data-bubble]').textContent();
    for (const x of ['Nieuwe set biab (€50,-)', 'French tip (+€10,-)', 'Versiering 3 nagels (+€6,-)', 'Totaal: €66,-', 'vrijdag 8 januari, middag', 'Naam: Test Klant', 'kort square', 'voor het eerst']) if (!b.includes(x)) throw new Error(`mist ${x}: ${b}`);
  });
  await check('"zo snel mogelijk" zet de datum uit', async () => {
    await page.locator('.chk', { hasText: 'snel' }).click({ force: true });
    const dis = await page.locator('[name=date]').isDisabled(), b = await page.locator('[data-bubble]').textContent();
    if (!dis || !b.includes('zo snel mogelijk')) throw new Error(b);
    await page.locator('.chk', { hasText: 'snel' }).click({ force: true });
  });
  await check('versturen opent WhatsApp naar het juiste nummer met het hele bericht', async () => {
    await page.locator('[data-send]').click();
    const u = await page.evaluate(() => window.__o[0]);
    if (!u?.startsWith('https://wa.me/31616532861?text=')) throw new Error(u);
    const txt = decodeURIComponent(u.split('text=')[1]);
    if (!txt.includes('Nieuwe set biab') || !txt.includes('Totaal: €66,-') || !txt.includes('Test Klant')) throw new Error(txt);
  });
  await check('footer: adres, WhatsApp en Instagram', async () => {
    const h = await page.locator('.foot nav a').evaluateAll((as) => as.map((a) => a.href).join(' '));
    if (!h.includes('instagram.com/ohmynailsnl') || !h.includes('wa.me/31616532861') || !h.includes('Zonstraat')) throw new Error(h);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: prijslijst, resultaten en WhatsApp-knop werken', async () => {
    if ((await page.locator('.pl__list li').count()) !== 18 || !(await page.locator('.nojs-only').isVisible()) || (await page.locator('.wki:visible').count()) !== 24) throw new Error('nojs');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  const errs = []; p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero zichtbaar, geen fouten', async () => {
    if (!(await p2.locator('.hero__h').isVisible()) || errs.length) throw new Error(errs.join());
    const anim = await p2.locator('.fan').evaluate((e) => getComputedStyle(e).animationName);
    if (anim !== 'none') throw new Error('animatie loopt ondanks minder beweging');
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
