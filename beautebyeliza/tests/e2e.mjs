// Browsertests op ./public met Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5662;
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
  for (const p of ['/', '/training.html', '/404.html']) {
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
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('3D-wimpers krullen omhoog tijdens scrollen', async () => {
    await page.waitForTimeout(600);
    const shot = async () => page.locator('[data-lashes]').evaluate((c) => { const x = c.getContext('2d').getImageData(0, 0, c.width, Math.round(c.height * 0.4)).data; let n = 0; for (let i = 3; i < x.length; i += 16) if (x[i] > 80) n++; return n; });
    const a = await shot();
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(1500);
    const b = await shot();
    if (!(b > a * 1.5 + 20)) throw new Error(`${a} → ${b}`);
  });
  await check('behandelingen: + zet lash lift en full glam in de afspraak, gelegenheid verschijnt', async () => {
    await page.locator('[data-add=lashlift]').click(); await page.locator('[data-add=mu-full]').click();
    const t = await page.locator('[data-ticket-list]').innerText();
    if (!t.includes('Lash lift') || !t.includes('Full glam') || await page.locator('[data-occasion]').isHidden()) throw new Error(t);
  });
  await check('voor/na lash lift werkt met het toetsenbord', async () => {
    const r = page.locator('.ba__range'); await r.focus(); for (let i = 0; i < 10; i++) await r.press('ArrowLeft');
    if ((await page.locator('[data-ba]').evaluate((e) => e.style.getPropertyValue('--x'))) !== '40%') throw new Error('niet');
  });
  await check('filter Lash lift toont alleen lash-foto’s', async () => {
    await page.locator('[data-f=lash]').click();
    const v = await page.evaluate(() => [...document.querySelectorAll('[data-grid] li')].filter((l) => !l.hidden).map((l) => l.dataset.cat));
    if (!v.length || v.some((c) => c !== 'lash')) throw new Error(v.join());
  });
  await check('regels uit de highlight staan erin (aanbetaling, 10 minuten)', async () => {
    const t = await page.locator('.rules').innerText();
    if (!t.includes('aanbetaling') || !t.includes('10 minuten')) throw new Error(t.slice(0, 80));
  });
  await check('afspraak zonder datum, naam en akkoord geeft een melding', async () => {
    await page.locator('[data-form="afspraak"] button[type=submit]').click();
    const t = await page.locator('[data-form="afspraak"] [data-error]').textContent();
    if (!t.includes('datum') || !t.includes('naam') || !t.includes('aanbetaling')) throw new Error(t);
  });
  await check('afspraak compleet: gekopieerd en Instagram opent', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    const af = page.locator('[data-form="afspraak"]');
    await af.locator('[name=occasion]').fill('Henna'); await af.locator('[name=date]').fill('2027-02-13'); await af.locator('[name=time]').fill('14:00');
    await af.locator('[name=name]').fill('Test (voorbeeld)'); await af.locator('[name=phone]').fill('06 12345678');
    await af.locator('.check span').click(); await af.locator('button[type=submit]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''); const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/beautebyeliza')) throw new Error(url);
    for (const t of ['Lash lift, Full glam', 'Gelegenheid: Henna', 'zaterdag 13 februari 2027, klaar om 14:00', 'Test (voorbeeld)', 'aanbetaling']) if (!clip.includes(t)) throw new Error(`mist: ${t}`);
  });
  await check('link naar de trainingspagina werkt', async () => {
    await page.locator('.promo a[href="training.html"]').click(); await page.waitForLoadState('networkidle');
    if (!page.url().endsWith('/training.html') || !(await page.locator('h1').innerText()).includes('certified')) throw new Error(page.url());
  });
  await check('training: “Meld je aan” kiest de pro-training', async () => {
    await page.locator('[data-pick-training=pro]').click(); await page.waitForTimeout(300);
    if (!(await page.locator('input[name=training][value=pro]').isChecked())) throw new Error('niet');
  });
  await check('training: aanmelding compleet gekopieerd', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    const tf = page.locator('[data-form="training"]');
    await tf.locator('.chips span', { hasText: 'Ik werk al als MUA' }).click();
    await tf.locator('[name=when]').fill('een zaterdag in maart'); await tf.locator('[name=name]').fill('Test (voorbeeld)'); await tf.locator('[name=phone]').fill('06 12345678');
    await tf.locator('button[type=submit]').click(); await page.waitForTimeout(300);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    for (const t of ['make-up training', '1-op-1 pro make-up training', 'Ik werk al als MUA', 'een zaterdag in maart', 'Test (voorbeeld)']) if (!clip.includes(t)) throw new Error(`mist: ${t}`);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, regels en foto’s zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.row').first().isVisible()) || !(await page.locator('.shot img').first().isVisible())) throw new Error('onzichtbaar');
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
