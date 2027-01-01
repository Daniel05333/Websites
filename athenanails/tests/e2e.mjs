// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5711;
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

console.log('Inhoud');
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const ext = [];
  page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) ext.push(r.url()); });
  await page.route(/salonized\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>agenda</title><p>Salonized test</p>' }));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const txt = await page.textContent('body');
  await check('bio-feiten: Rijnkade 34, Russische manicure, BIAB, sterile instruments, talen', () => ['Rijnkade 34, Arnhem', 'Russische manicure', 'Hard gel (BIAB)', 'Sterile instruments', 'Română', 'January bookings open'].every((t) => txt.includes(t)));
  await check('prijskaart letterlijk (alle 17 regels)', async () => {
    const rows = await page.$$eval('.rate li', (l) => l.map((li) => li.textContent.replace(/\s+/g, ' ').trim()));
    const want = ['Nude€45', 'Color€55', 'French or babyboomer€55', 'Level 1 (subtle)€50', 'Level 2 (basic)€55', 'Level 3 (detailed)€65', 'Level 4 (luxury)€70', 'Nail extensions€ +15', 'Foreign hard gel removal *€ +15', 'Chrome€ +5', 'Charms/crystals/pearls€ +2 P/N', 'Standalone hard gel removal *€20', 'Fresh manicure€20', 'Standalone hard gel removal * + fresh manicure€35'];
    const miss = want.filter((w) => !rows.includes(w));
    return !miss.length || miss;
  });
  await check('voetnoten en policy letterlijk (NL + EN)', () => txt.includes('Please send your inspiration photos ahead of time so I can provide an exact quote.') && txt.includes('Removal of my own work is complimentary when booking your follow up hard gel service.') && txt.includes('Standalone rate applies to removals of both foreign and my own work') && txt.includes('Bij een latere annulering of no-show reken ik 50% van het tarief') && txt.includes('For late cancellations or no-shows, a 50% fee applies'));
  await check('uitleg hard gel én Russische manicure', async () => (await page.isVisible('#russisch')) && (await page.isVisible('#hardgel')) && (await page.$$eval('.levels__l li', (l) => l.length)) === 4);
  await check('hygiëne: sterilisatie, time-lapse, 6 stappen, 3 gels', async () => (await page.$$eval('.hyg__img img', (l) => l.length)) === 2 && (await page.$$eval('.way li', (l) => l.length)) === 6 && (await page.$$eval('.gels__img img', (l) => l.length)) === 3);
  await check('alle afbeeldingen geladen met alt', async () => { await revealAll(page); await page.waitForTimeout(400); const bad = await page.$$eval('img', (l) => l.filter((i) => !(i.complete && i.naturalWidth > 0 && i.hasAttribute('alt'))).map((i) => i.src)); return !bad.length || bad; });
  await check('galerij: filter Art toont alleen art (3)', async () => {
    await page.click('[data-filter="art"]');
    const vis = await page.$$eval('[data-gal] > li', (l) => l.filter((li) => !li.hidden).map((li) => li.dataset.style));
    await page.click('[data-filter="all"]');
    return (vis.length === 3 && vis.every((s) => s === 'art')) || vis;
  });
  await check('policy-tabs: EN tonen, pijltjes terug naar NL', async () => {
    await page.dispatchEvent('#tab-en', 'click');
    const en = await page.isVisible('#pol-en') && !(await page.isVisible('#pol-nl'));
    await page.focus('#tab-en'); await page.keyboard.press('ArrowLeft');
    return en && (await page.isVisible('#pol-nl')) && (await page.evaluate(() => document.activeElement.id)) === 'tab-nl';
  });
  await check('voor/na: loopt vanzelf, schuiven zet handmatig', async () => {
    const anim = await page.$eval('.cmp', (e) => getComputedStyle(e).animationName);
    await page.$eval('[data-cmp-in]', (e) => { e.value = 30; e.dispatchEvent(new Event('input', { bubbles: true })); });
    return anim === 'sweep' && (await page.$eval('.cmp', (e) => e.classList.contains('is-manual') && e.style.getPropertyValue('--p') === '30%'));
  });
  const total = () => page.textContent('[data-total]');
  await check('calculator: nude €45 standaard', async () => (await total()) === '€45');
  await check('calculator: color + extensions + chrome + 3 charms = €81', async () => {
    await page.check('input[value="color"]'); await page.check('input[value="ext"]'); await page.check('input[value="chrome"]');
    await page.fill('input[name="charms"]', '3');
    return (await total()) === '€81' || await total();
  });
  await check('calculator: art level 3 toont ± en inspiratie-opmerking', async () => {
    await page.check('input[value="l3"]');
    return (await total()) === '± €91' && (await page.isVisible('[data-t-note]')) && (await page.textContent('[data-a-pick]')) === 'Hard gel (BIAB) with art, Level 3 (detailed)';
  });
  await check('calculator: losse removal zet add-ons uit (€20)', async () => {
    await page.check('input[value="rem"]');
    return (await total()) === '€20' && (await page.isDisabled('input[value="ext"]')) && (await page.isDisabled('input[name="charms"]')) && !(await page.isVisible('[data-t-note]'));
  });
  await check('geen externe verzoeken vóór klik op de agenda', () => !ext.length || ext);
  await check('agenda: Salonized laadt pas na klik, met terugvallink', async () => {
    const link = await page.getAttribute('[data-agenda-link]', 'href');
    await page.click('[data-open-agenda]');
    const f = await page.waitForSelector('[data-agenda] iframe');
    const src = await f.getAttribute('src');
    const fr = await f.contentFrame(); await fr.waitForSelector('text=Salonized test');
    const fb = await page.getAttribute('.agenda__fb a', 'href');
    return (link === 'https://house-of-nofa.salonized.com' && src === link && fb === link && (await f.getAttribute('title')).includes('Salonized')) || [link, src, fb];
  });
  await check('robots noindex + Disallow', async () => (await page.getAttribute('meta[name="robots"]', 'content')).includes('noindex') && (await (await page.request.get(base + '/robots.txt')).text()).includes('Disallow: /'));
  await ctx.close();
}

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 860 } });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: inhoud leesbaar, agenda via gewone link, beide policy-talen', async () => (await page.isVisible('[data-agenda-link]')) && !(await page.isVisible('[data-open-agenda]')) && (await page.isVisible('#pol-en')) && (await page.isVisible('#pol-nl')) && (await page.$$eval('.reveal', (l) => l.every((s) => getComputedStyle(s).opacity === '1'))));
  await ctx.close();
  const c2 = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
  const p2 = await c2.newPage();
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  await check('reduced motion: geen animaties', async () => (await p2.$eval('.col__spin', (e) => getComputedStyle(e).animationName)) === 'none' && (await p2.$eval('.cmp', (e) => getComputedStyle(e).animationName)) === 'none');
  await c2.close();
  await check('effecten lopen zonder muis (CSS-animatie)', async () => {
    const c3 = await browser.newContext({ viewport: { width: 390, height: 860 }, isMobile: true, hasTouch: true });
    const p3 = await c3.newPage(); await p3.goto(base + '/', { waitUntil: 'networkidle' });
    const names = await p3.evaluate(() => ['.col__spin', '.stage__tilt', '.hero__brand', '.medal', '.tip3', '.frieze__t', '.spec', '.levels__l li', '.rate', '.hyg__img', '.cmp', '.clip', '.ticket'].map((s) => getComputedStyle(document.querySelector(s)).animationName));
    await c3.close();
    return names.every((n) => n && n !== 'none') || names;
  });
}

await browser.close();
server.close();
console.log(`\n${passed} geslaagd, ${failed} mislukt`);
process.exit(failed ? 1 : 0);
