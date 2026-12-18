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
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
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
    const snap = () => page.evaluate(() => ['.fan', '.hero__logo', '.badge svg', '.menu', '.appt'].map((s) => getComputedStyle(document.querySelector(s)).transform));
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
  await check('boeken: zonder dag een melding', async () => {
    await page.locator('[data-send]').click();
    const e = await page.locator('[data-error]').textContent();
    if (!e.includes('dag')) throw new Error(e);
  });
  await check('boeken: prijs en duur tellen live op met extra\'s en versiering', async () => {
    await page.locator('input[name=treat][value=biab-new] + span').click({ force: true });
    await page.locator('input[name=extra][value=french] + span').click({ force: true });
    for (let i = 0; i < 3; i++) await page.locator('[data-vs="1"]').click();
    const t = await page.locator('[data-total]').textContent(), d = await page.locator('[data-a-dur]').textContent();
    if (t !== '€66,-' || d !== '1 uur 54 min') throw new Error(`${t} ${d}`);
  });
  await check('agenda: verleden, dicht en vrije plekken per dag', async () => {
    const sm = async (d) => page.locator(`.day[data-date="${d}"] small`).textContent();
    const mon = await sm('2026-12-14'), sun = await sm('2026-12-20'), sat = await sm('2026-12-19');
    if (mon !== 'voorbij' || sun !== 'dicht' || !/vrij/.test(sat)) throw new Error(`${mon} ${sun} ${sat}`);
  });
  await check('tijden passen in de openingstijden met de duur van de behandeling', async () => {
    await page.locator('.day[data-date="2026-12-19"]').click();
    const times = await page.locator('.slot').evaluateAll((b) => b.map((x) => x.dataset.time));
    const mm = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
    if (!times.length || times.some((t) => mm(t) + 114 > 17 * 60 || mm(t) < 9 * 60)) throw new Error(times.join());
  });
  await check('vandaag: geen tijden binnen 2 uur', async () => {
    await page.locator('.day[data-date="2026-12-18"]').click({ force: true });
    const times = await page.locator('.slot').evaluateAll((b) => b.map((x) => x.dataset.time));
    if (times.some((t) => t < '14:00')) throw new Error(times.join());
  });
  await check('langere behandeling: gekozen tijd vervalt als hij niet meer past', async () => {
    await page.locator('[data-wk="1"]').click();
    await page.locator('.day[data-date="2026-12-22"]').click();
    const last = await page.locator('.slot').last().getAttribute('data-time');
    await page.locator(`.slot[data-time="${last}"]`).click();
    await page.locator('input[name=extra][value=verwijderen] + span').click({ force: true });
    const t = await page.locator('[data-a-time]').textContent();
    await page.locator('input[name=extra][value=verwijderen] + span').click({ force: true });
    if (t !== '–') throw new Error(t);
  });
  let ref, slot;
  await check('boeken: direct bevestigd met nummer, zonder DM of WhatsApp', async () => {
    slot = await page.locator('.slot').first().getAttribute('data-time');
    await page.locator(`.slot[data-time="${slot}"]`).click();
    await page.locator('[name=name]').fill('Test Klant'); await page.locator('[name=phone]').fill('0612345678'); await page.locator('[name=email]').fill('t@example.nl');
    await page.locator('[name=note]').fill('kort square'); await page.locator('.chk', { hasText: 'eerst' }).click({ force: true });
    await page.locator('[data-send]').click(); await page.waitForTimeout(400);
    ref = await page.locator('[data-d-ref]').textContent();
    const s = await page.locator('[data-d-sum]').textContent(), n = await page.evaluate(() => window.__o.length);
    for (const x of ['Nieuwe set biab', 'French tip', 'Versiering 3 nagels', 'dinsdag 22 december', slot, '€66,-', 'Zonstraat 36']) if (!s.includes(x)) throw new Error(`mist ${x}: ${s}`);
    if (!/^OMN-/.test(ref) || n) throw new Error(`${ref} ${n}`);
  });
  await check('bevestiging: .ics voor de agenda', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-ics]').click()]);
    const txt = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
    if (!txt.includes(`DTSTART:20261222T${slot.replace(':', '')}00`)) throw new Error(txt.slice(0, 200));
  });
  await check('geboekte tijd is daarna niet meer vrij; agenda achter de schermen', async () => {
    await page.locator('[data-backstage] summary').click();
    const t = await page.locator('[data-inbox]').textContent();
    await page.locator('[data-again]').click();
    await page.locator('input[name=treat][value=biab-new] + span').click({ force: true });
    await page.locator('.day[data-date="2026-12-22"]').click();
    const still = await page.locator(`.slot[data-time="${slot}"]`).count();
    if (!t.includes('Test Klant') || !t.includes(ref) || !t.includes('nieuwe klant') || still) throw new Error(`${t} ${still}`);
  });
  await check('annuleren maakt de tijd weer vrij', async () => {
    await page.locator('.slot').first().click();
    await page.locator('[name=name]').fill('Ann Uleer'); await page.locator('[name=phone]').fill('0612345678'); await page.locator('[name=email]').fill('a@example.nl');
    await page.locator('[data-send]').click(); await page.waitForTimeout(300);
    await page.locator('[data-cancel]').click();
    const h = await page.locator('.done__h').textContent(), t = await page.locator('[data-inbox]').textContent();
    if (!h.includes('geannuleerd') || !t.includes('geannuleerd')) throw new Error(`${h} ${t}`);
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
  await check('zonder JS: prijslijst, resultaten en contact zichtbaar', async () => {
    if ((await page.locator('.pl__list li').count()) !== 18 || (await page.locator('.wki:visible').count()) !== 24 || !(await page.locator('.foot a[href*="wa.me"]').isVisible())) throw new Error('nojs');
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
