// Browsertests op ./public met Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5663;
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
  await page.clock.setFixedTime(new Date('2026-12-09T12:00:00'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('hero: VESNA-reliëf rendert in WebGL en de belichting verandert bij scrollen', async () => {
    await page.waitForTimeout(800);
    const px = () => page.locator('[data-emboss]').evaluate((c) => { const d = c.toDataURL('image/png'); return d.length; });
    const shot = () => page.locator('[data-emboss]').screenshot();
    const a = await shot();
    if (await page.locator('.hero.no-gl').count()) throw new Error('geen WebGL');
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(1200);
    const b = await shot();
    if (a.equals(b)) throw new Error('beeld verandert niet');
    await px();
  });
  await check('prijslijst: 6 sets met de prijzen uit de highlight', async () => {
    await page.evaluate(() => scrollTo(0, document.querySelector('#prijzen').offsetTop));
    const t = await page.locator('.sets').innerText();
    for (const x of ['ONE BY ONE', 'LIGHT VOLUME', 'WISPY / HYBRID', 'SIGNATURE LUX SET', 'MEGA VOLUME', 'LASH CUSTOM', '€55', '€60', '€70', '€75']) if (!t.toUpperCase().includes(x)) throw new Error(`mist ${x}`);
  });
  await check('bijvullen toont de bijvulprijzen (€50 … €65)', async () => {
    await page.locator('[data-mode=fill]').click();
    const t = await page.locator('.sets').innerText();
    if (!t.includes('€50') || !t.includes('€65') || t.includes('€55')) throw new Error(t.slice(0, 120));
  });
  await check('3D-studio: Mega Volume tekent meer wimpers dan One by One', async () => {
    const ink = () => page.locator('[data-lash3d]').evaluate((c) => { const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < x.length; i += 16) if (x[i + 3] > 200 && x[i] < 90) n++; return n; });
    await page.locator('[data-set=one]').click(); await page.waitForTimeout(1500); const a = await ink();
    await page.locator('[data-set=mega]').click(); await page.waitForTimeout(1500); const b = await ink();
    if (!(b > a * 1.3)) throw new Error(`${a} → ${b}`);
    const lbl = await page.locator('.studio__lbl').innerText();
    if (!lbl.includes('Mega Volume') || !lbl.includes('€65')) throw new Error(lbl);
  });
  await check('set kiezen bij de prijzen zet hem in het afspraakformulier', async () => {
    if ((await page.locator('[name=set]').inputValue()) !== 'mega' || !(await page.locator('input[name=mode][value=fill]').isChecked())) throw new Error('niet gesynchroniseerd');
  });
  await check('3D-ring met werk draait tijdens scrollen', async () => {
    const top = await page.evaluate(() => document.querySelector('[data-ringsec]').offsetTop);
    await page.evaluate((y) => scrollTo(0, y), top); await page.waitForTimeout(700);
    const a = await page.locator('[data-ring]').evaluate((e) => parseFloat(e.style.getPropertyValue('--rot')));
    await page.evaluate((y) => scrollTo(0, y + innerHeight), top); await page.waitForTimeout(900);
    const b = await page.locator('[data-ring]').evaluate((e) => parseFloat(e.style.getPropertyValue('--rot')));
    if (!(Math.abs(b - a) > 40)) throw new Error(`${a} → ${b}`);
  });
  await check('lightbox opent en bladert met de pijltjes', async () => {
    await page.locator('[data-zoom]').first().click();
    const c1 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('ArrowRight');
    const c2 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('Escape');
    if (!c1.includes('1 / 16') || !c2.includes('2 / 16')) throw new Error(`${c1} | ${c2}`);
  });
  await check('Enschede: elke 3 weken, met voorbeelddata', async () => {
    const t = await page.locator('#enschede').innerText();
    if (!t.includes('Elke 3 weken') || !t.includes('Voorbeelddata')) throw new Error(t.slice(0, 80));
  });
  await check('afsprakenbeleid uit de post staat erin (24 uur, 50%, €10, 15 minuten)', async () => {
    const t = await page.locator('.rules').innerText();
    for (const x of ['24 uur', '50%', '€10', '15 minuten', 'no-show']) if (!t.toLowerCase().includes(x.toLowerCase())) throw new Error(`mist ${x}`);
  });
  await check('afspraak: volle datum is uitgeschakeld, bezette tijd ook', async () => {
    if (!(await page.locator('input[name=date][value="2026-12-19"]').isDisabled())) throw new Error('19 dec niet vol');
    await page.locator('input[name=date][value="2027-01-09"] + span').click();
    if (!(await page.locator('input[name=time][value="12:00"]').isDisabled()) || await page.locator('input[name=time][value="10:00"]').isDisabled()) throw new Error('slots fout');
  });
  await check('bijvullen na meer dan 3 weken geeft een eerlijke melding', async () => {
    await page.locator('[name=weeks]').selectOption('4');
    if (await page.locator('[data-weeks-hint]').isHidden()) throw new Error('geen melding');
  });
  await check('afspraak zonder tijd, naam en akkoord geeft een melding', async () => {
    await page.locator('[data-form="afspraak"] button[type=submit]').click();
    const t = await page.locator('[data-form="afspraak"] [data-error]').textContent();
    if (!t.includes('tijd') || !t.includes('naam') || !t.includes('afsprakenbeleid')) throw new Error(t);
  });
  await check('afspraak compleet: kaartje klopt, gekopieerd en Instagram opent', async () => {
    await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
    const af = page.locator('[data-form="afspraak"]');
    await af.locator('[name=set]').selectOption('lux'); await af.locator('input[name=mode][value=new] + span').click();
    await af.locator('input[name=time][value="14:00"] + span').click();
    await af.locator('[name=name]').fill('Test (voorbeeld)'); await af.locator('[name=phone]').fill('06 12345678');
    await af.locator('.check span').click();
    const card = await page.locator('[data-card]').innerText();
    if (!card.includes('Signature Lux Set') || !card.includes('€70') || !card.includes('9 januari, 14:00')) throw new Error(card);
    await af.locator('button[type=submit]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''); const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/vesna.beautyinstitute')) throw new Error(url);
    for (const t of ['Signature Lux Set, nieuwe set (€70)', 'zaterdag 9 januari 2027 om 14:00 in Enschede', 'Test (voorbeeld)', 'afsprakenbeleid']) if (!clip.includes(t)) throw new Error(`mist: ${t}`);
  });
  await check('datum “Anders” vraagt om een voorkeur, zonder tijd', async () => {
    await page.locator('input[name=date][value=anders] + span').click();
    if (await page.locator('[data-other]').isHidden()) throw new Error('geen veld');
    await page.locator('[name=other]').fill('een vrijdag in februari');
    if (!(await page.locator('[data-preview]').textContent()).includes('in overleg: een vrijdag in februari')) throw new Error('preview');
  });
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, prijzen, beleid en foto’s zichtbaar', async () => {
    if (!(await page.locator('.hero__title').isVisible()) || !(await page.locator('.set').first().isVisible()) || !(await page.locator('.rule').first().isVisible()) || !(await page.locator('.shot img').first().isVisible())) throw new Error('onzichtbaar');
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
