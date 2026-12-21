// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5695;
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
  const opt = (n, v) => page.locator(`label.opt:has(input[name="${n}"][value="${v}"])`);
  const total = () => page.locator('[data-total]').textContent();
  const fillMe = async (name) => {
    await page.locator('.day:not([aria-disabled])').first().click();
    await page.locator('.slot').first().click();
    await page.locator('[name=name]').fill(name); await page.locator('[name=phone]').fill('0612345678'); await page.locator('[name=email]').fill('t@example.nl');
    if (!(await page.locator('[name=rules]').isChecked())) await page.locator('.chk--rules').click({ position: { x: 8, y: 10 } });
    await page.locator('[data-send]').click(); await page.waitForTimeout(300);
  };
  await check('design: wit en taupe, eigen LP-logo als 3D-lagen, lash-waaiers', async () => {
    const c = await page.locator('.btn--ink').first().evaluate((e) => getComputedStyle(e).backgroundColor);
    const l = await page.locator('.lp3d__l').count(), fans = await page.locator('.fan').count();
    if (c !== 'rgb(58, 52, 50)' || l < 6 || fans < 8) throw new Error(`${c} ${l} ${fans}`);
  });
  await check('3D beweegt vanzelf in CSS (zonder muis)', async () => {
    for (const s of ['.stage__tilt', '.pol--a', '.fan i', '.pcard', '.room', '.paper', '.dial__ring', '.dial__tilt', '.clist svg', '.appt', '.silk']) {
      const a = await page.locator(s).first().evaluate((e) => getComputedStyle(e).animationName);
      if (!a || a === 'none') throw new Error(`${s} staat stil`);
    }
    const t0 = await page.locator('.stage__tilt').evaluate((e) => getComputedStyle(e).transform);
    await page.waitForTimeout(600);
    if (t0 === await page.locator('.stage__tilt').evaluate((e) => getComputedStyle(e).transform)) throw new Error('geen beweging');
  });
  await check('prijslijst compleet en letterlijk uit de highlights', async () => {
    const t = (await page.locator('#prijzen').textContent()).replace(/\s+/g, ' ');
    for (const x of ['NIEUWE SET€35,-€40,-', 'OPVULLEN 2 WEKEN€25,-€30,-', 'OPVULLEN 3 WEKEN€30,-€35,-', 'LASHES VAN ANDERE SALON€10,-', 'LASHES VAN MIJN SALON€5,-', 'LASHLIFTING€30,-', 'LASHLIFT + TINT€35,-',
      'brow lamination (incl. shapen en verven)€40,-', 'wenkbrauwen shapen (pincet)€10,-', 'wenkbrauwen shapen (wax)€15,-', 'wenkbrauwen verven€10,-']) if (!t.includes(x)) throw new Error(`mist ${x}`);
  });
  await check('huisregels (6) en nazorg (5) letterlijk', async () => {
    const r = await page.locator('#huisregels').textContent(), c = await page.locator('#nazorg').textContent();
    if ((await page.locator('.rlist li').count()) !== 6 || (await page.locator('.clist li').count()) !== 5) throw new Error('aantal');
    for (const x of ['zonder oogmake-up, mascara en crème', 'van een andere styliste? Geef dit vooraf aan', 'minimaal 24 uur van tevoren', 'wordt 50% van de behandeling', 'wordt 100% van de behandeling', 'meer dan 15 minuten te laat', 'kan contant worden voldaan', 'ga je akkoord met bovenstaande huisregels', 'Bedankt voor jullie begrip en vertrouwen!']) if (!r.includes(x)) throw new Error(`regels mist ${x}`);
    for (const x of ['eerste 24 uur wimpers niet in aanraking laten komen met water', 'eerste 24 uur niet onder de zonnebank', 'gebruik olievrije make-up remover', 'wimpers dagelijks wassen met water', 'niet aan je wimpers zitten']) if (!c.includes(x)) throw new Error(`nazorg mist ${x}`);
  });
  await check('werk filteren op lashlift', async () => {
    await page.locator('[data-f="lift"]').click();
    const caps = await page.locator('.gal__i:visible figcaption').allTextContents();
    await page.locator('[data-f="all"]').click();
    if (!caps.length || caps.some((c) => !c.startsWith('Lashlift'))) throw new Error(caps.join());
  });
  await check('prijs in de tabel aantikken zet de behandeling klaar', async () => {
    await page.locator('.pbtn[data-pick="rv-new"]').click({ force: true });
    if (!(await page.locator('input[value="rv-new"]').isChecked()) || (await total()) !== '€40,-') throw new Error(await total());
  });
  await check('wenkbrauwen erbij: brow lamination sluit shapen/verven uit', async () => {
    await opt('brow', 'brow-tweeze').click(); await opt('brow', 'brow-lam').click();
    if (await page.locator('input[value="brow-tweeze"]').isChecked() || !(await page.locator('input[value="brow-tweeze"]').isDisabled())) throw new Error('niet uitgesloten');
    if ((await total()) !== '€80,-') throw new Error(await total());
  });
  await check('extensions van een andere salon: +€10 en extra tijd', async () => {
    await opt('takeoff', 'rm-other').click();
    const d = await page.locator('[data-a-dur]').textContent();
    if ((await total()) !== '€90,-' || d !== '3 uur 50 min') throw new Error(`${await total()} ${d}`);
  });
  await check('bij opvullen hoeft er niets af', async () => {
    await opt('lash', 'rv-2').click();
    if (!(await page.locator('input[value="rm-other"]').isDisabled()) || (await total()) !== '€70,-') throw new Error(await total());
    await opt('lash', 'rv-new').click(); await opt('takeoff', 'rm-other').click();
  });
  await check('agenda: zondag dicht, tijden passen binnen de openingstijden', async () => {
    if ((await page.locator('.day[data-date="2026-12-27"] small').textContent()) !== 'dicht') throw new Error('zondag');
    await page.locator('.day:not([aria-disabled])').first().click();
    const times = await page.locator('.slot').evaluateAll((b) => b.map((x) => x.dataset.time));
    if (!times.length || times.some((t) => !/:(00|30)$/.test(t) || +t.slice(0, 2) < 9)) throw new Error(times.join());
  });
  await check('zonder akkoord met de huisregels geen afspraak', async () => {
    await page.locator('.slot').first().click();
    await page.locator('[name=name]').fill('Test Klant'); await page.locator('[name=phone]').fill('0612345678'); await page.locator('[name=email]').fill('t@example.nl');
    await page.locator('[data-send]').click();
    if (!(await page.locator('[data-error]').textContent()).includes('huisregels')) throw new Error('geen fout');
  });
  let ref, date, time;
  await check('afspraak direct bevestigd met nummer, zonder DM', async () => {
    date = await page.locator('.day[aria-checked="true"]').getAttribute('data-date'); time = await page.locator('.slot[aria-checked="true"]').getAttribute('data-time');
    await page.locator('.chk--rules').click({ position: { x: 8, y: 10 } });
    await page.locator('[data-send]').click(); await page.waitForTimeout(300);
    ref = await page.locator('[data-d-ref]').textContent();
    const s = await page.locator('[data-d-sum]').textContent(), tip = await page.locator('.done__tip').textContent();
    for (const x of ['Russian volume · Nieuwe set', 'Brow lamination', 'lashes van andere salon', time, '€90,-', 'contant', 'Rijssen']) if (!s.includes(x)) throw new Error(`mist ${x}: ${s}`);
    if (!/^LP-/.test(ref) || !tip.includes('oogmake-up')) throw new Error(ref);
  });
  await check('.ics voor de agenda, met de tip over oogmake-up', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-ics]').click()]);
    const txt = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
    if (!txt.includes(`DTSTART:${date.replaceAll('-', '')}T${time.replace(':', '')}00`) || !txt.includes('oogmake-up')) throw new Error(txt.slice(0, 200));
  });
  await check('achter de schermen: Lea ziet dat er eerst extensions van een andere salon af moeten', async () => {
    await page.locator('[data-backstage] summary').click();
    const t = await page.locator('[data-inbox]').textContent();
    if (!t.includes(ref) || !t.includes('eerst verwijderen: lashes van andere salon')) throw new Error(t);
  });
  await check('verplaatsen binnen 24 uur: 50% volgens de huisregels, keuzes blijven staan', async () => {
    const [y, mo, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number);
    await page.clock.setFixedTime(new Date(y, mo - 1, d, h - 3, mi));
    await page.locator('[data-move]').click();
    const n = await page.locator('[data-notice]').textContent();
    if (!n.includes('50%') || !n.includes('€45,-') || !(await page.locator('input[value="rv-new"]').isChecked())) throw new Error(n);
    if (!(await page.locator('[data-inbox]').textContent()).includes('verplaatst binnen 24 uur: €45,-')) throw new Error('inbox');
  });
  await check('na een nieuwe set: meteen de opvulafspraak 2 weken later plannen', async () => {
    await page.clock.setFixedTime(T0);
    await fillMe('Nieuw Set');
    if (await page.locator('[data-refill]').isHidden()) throw new Error('geen knop');
    const d0 = await page.locator('[data-d-sum]').textContent();
    await page.locator('[data-refill]').click();
    const l = await page.locator('[data-wk-l]').textContent();
    if (!(await page.locator('input[value="rv-2"]').isChecked()) || (await total()) !== '€30,-') throw new Error(`${await total()}`);
    if (!/^(4|5|6|7|8|9|10|11) jan/.test(l)) throw new Error(`${l} (${d0})`);
  });
  await check('kosteloos afmelden ruim van tevoren', async () => {
    await page.locator('[data-wk="-1"]').click(); await page.locator('[data-wk="-1"]').click();
    await opt('lash', 'lift').click(); await opt('brow', 'brow-lam').click();
    await fillMe('Ann Uleer');
    await page.locator('[data-cancel]').click();
    if (!(await page.locator('.done__h').textContent()).includes('kosteloos')) throw new Error(await page.locator('.done__h').textContent());
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: prijzen, huisregels en DM-link zichtbaar; 3D beweegt toch', async () => {
    if ((await page.locator('.pbtn').count()) !== 6 || (await page.locator('.rlist li:visible').count()) !== 6 || (await page.locator('.clist li:visible').count()) !== 5 || !(await page.locator('.nojs-only a').isVisible())) throw new Error('nojs');
    if ((await page.locator('.stage__tilt').evaluate((e) => getComputedStyle(e).animationName)) === 'none') throw new Error('stil');
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  const errs = []; p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero zichtbaar, geen fouten', async () => {
    if (!(await p2.locator('.hero__h').isVisible()) || errs.length) throw new Error(errs.join());
    if ((await p2.locator('.stage__tilt').evaluate((e) => getComputedStyle(e).animationName)) !== 'none') throw new Error('animatie loopt ondanks minder beweging');
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
