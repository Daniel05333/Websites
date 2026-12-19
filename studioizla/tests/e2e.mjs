// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5693;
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
  await page.clock.setFixedTime(new Date('2026-12-19T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const opt = (v) => page.locator(`label.opt:has(input[value="${v}"]), label.opt:has(input[name="${v}"])`);
  await check('design: wijnrood en roze, eigen logo, 3D-logo met dikte en nageltips-waaier', async () => {
    const c = await page.locator('.btn--wine').first().evaluate((e) => getComputedStyle(e).backgroundColor);
    const logo = await page.locator('img[src$="logo.webp"]').count(), l = await page.locator('.seal__l').count(), tips = await page.locator('.tip').count();
    if (c !== 'rgb(116, 23, 64)' || logo < 4 || l < 8 || tips !== 8) throw new Error(`${c} ${logo} ${l} ${tips}`);
  });
  await check('3D beweegt vanzelf in CSS (zonder muis)', async () => {
    for (const s of ['.seal__spin', '.stage__tilt', '.fan', '.tip', '.tcard', '.arch', '.artcard', '.appt', '.rule > svg']) {
      const a = await page.locator(s).first().evaluate((e) => getComputedStyle(e).animationName);
      if (!a || a === 'none') throw new Error(`${s} staat stil`);
    }
    const t0 = await page.locator('.stage__tilt').evaluate((e) => getComputedStyle(e).transform);
    await page.waitForTimeout(600);
    if (t0 === await page.locator('.stage__tilt').evaluate((e) => getComputedStyle(e).transform)) throw new Error('geen beweging');
  });
  await check('prijslijst letterlijk uit de highlight', async () => {
    const t = (await page.locator('.pl').textContent()).replace(/\s+/g, ' ');
    for (const x of ['NATURAL NAIL TREATMENT€30', 'FRENCH TIP€35', 'GELLACIncl cateye lakjes€35', 'CHROME DESIGN€35', 'VERWIJDERING PRODUCTDit geldt zowel voor mijn eigen producten als producten van anderen€15', 'STICKERS€0,50 p.n.']) if (!t.includes(x)) throw new Error(`mist ${x}`);
  });
  await check('4 behandelingen met uitleg en prijs', async () => {
    const n = await page.locator('.tcard').count(), d = await page.locator('.tcard__body > p:not(.tcard__foot):not(.tcard__note)').allTextContents();
    if (n !== 4 || d.some((x) => x.length < 40)) throw new Error(`${n}`);
  });
  await check('huisregels: alle 7 letterlijk op één plek', async () => {
    const h = await page.locator('.rule h3').allTextContents(), t = await page.locator('#huisregels').textContent();
    if (h.join('|') !== 'Op tijd komen|No-show|Annuleren|Behandeltijd|Oude set|BIAB & medicatie|Garantie & reparaties') throw new Error(h.join('|'));
    for (const x of ['Bij 15 minuten of meer vertraging', 'wordt €15 in rekening gebracht', '50% van de behandeling', 'gemiddeld 1,5 tot 3,5 uur', 'garantie van 5 dagen', 'reparaties €5 per nagel']) if (!t.includes(x)) throw new Error(`mist ${x}`);
  });
  await check('"Plan dit" zet de behandeling klaar in de agenda', async () => {
    await page.locator('[data-pick="gellac"]').click({ force: true });
    if (!(await page.locator('input[value=gellac]').isChecked()) || (await page.locator('[data-total]').textContent()) !== '€35') throw new Error('plan');
  });
  await check('prijs en duur: oude set eraf + 3 stickers', async () => {
    await opt('removal').click();
    for (let i = 0; i < 3; i++) await page.locator('[data-st="1"]').click();
    const t = await page.locator('[data-total]').textContent(), d = await page.locator('[data-a-dur]').textContent();
    if (t !== '€51,50' || d !== '3 uur') throw new Error(`${t} ${d}`);
  });
  await check('agenda: deze week vol, opent op de volgende week; dichte dagen', async () => {
    const l = await page.locator('[data-wk-l]').textContent();
    const sm = async (d) => page.locator(`.day[data-date="${d}"] small`).textContent();
    if (!l.startsWith('21 dec') || (await sm('2026-12-23')) !== 'dicht' || (await sm('2026-12-27')) !== 'dicht') throw new Error(l);
  });
  let date, slot;
  await check('alleen vaste plekken (avond 17:30, zaterdag 9:30 en 13:30)', async () => {
    await page.locator('.day:not([aria-disabled])').first().click();
    date = await page.locator('.day[aria-checked="true"]').getAttribute('data-date');
    const times = await page.locator('.slot').evaluateAll((b) => b.map((x) => x.dataset.time));
    if (!times.length || times.some((t) => !['17:30', '09:30', '13:30'].includes(t))) throw new Error(times.join());
    slot = times[0];
  });
  await check('zonder akkoord met de huisregels geen afspraak', async () => {
    await page.locator(`.slot[data-time="${slot}"]`).click();
    await page.locator('[name=name]').fill('Test Klant'); await page.locator('[name=phone]').fill('0612345678'); await page.locator('[name=email]').fill('t@example.nl');
    await page.locator('[data-send]').click();
    if (!(await page.locator('[data-error]').textContent()).includes('huisregels')) throw new Error('geen fout');
  });
  let ref;
  await check('afspraak direct bevestigd met nummer, zonder DM', async () => {
    await page.locator('.chk--rules').click({ position: { x: 8, y: 10 } });
    await page.locator('[data-send]').click(); await page.waitForTimeout(300);
    ref = await page.locator('[data-d-ref]').textContent();
    const s = await page.locator('[data-d-sum]').textContent();
    for (const x of ['Natural nail treatment + Gellac', 'Verwijdering product', 'Stickers (3 nagels)', slot, '€51,50', 'Hengelo']) if (!s.includes(x)) throw new Error(`mist ${x}: ${s}`);
    if (!/^SI-/.test(ref)) throw new Error(ref);
  });
  await check('.ics voor de agenda', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-ics]').click()]);
    const txt = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
    if (!txt.includes(`DTSTART:${date.replaceAll('-', '')}T${slot.replace(':', '')}00`)) throw new Error(txt.slice(0, 200));
  });
  await check('achter de schermen: afspraak met "oude set eraf"; plek is daarna bezet', async () => {
    await page.locator('[data-backstage] summary').click();
    const t = await page.locator('[data-inbox]').textContent();
    if (!t.includes(ref) || !t.includes('oude set eraf')) throw new Error(t);
  });
  await check('annuleren binnen 24 uur: 50% volgens de huisregels', async () => {
    const [y, mo, d] = date.split('-').map(Number), [h, mi] = slot.split(':').map(Number);
    await page.clock.setFixedTime(new Date(y, mo - 1, d, h - 3, mi));
    await page.locator('[data-cancel]').click();
    const t = await page.locator('.done__h').textContent();
    if (!t.includes('50%') || !t.includes('€17,50')) throw new Error(t);
  });
  await check('kosteloos annuleren ruim van tevoren', async () => {
    await page.clock.setFixedTime(new Date('2026-12-19T12:00:00'));
    await page.locator('[data-again]').click({ timeout: 3000 }).catch(async () => { throw new Error('again ' + await page.locator('[data-again]').evaluate((e) => [e.offsetParent && 'zichtbaar', e.closest('[hidden]')?.className].join())); });
    await opt('natural').click({ timeout: 3000 }).catch(() => { throw new Error('opt'); }); await page.locator(`.day[data-date="${date}"]`).click({ timeout: 3000 }).catch(() => { throw new Error('day'); }); await page.locator(`.slot[data-time="${slot}"]`).click({ timeout: 3000 }).catch(async () => { throw new Error('slot ' + await page.locator('[data-slots]').textContent() + await page.locator('[data-wk-l]').textContent()); });
    await page.locator('[name=name]').fill('Ann Uleer'); await page.locator('[name=phone]').fill('0612345678'); await page.locator('[name=email]').fill('a@example.nl');
    await page.locator('.chk--rules').click({ position: { x: 8, y: 10 } });
    await page.locator('[data-send]').click({ timeout: 3000 }).catch(() => { throw new Error('send'); }); await page.waitForTimeout(300);
    await page.locator('[data-cancel]').click({ timeout: 3000 }).catch(async () => { throw new Error('cancel ' + JSON.stringify(await page.evaluate(() => ({ done: document.querySelector('[data-done]').hidden, c: document.querySelector('[data-cancel]').hidden, err: document.querySelector('[data-error]').textContent, slot: document.querySelector('[data-slots]').textContent, ck: document.querySelector('[name=rules]').checked, t: document.querySelector('[name=treat]:checked')?.value }))));  });
    if (!(await page.locator('.done__h').textContent()).includes('kosteloos')) throw new Error('niet kosteloos');
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: prijzen, huisregels en DM-link zichtbaar; 3D beweegt toch', async () => {
    if ((await page.locator('.pl li').count()) !== 6 || (await page.locator('.rule:visible').count()) !== 7 || !(await page.locator('.nojs-only a').isVisible())) throw new Error('nojs');
    if ((await page.locator('.seal__spin').evaluate((e) => getComputedStyle(e).animationName)) === 'none') throw new Error('stil');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  const errs = []; p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero zichtbaar, geen fouten', async () => {
    if (!(await p2.locator('.hero__h').isVisible()) || errs.length) throw new Error(errs.join());
    if ((await p2.locator('.seal__spin').evaluate((e) => getComputedStyle(e).animationName)) !== 'none') throw new Error('animatie loopt ondanks minder beweging');
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
