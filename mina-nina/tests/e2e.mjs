// Browsertests op ./public met Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5602;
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
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('trapboog schuift uit elkaar en wisselt van decoratie', async () => {
    await page.waitForTimeout(1800);
    const a = parseFloat(await page.locator('[data-wall]').evaluate((e) => e.style.getPropertyValue('--sp')));
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(1200);
    const b = parseFloat(await page.locator('[data-wall]').evaluate((e) => e.style.getPropertyValue('--sp')));
    const on = await page.locator('[data-slide].on').evaluate((e) => [...e.parentNode.children].indexOf(e));
    if (!(b > a + 20 && on === 3)) throw new Error(`${a} → ${b}, dia ${on}`);
  });
  await check('gelegenheden: Doop toont 12 decoraties, pijltjes naar Evenementen', async () => {
    await page.locator('#t-doop').click();
    const n = await page.locator('#p-doop .item').count();
    await page.locator('#t-doop').press('ArrowRight');
    if (n !== 12 || !(await page.locator('#p-events').isVisible())) throw new Error(String(n));
  });
  await check('vergroting bladert binnen de gelegenheid', async () => {
    await page.locator('#p-events .shot').first().click();
    const a = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('ArrowRight');
    const b = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('Escape');
    if (a === b || !b.includes('2 / 12')) throw new Error(b);
  });
  await check('items: + zet item in de aanvraag, verzendbaar gemarkeerd', async () => {
    await page.locator('[data-add=kaarsen]').click(); await page.locator('[data-add=welkom]').click();
    const t = await page.locator('[data-sum]').innerText();
    const ships = await page.locator('.badge--ship').count();
    if (!t.includes('Doop- en palmkaarsen') || !t.includes('Welkomstborden') || ships !== 5) throw new Error(`${t} ${ships}`);
  });
  await check('levering Verzenden vraagt om verzendadres', async () => {
    await page.locator('.chips span', { hasText: /^Verzenden$/ }).click();
    if (!(await page.locator('[data-where-lbl]').textContent()).includes('Verzendadres')) throw new Error('niet');
  });
  await check('versturen zonder datum, naam en telefoon geeft een melding', async () => {
    await page.locator('[data-form] button[type=submit]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('datum') || !t.includes('naam') || !t.includes('telefoon')) throw new Error(t);
  });
  await check('compleet: offerte gekopieerd en Instagram opent', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    await page.locator('.chips span', { hasText: /^Doop$/ }).click();
    await page.fill('[name=date]', '2027-05-16'); await page.fill('[name=place]', 'Hengelo (voorbeeld)');
    await page.fill('[name=theme]', 'wit en groen'); await page.fill('[name=name]', 'Test (voorbeeld)'); await page.fill('[name=phone]', '06 12345678');
    await page.locator('[data-form] button[type=submit]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''); const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/mina_nina_design')) throw new Error(url);
    for (const t of ['Gelegenheid: Doop', 'zondag 16 mei 2027', 'Doop- en palmkaarsen', 'Levering: Verzenden', 'Verzendadres/land: Hengelo', 'wit en groen', 'Test (voorbeeld)']) if (!clip.includes(t)) throw new Error(`mist: ${t}`);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, prijzen en foto’s zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.card').first().isVisible()) || !(await page.locator('.shot img').first().isVisible())) throw new Error('onzichtbaar');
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
