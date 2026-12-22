// Browsertests op ./public met Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5582;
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
const browser = await chromium.launch({ executablePath: exe });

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
  await check('taartdoos gaat open en de taart komt omhoog', async () => {
    await page.waitForTimeout(600);
    const a = Number(await page.locator('[data-box]').evaluate((e) => e.style.getPropertyValue('--rise')));
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(1200);
    const [o, r] = await page.locator('[data-box]').evaluate((e) => [Number(e.style.getPropertyValue('--open')), Number(e.style.getPropertyValue('--rise'))]);
    if (!(a < 0.1 && o > 0.9 && r > 0.9)) throw new Error(`${a} ${o} ${r}`);
  });
  await check('categorieën: Cupcakes toont 5, Cake sets 4', async () => {
    await page.locator('#t-cupcakes').click();
    const n = await page.locator('#p-cupcakes .item').count();
    await page.locator('#t-cupcakes').press('ArrowRight'); await page.locator('#t-cookies').press('ArrowRight');
    const m = await page.locator('#p-sets .item').count();
    if (n !== 5 || m !== 4 || !(await page.locator('#p-sets').isVisible())) throw new Error(`${n} ${m}`);
  });
  await check('vergroting: “Zoiets wil ik” zet de creatie als inspiratie in de aanvraag', async () => {
    await page.locator('#p-sets .shot').nth(1).click();
    await page.keyboard.press('ArrowLeft');
    await page.locator('[data-lb-want]').click(); await page.waitForTimeout(300);
    const t = await page.locator('[data-inspo]').innerText();
    if (!t.includes('Heartcake') || !(await page.locator('input[name=type][value=set]').isChecked())) throw new Error(t);
  });
  await check('cupcakes vragen om aantal stuks i.p.v. personen', async () => {
    await page.locator('.chips span', { hasText: 'Cupcakes' }).click();
    if (!(await page.locator('[data-pieces]').isVisible()) || await page.locator('[data-persons]').isVisible()) throw new Error('niet');
    await page.locator('.chips span', { hasText: 'Taart' }).click();
  });
  await check('korte termijn geeft een waarschuwing', async () => {
    const d = new Date(); d.setDate(d.getDate() + 5);
    await page.fill('[name=date]', d.toISOString().slice(0, 10));
    if (!(await page.locator('[data-lead]').textContent()).includes('2 weken')) throw new Error('geen hint');
  });
  await check('versturen zonder thema, naam en voorwaarden geeft een melding', async () => {
    await page.locator('[data-form] button[type=submit]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('thema') || !t.includes('naam') || !t.includes('voorwaarden')) throw new Error(t);
  });
  await check('compleet: aanvraag gekopieerd met datum, thema, personen en Instagram opent', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    await page.fill('[name=date]', '2027-03-20'); await page.fill('[name=persons]', '20');
    await page.fill('[name=theme]', 'Vintage roze en wit'); await page.fill('[name=allergy]', 'noten');
    await page.fill('[name=name]', 'Test (voorbeeld)'); await page.fill('[name=phone]', '06 12345678');
    await page.locator('.check span').click();
    await page.locator('[data-form] button[type=submit]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? '');
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/sycakesnl')) throw new Error(url);
    for (const t of ['zaterdag 20 maart 2027', 'Aantal personen: 20', 'Vintage roze en wit', 'Allergieën: noten', 'Inspiratie', 'Test (voorbeeld)']) if (!clip.includes(t)) throw new Error(`mist: ${t}`);
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, prijzen en foto’s zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.term').first().isVisible()) || !(await page.locator('.shot img').first().isVisible())) throw new Error('onzichtbaar');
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
