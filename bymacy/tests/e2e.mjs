// Browsertests op ./public met Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5592;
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
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('WebGL-zijde wordt getekend', async () => {
    await page.waitForTimeout(1000);
    if (!(await page.locator('[data-silk]').evaluate((c) => c.classList.contains('is-ready')))) throw new Error('niet getekend');
  });
  await check('prijzen kloppen met vev (BIAB €50, pedicure + BIAB €60, acryl €20)', async () => {
    const all = await page.evaluate(() => [...document.querySelectorAll('.menu')].map((m) => m.textContent).join(' '));
    for (const t of ['€50', '€35', '€60', '€20', '€15', 'geen medische pedicure']) if (!all.includes(t)) throw new Error(t);
  });
  await check('tab Pedicure via pijltjes', async () => {
    await page.locator('#t-biab').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    if (!(await page.locator('#p-pedicure').isVisible())) throw new Error('niet');
  });
  await check('afspraakbon: BIAB + French = €60 en 1½ uur', async () => {
    await page.locator('#t-biab').click();
    await page.locator('#p-biab [data-add=biab]').click(); await page.locator('#p-biab [data-add=french]').click();
    const [s, d] = [await page.locator('[data-ticket-sum]').textContent(), await page.locator('[data-ticket-dur]').textContent()];
    if (s !== '€60' || d !== '1½ uur') throw new Error(`${s} ${d}`);
  });
  await check('French zonder BIAB geeft een melding en blokkeert de agendaknop', async () => {
    await page.locator('#p-biab [data-add=biab]').click();
    if (!(await page.locator('[data-ticket-hint]').textContent()).includes('BIAB')) throw new Error('geen hint');
    const [popup] = await Promise.all([ctx.waitForEvent('page', { timeout: 1500 }).catch(() => null), page.locator('[data-book]').click()]);
    if (popup) throw new Error('opende toch');
  });
  await check('agendaknop gaat naar vev met een geldige keuze', async () => {
    await page.locator('#p-biab [data-add=biab]').click();
    const href = await page.locator('[data-book]').getAttribute('href');
    if (href !== 'https://vev.co/bymacy-nl') throw new Error(href);
  });
  await check('filter Pedicure toont alleen pedicure', async () => {
    await page.locator('[data-f=pedi]').click();
    const v = await page.evaluate(() => [...document.querySelectorAll('[data-grid] li')].filter((l) => !l.hidden).map((l) => l.dataset.cat));
    if (!v.length || v.some((c) => c !== 'pedi')) throw new Error(v.join());
  });
  await check('reviews-stapel bladert', async () => {
    await page.locator('[data-stack-next]').click();
    if ((await page.locator('[data-stack-i]').textContent()) !== '2') throw new Error('niet');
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
