// Browsertests op ./public met Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5632;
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
  await check('WebGL-stof wordt getekend', async () => {
    await page.waitForTimeout(1200);
    if (!(await page.locator('[data-silk]').evaluate((c) => c.classList.contains('is-ready')))) throw new Error('niet');
  });
  await check('prijslijst klopt (€55 / €60 / €65 / €20 / €30 / €1,50, verlenging in overleg)', async () => {
    const t = await page.locator('.board').innerText();
    for (const s of ['€55', '€60', '€65', '€20', '€30', '€1,50', 'in overleg', 'RUSSIAN MANICURE']) if (!t.toUpperCase().includes(s.toUpperCase())) throw new Error(s);
  });
  await check('uitleg-knop en + delen dezelfde keuze', async () => {
    await page.locator('.arch [data-add=biab]').click();
    const pressed = await page.locator('.board [data-add=biab]').getAttribute('aria-pressed');
    if (pressed !== 'true' || (await page.locator('[data-ticket-sum]').textContent()) !== '€55') throw new Error(pressed);
  });
  await check('cadeaubon: namen en bedrag verschijnen op de achterkant en hij draait om', async () => {
    await page.locator('.giftform .chips span', { hasText: '€100' }).click();
    await page.fill('[name=for]', 'Mama'); await page.fill('[name=from]', 'Sara');
    const [f, a, flip] = await page.evaluate(() => [document.querySelector('[data-gc-for]').textContent, document.querySelector('[data-gc-amount]').textContent, document.querySelector('[data-gc]').classList.contains('flip')]);
    if (f !== 'Mama' || a !== '€100' || !flip) throw new Error(`${f} ${a} ${flip}`);
  });
  await check('cadeaubon in aanvraag: totaal €155', async () => {
    await page.locator('[data-add-gift]').click();
    if ((await page.locator('[data-ticket-sum]').textContent()) !== '€155') throw new Error(await page.locator('[data-ticket-sum]').textContent());
  });
  await check('acryl geeft de melding uit de huisregels', async () => {
    await page.locator('#afspraak .chips span', { hasText: /^Acryl$/ }).click();
    if (!(await page.locator('[data-hint]').textContent()).includes('niet verwijderd')) throw new Error('geen hint');
    await page.locator('#afspraak .chips span', { hasText: /^Niets$/ }).click();
  });
  await check('versturen zonder datum, naam en huisregels geeft een melding', async () => {
    await page.locator('[data-form] button[type=submit]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('datum') || !t.includes('naam') || !t.includes('huisregels')) throw new Error(t);
  });
  await check('compleet: aanvraag gekopieerd en Instagram opent', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    await page.fill('[name=date]', '2027-01-08'); await page.locator('#afspraak .chips span', { hasText: /^vr$/ }).click();
    await page.fill('[data-form] [name=name]', 'Test (voorbeeld)'); await page.fill('[name=phone]', '06 12345678');
    await page.locator('.check span').click();
    await page.locator('[data-form] button[type=submit]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''); const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/biabclinic_')) throw new Error(url);
    for (const t of ['nieuwe klant', 'aanbetaling', 'BIAB behandeling (€55)', 'Cadeaubon: €100 voor Mama van Sara', 'Totaal: €155', 'vrijdag 8 januari 2027', 'Test (voorbeeld)']) if (!clip.includes(t)) throw new Error(`mist: ${t}`);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, prijzen en foto’s zichtbaar', async () => {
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
