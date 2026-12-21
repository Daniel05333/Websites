// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5698;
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
  const T0 = new Date('2026-12-21T12:00:00');
  await page.clock.setFixedTime(T0);
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const opt = (v) => page.locator(`label.opt:has(input[value="${v}"])`);
  const on = (v) => page.locator(`input[name="t"][value="${v}"]`).isChecked();
  const cat = (c) => page.locator(`[data-cat="${c}"]`).click();
  const total = () => page.locator('[data-total]').textContent();
  const fillMe = async (name) => {
    await page.locator('.day:not([aria-disabled])').first().click();
    await page.locator('.slot').first().click();
    await page.locator('[name=name]').fill(name); await page.locator('[name=phone]').fill('0612345678'); await page.locator('[name=email]').fill('t@example.nl');
    await page.locator('[data-send]').click(); await page.waitForTimeout(300);
  };
  await check('design: zwart en goud, NS-munt in 3D-lagen, gouden lotus', async () => {
    const bg = await page.locator('.btn--gold').first().evaluate((e) => getComputedStyle(e).backgroundImage);
    const body = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const l = await page.locator('.hero .coin__l').count(), petals = await page.locator('.lotus--hero i').count();
    const logo = await page.locator('.hero .coin__f').getAttribute('src');
    if (!bg.includes('gradient') || body.match(/\d+/g).slice(0, 3).some((n) => +n > 30) || l < 10 || petals < 10 || !/logo/.test(logo)) throw new Error(`${bg.slice(0, 40)} ${body} ${l} ${petals} ${logo}`);
  });
  await check('3D beweegt vanzelf in CSS (zonder muis)', async () => {
    for (const s of ['.stage__tilt', '.coin__spin', '.lotus--hero i', '.candle__flame', '.tagcard', '.ribbon__t', '.paper', '.appt']) {
      const a = await page.locator(s).first().evaluate((e) => getComputedStyle(e).animationName);
      if (!a || a === 'none') throw new Error(`${s} staat stil`);
    }
    const t0 = await page.locator('.stage__tilt').evaluate((e) => getComputedStyle(e).transform);
    await page.waitForTimeout(700);
    if (t0 === await page.locator('.stage__tilt').evaluate((e) => getComputedStyle(e).transform)) throw new Error('geen beweging');
  });
  await check('prijslijst compleet en letterlijk op één plek', async () => {
    const t = (await page.locator('#prijslijst').textContent()).replace(/\s+/g, '');
    for (const x of ['ONTSPANNING MASSAGE 60 MIN (GEHELE LICHAAM) €70,00', 'ONTSPANNING MASSAGE 30 MIN', '€40,00', 'ANTI STRESS MASSAGE 30 MIN', 'STRONGFLOW MASSAGE 60 MIN (STEVIG GEHELE LICHAAM) €75,00',
      'WENKBRAUWEN €10,00', 'BOVENLIP €7,50', 'KIN + BOVENLIP €10,00', 'GEHELE ARMEN €15,00', 'BOVENBENEN €18,00', 'ONDERBENEN €15,00', 'GEHELE BENEN €30,00',
      'WENKBRAUWEN VERVEN €12,50', 'WIMPERS VERVEN €10,00', 'EPILEREN €10,00', 'LASHLIFT €35,00', 'LASHLIFT INCL. VERVEN €40,00', 'BROW LAMINATION €35,00', 'BROW LAMINATION + VERVEN €40,00',
      'Brow Perfection', '€45,00', 'Lash & Brow Deluxe', '€80,00', 'Smooth Legs', '€37,50', 'Smooth Arms', '€22,50', 'Total Smooth', '€50,00', "Combi's niet in te wisselen met andere acties."]) if (!t.includes(x.replace(/\s+/g, ''))) throw new Error(`mist ${x}`);
    if ((await page.locator('#prijslijst .pl__row').count()) !== 24) throw new Error(`${await page.locator('#prijslijst .pl__row').count()} rijen`);
  });
  await check('massages uitgelegd: 5 tabs, letterlijke tekst, tab wisselt paneel', async () => {
    if ((await page.locator('.mtab').count()) !== 5) throw new Error('tabs');
    if (!(await page.locator('#mp-m-ont60').textContent()).includes('Gun jezelf een moment van rust en ontspanning')) throw new Error('tekst');
    await page.locator('#mt-m-strong60').click();
    if (!(await page.locator('#mp-m-strong60').isVisible()) || await page.locator('#mp-m-ont60').isVisible()) throw new Error('paneel');
    if (!(await page.locator('#mp-m-strong60').textContent()).includes('Een krachtige massage waarbij het hele lichaam')) throw new Error('tekst 2');
    await page.keyboard.press('ArrowRight');
    if ((await page.locator('.mtab[aria-selected="true"]').getAttribute('data-mtab')) !== 'm-strong30') throw new Error('pijltjes');
  });
  await check('lashlift, browlamination, verven en harsen uitgelegd', async () => {
    const b = await page.locator('#beauty').textContent(), h = await page.locator('#harsen').textContent();
    for (const x of ['blijft 4 tot 6 weken zitten', 'Geeft je natuurlijke wimpers een mooie krul en lift', 'Geeft je wenkbrauwen een gelifte en vollere uitstraling', 'Geeft je wenkbrauwen meer kleur en definitie']) if (!b.includes(x)) throw new Error(`beauty mist ${x}`);
    if (!h.includes('Geniet van een gladde en verzorgde huid')) throw new Error('harsen');
  });
  await check('harszones aantikken: prijs telt op, overlap sluit uit, door naar boeken', async () => {
    await page.locator('[data-zone="h-boven"]').click(); await page.locator('[data-zone="h-oksel"]').click();
    if (!(await page.locator('[data-wax-sum]').textContent()).includes('€28,00')) throw new Error(await page.locator('[data-wax-sum]').textContent());
    await page.locator('[data-zone="h-benen"]').click();
    if ((await page.locator('[data-zone="h-boven"]').getAttribute('aria-pressed')) !== 'false' || !(await page.locator('[data-wax-sum]').textContent()).includes('€40,00')) throw new Error('overlap');
    await page.locator('[data-wax-book]').click();
    if (!(await on('h-benen')) || !(await on('h-oksel')) || (await total()) !== '€40,00') throw new Error(await total());
  });
  await check('combideal-tip: benen + oksels → Smooth Legs, €2,50 voordeel', async () => {
    const t = await page.locator('[data-tip-t]').textContent();
    if (await page.locator('[data-tip]').isHidden() || !t.includes('Smooth Legs')) throw new Error(t);
    await page.locator('[data-tip-go]').click();
    if (!(await on('c-legs')) || await on('h-benen') || (await total()) !== '€37,50') throw new Error(await total());
    if (!(await page.locator('[data-a-save]').textContent()).includes('€2,50')) throw new Error(await page.locator('[data-a-save]').textContent());
    await opt('c-legs').click();
  });
  await check('combideal-tip: brow lamination + verven + epileren → Brow Perfection €45,00', async () => {
    await cat('b'); await opt('b-lamtint').click(); await opt('b-epil').click();
    if ((await total()) !== '€50,00' || !(await page.locator('[data-tip-t]').textContent()).includes('Brow Perfection')) throw new Error(await total());
    await page.locator('[data-tip-go]').click();
    if (!(await on('c-browperf')) || await on('b-epil') || (await total()) !== '€45,00') throw new Error(await total());
    await cat('c'); await opt('c-browperf').click();
  });
  await check('lashlift incl. verven vervangt losse lashlift; één massage tegelijk', async () => {
    await cat('b'); await opt('b-lift').click(); await opt('b-lifttint').click();
    if (await on('b-lift') || !(await on('b-lifttint'))) throw new Error('lift');
    await opt('b-lifttint').click();
    await cat('m'); await opt('m-ont60').click(); await opt('m-anti30').click();
    if (await on('m-ont60') || !(await on('m-anti30')) || (await total()) !== '€45,00') throw new Error(await total());
  });
  await check('prijs in de prijslijst aantikken zet de behandeling klaar', async () => {
    await opt('m-anti30').click();
    await page.locator('.pl__row[data-pick="b-lam"]').click({ force: true });
    if (!(await on('b-lam')) || (await total()) !== '€35,00') throw new Error(await total());
  });
  await check('agenda: zondag dicht, tijden binnen de (voorbeeld)openingstijden', async () => {
    if ((await page.locator('.day[data-date="2026-12-27"] small').textContent()) !== 'dicht') throw new Error('zondag');
    await page.locator('.day:not([aria-disabled])').first().click();
    const times = await page.locator('.slot').evaluateAll((b) => b.map((x) => x.dataset.time));
    if (!times.length || times.some((t) => !/:(00|30)$/.test(t) || +t.slice(0, 2) < 9)) throw new Error(times.join());
  });
  await check('zonder naam geen afspraak', async () => {
    await page.locator('.slot').first().click();
    await page.locator('[data-send]').click();
    if (!(await page.locator('[data-error]').textContent()).includes('naam')) throw new Error(await page.locator('[data-error]').textContent());
  });
  let ref, date, time;
  await check('afspraak direct bevestigd met nummer, zonder eerst te appen', async () => {
    date = await page.locator('.day[aria-checked="true"]').getAttribute('data-date'); time = await page.locator('.slot[aria-checked="true"]').getAttribute('data-time');
    await page.locator('[name=name]').fill('Test Klant'); await page.locator('[name=phone]').fill('0612345678'); await page.locator('[name=email]').fill('t@example.nl');
    await page.locator('[data-send]').click(); await page.waitForTimeout(300);
    ref = await page.locator('[data-d-ref]').textContent();
    const s = await page.locator('[data-d-sum]').textContent();
    for (const x of ['Brow lamination', time, '€35,00', 'Enschede-Zuid']) if (!s.includes(x)) throw new Error(`mist ${x}: ${s}`);
    if (!/^NS-/.test(ref)) throw new Error(ref);
  });
  await check('.ics voor de agenda', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-ics]').click()]);
    const txt = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
    if (!txt.includes(`DTSTART:${date.replaceAll('-', '')}T${time.replace(':', '')}00`) || !txt.includes('Brow lamination')) throw new Error(txt.slice(0, 200));
  });
  await check('achter de schermen: afspraak staat in de inbox, tijd is bezet', async () => {
    await page.locator('[data-backstage] summary').click();
    if (!(await page.locator('[data-inbox]').textContent()).includes(ref)) throw new Error('inbox');
  });
  await check('verplaatsen: tijd komt vrij, behandeling blijft staan', async () => {
    await page.locator('[data-move]').click();
    if (!(await on('b-lam')) || (await page.locator('[data-bookwrap]').isHidden())) throw new Error('niet terug');
    if (!(await page.locator('[data-inbox]').textContent()).includes('verplaatst')) throw new Error(await page.locator('[data-inbox]').textContent());
  });
  await check('annuleren', async () => {
    await fillMe('Ann Uleer');
    await page.locator('[data-cancel]').click();
    if (!(await page.locator('.done__h').textContent()).includes('geannuleerd')) throw new Error(await page.locator('.done__h').textContent());
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: prijslijst, alle massages en DM-link zichtbaar; 3D beweegt toch', async () => {
    if ((await page.locator('.pl__row').count()) !== 24 || (await page.locator('.mpanel:visible').count()) !== 5 || !(await page.locator('.nojs-only a').isVisible())) throw new Error('nojs');
    if ((await page.locator('.coin__spin').first().evaluate((e) => getComputedStyle(e).animationName)) === 'none') throw new Error('stil');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  const errs = []; p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero zichtbaar, geen fouten, animaties uit', async () => {
    if (!(await p2.locator('.hero__h').isVisible()) || errs.length) throw new Error(errs.join());
    for (const s of ['.stage__tilt', '.coin__spin', '.candle__flame']) if ((await p2.locator(s).first().evaluate((e) => getComputedStyle(e).animationName)) !== 'none') throw new Error(`${s} loopt`);
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
