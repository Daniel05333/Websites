// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5682;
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
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-09T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
  const toHero = (f) => page.evaluate((f) => scrollTo(0, (document.querySelector('[data-hero]').offsetHeight - innerHeight) * f), f);
  await check('hero: laser gaat 6 keer over de huid, haartjes worden steeds minder', async () => {
    await page.waitForTimeout(500);
    const c = page.locator('[data-laser]');
    const s1 = await c.getAttribute('data-session'), h1 = +(await c.getAttribute('data-hairs'));
    await toHero(0.55); await page.waitForTimeout(700);
    const s2 = await c.getAttribute('data-session'), h2 = +(await c.getAttribute('data-hairs')), t2 = await page.locator('[data-session-t]').textContent();
    await toHero(1); await page.waitForTimeout(700);
    const s3 = await c.getAttribute('data-session'), h3 = +(await c.getAttribute('data-hairs'));
    if (!(s1 === '1' && s2 === '4' && s3 === '6' && h1 > h2 && h2 > h3 && h3 < h1 * 0.1 && t2.includes('Aanzienlijk minder'))) throw new Error(`${s1}/${h1} ${s2}/${h2} ${s3}/${h3} ${t2}`);
  });
  await check('prijzen: full body €749 voor 6, €124,83 per behandeling', async () => {
    await page.locator('#prijzen').scrollIntoViewIfNeeded();
    const t = await page.locator('#pane-full').textContent();
    if (!t.includes('749') || !t.includes('€124,83') || !t.includes('excl. gezicht')) throw new Error(t);
    if (!(await page.locator('#pane-mix').isHidden())) throw new Error('andere tab zichtbaar');
  });
  await check('mix & match: zones kiezen kleurt de figuur en geeft de staffelprijs', async () => {
    await page.locator('#tab-mix').click();
    const z = (n) => page.locator('.zones label', { hasText: n }).click();
    await z('Oksels'); await z('Bikinilijn');
    if (!(await page.locator('[data-mix-p]').textContent()).includes('Kies nog 1')) throw new Error('min 3');
    await z('Onderbenen');
    const p3 = await page.locator('[data-mix-p]').textContent(), on = await page.locator('[data-fig] [data-z].on').count();
    await z('Bovenbenen');
    const p4 = await page.locator('[data-mix-p]').textContent();
    await z('Armen'); await z('Buik');
    const dis = await page.locator('input[name=zone]:disabled').count(), p6 = await page.locator('[data-mix-p]').textContent();
    if (!(p3.includes('€75') && p4.includes('€95') && p6.includes('€120') && dis === 3 && on >= 5)) throw new Error(`${p3} ${p4} ${p6} uit:${dis} on:${on}`);
    await z('Armen'); await z('Buik');
  });
  await check('gezicht: 5+1 gratis rekent mee (bakkebaarden 6 × €25 → €125)', async () => {
    await page.locator('#tab-face').press('ArrowLeft').catch(() => {});
    await page.locator('#tab-face').click();
    await page.locator('.face label', { hasText: 'Bakkebaarden' }).click();
    const w = await page.locator('[data-deal-was]').textContent(), n = await page.locator('[data-deal-now]').textContent();
    if (w !== '6 × €25 = €150' || !n.includes('€125')) throw new Error(`${w} ${n}`);
  });
  await check('oksels actie: €24,99 t/m 31 december 2026', async () => {
    await page.locator('#tab-oksels').click();
    const t = await page.locator('#pane-oksels').textContent();
    if (!t.includes('€24,99') || !t.includes('€35') || !t.includes('31 december 2026')) throw new Error(t);
  });
  await check('diode laser: drie stappen, voorzorg en nazorg uit haar highlight', async () => {
    await page.locator('#laser').scrollIntoViewIfNeeded();
    await page.locator('[data-xs-step="2"]').click();
    if ((await page.locator('[data-xs]').getAttribute('data-step')) !== '2') throw new Error('stap');
    await page.locator('.care__d summary', { hasText: 'Nazorg' }).click();
    const t = await page.locator('.care').textContent();
    for (const s of ['4–6 weken', 'Niet waxen of bleken 6 weken', 'lichtgekleurde string', 'Zwemmen, sauna', '±14 dagen', 'binnen 24 uur', 'zwangerschap']) if (!t.includes(s)) throw new Error(`mist ${s}`);
  });
  await check('voor/na: behandeling kiezen en schuiven verandert de illustratie', async () => {
    await page.locator('#resultaat').scrollIntoViewIfNeeded();
    await page.locator('[data-tl-n="5"]').click();
    const lbl = await page.locator('[data-ba-r]').textContent(), a = await page.locator('[data-ba-cv]').getAttribute('data-after');
    await page.locator('[data-ba-range]').fill('20');
    const x = await page.locator('[data-ba]').evaluate((e) => e.style.getPropertyValue('--x'));
    if (lbl !== 'Na 5 behandelingen' || a !== '5' || x !== '20%') throw new Error(`${lbl} ${a} ${x}`);
    if (!(await page.locator('.ba__note').textContent()).includes('Illustratie')) throw new Error('geen label');
  });
  await check('reviews: vier reviews zonder namen', async () => {
    const t = await page.locator('.rvs').textContent();
    for (const s of ['Pijnloos en goed', 'gelijk op me gemak', 'laagdrempelig en warm', 'erg tevreden met het resultaat']) if (!t.includes(s)) throw new Error(`mist ${s}`);
    if (t.includes('Christel')) throw new Error('naam');
  });
  await check('“Boek mijn Mix & Match” neemt de zones mee naar de afspraak', async () => {
    await page.locator('#tab-mix').click();
    await page.locator('[data-book=mix]').click(); await page.waitForTimeout(500);
    const note = await page.locator('[data-pick-note]').textContent(), sum = await page.locator('[data-t-sum]').textContent();
    if (!(await page.locator('input[name=treat][value=mix]').isChecked()) || !note.includes('Oksels, Bikinilijn, Bovenbenen, Onderbenen') || sum !== '€95 p.b.') throw new Error(`${note} ${sum}`);
  });
  await check('kalender: zondag dicht, verleden dicht, volgeboekt geeft een melding', async () => {
    if (!(await page.locator('[data-day="2026-12-13"]').isDisabled()) || !(await page.locator('[data-day="2026-12-08"]').isDisabled())) throw new Error('dicht');
    await page.locator('[data-day="2026-12-19"]').click();
    if (!(await page.locator('[data-cal-status]').textContent()).includes('volgeboekt') || await page.locator('[name=date]').inputValue()) throw new Error('vol');
  });
  await check('vrije dag kiezen toont tijden, bezette tijden zijn uit', async () => {
    await page.locator('[data-day="2026-12-17"]').click();
    const n = await page.locator('[name=time]').count(), off = await page.locator('[name=time]:disabled').count();
    if (n !== 8 || off < 1 || off >= 8) throw new Error(`${n} tijden, ${off} bezet`);
  });
  await check('zonder tijd, naam en telefoon: duidelijke melding', async () => {
    await page.locator('[data-via=wa]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('een tijd') || !t.includes('naam') || !t.includes('telefoon')) throw new Error(t);
  });
  await check('gebruinde huid: waarschuwing verschijnt en gaat mee in het bericht', async () => {
    await page.locator('.check', { hasText: 'gebruind' }).click();
    const w = await page.locator('[data-warn]').textContent();
    if (!w.includes('kan de behandeling niet doorgaan') || !(await page.locator('[data-preview]').textContent()).includes('gebruind')) throw new Error(w);
  });
  await check('afspraak compleet: WhatsApp naar +31 6 38714353 met alles ingevuld', async () => {
    const f = page.locator('[data-form="boek"]');
    const t = await f.locator('[name=time]:not(:disabled)').first().getAttribute('value');
    await f.locator('.slots label', { hasText: t }).click();
    await f.locator('[name=name]').fill('Test (voorbeeld)'); await f.locator('[name=phone]').fill('06 12345678');
    await f.locator('[name=notes]').fill('eerste keer laseren');
    await page.locator('[data-via=wa]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''), text = decodeURIComponent(url.split('text=')[1] || '');
    if (!url.startsWith('https://wa.me/31638714353?text=')) throw new Error(url);
    for (const s of ['Mix & Match, 4 zones', 'Oksels, Bikinilijn, Bovenbenen, Onderbenen (€95 per behandeling)', `donderdag 17 december 2026 om ${t}`, 'gebruind', 'eerste keer laseren', 'Test (voorbeeld)']) if (!text.includes(s)) throw new Error(`mist: ${s} in ${text}`);
  });
  await check('liever via Instagram: gekopieerd en Instagram opent', async () => {
    await page.locator('[data-via=ig]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[1] ?? ''), clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/baelaser') || !clip.includes('Mix & Match')) throw new Error(url);
  });
  await check('gratis intake kiezen: gratis, geen zones nodig', async () => {
    await page.locator('#salon').scrollIntoViewIfNeeded();
    await page.locator('[data-book=intake]').click(); await page.waitForTimeout(400);
    if ((await page.locator('[data-t-sum]').textContent()) !== 'Gratis' || !(await page.locator('[data-preview]').textContent()).includes('Gratis intake + proefbehandeling')) throw new Error('intake');
  });
  await ctx.close();
}

console.log('Na de actie');
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2027-01-05T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('na 31 december: okselactie verdwijnt, gewone prijs €35', async () => {
    const t = await page.locator('#pane-oksels').evaluate((e) => e.textContent);
    if (t.includes('24,99') || !t.includes('€35') || !t.includes('afgelopen')) throw new Error(t);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel en alle prijzen zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible())) throw new Error('titel');
    for (const id of ['full', 'mix', 'face', 'oksels']) if (!(await page.locator(`#pane-${id}`).isVisible())) throw new Error(id);
  });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('minder beweging: hero zonder scroll-effect, eindresultaat direct te zien', async () => {
    const h = await p2.locator('[data-hero]').evaluate((e) => e.offsetHeight);
    if (h > 1300 || !(await p2.locator('.hero__title').isVisible()) || (await p2.locator('[data-laser]').getAttribute('data-session')) !== '6') throw new Error(`hoogte ${h}`);
  });
  await ctx2.close();
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
