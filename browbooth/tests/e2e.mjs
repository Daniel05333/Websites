// Browsertests op ./public with Playwright + axe-core. Gebruik: npm test
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { server } from '../tools/serve.mjs';

const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
const PORT = 5679;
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
  await page.evaluate(() => { window.__o = []; window.open = (u) => window.__o.push(u); });
  await check('hero: satijn (WebGL) en brow mapping → tint → henna tijdens scrollen', async () => {
    await page.waitForTimeout(600);
    if (await page.locator('.hero.no-gl').count()) throw new Error('geen WebGL-satijn');
    const c = page.locator('[data-brow]'), s1 = await c.getAttribute('data-stage');
    await page.evaluate(() => scrollTo(0, (document.querySelector('[data-hero]').offsetHeight - innerHeight) * 0.45)); await page.waitForTimeout(900);
    const s2 = await c.getAttribute('data-stage'), on = await page.locator('[data-steps] li.on').getAttribute('data-step');
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-hero]').offsetHeight - innerHeight)); await page.waitForTimeout(900);
    const s3 = await c.getAttribute('data-stage'), h = +(await c.getAttribute('data-hairs')), hn = +(await c.getAttribute('data-henna'));
    if (!(s1 === '1' && s2 === '2' && on === '2' && s3 === '3' && h > 0.99 && hn > 0.9)) throw new Error(`${s1} ${s2}/${on} ${s3} haar ${h} henna ${hn}`);
  });
  await check('highlights: Services, My work, Reviews en Contact us linken naar hun sectie', async () => {
    const hrefs = await page.locator('.hl a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    if (hrefs.join() !== '#services,#werk,#reviews,#contact') throw new Error(hrefs.join());
    for (const h of hrefs) if (!(await page.locator(h).count())) throw new Error(`mist ${h}`);
  });
  await check('services: drie behandelingen met behandelduur en resultaatduur uit de highlight', async () => {
    const t = await page.locator('.cards').textContent();
    for (const s of ['Brow Shaping', '20–30 minuten', '3–4 weken', 'Brow Tint', '45–60 minuten', '6–10 dagen', '4–5 weken', 'Henna Brows', '5–14 dagen', '4–6 weken', 'waxen en epileren']) if (!t.includes(s)) throw new Error(`mist ${s}`);
  });
  await check('“Boek Brow Tint” zet Brow Tint in de afspraak', async () => {
    await page.locator('[data-pick=tint]').click(); await page.waitForTimeout(400);
    if (!(await page.locator('input[name=treat][value=tint]').isChecked()) || (await page.locator('[data-pick=tint]').getAttribute('aria-pressed')) !== 'true') throw new Error('niet gekozen');
    if ((await page.locator('[data-t-dur]').textContent()) !== '45–60 min') throw new Error(await page.locator('[data-t-dur]').textContent());
  });
  await check('my work: 3D-ring draait met de knoppen, lightbox bladert door alle 20', async () => {
    await page.locator('#werk').scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
    const ring = page.locator('[data-ring]'), f1 = await ring.getAttribute('data-front');
    await page.locator('[data-ring-next]').click(); await page.locator('[data-ring-next]').click(); await page.waitForTimeout(1200);
    const f2 = await ring.getAttribute('data-front');
    if (f1 === f2 || f2 == null) throw new Error(`${f1} → ${f2}`);
    await page.locator('[data-ring] li.is-front .shot').click(); await page.waitForTimeout(300);
    const c1 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('ArrowRight');
    const c2 = await page.locator('[data-lb-cap]').textContent(); await page.keyboard.press('Escape');
    const n = +c1.split(' / ')[0];
    if (!c1.endsWith('/ 20') || c2 !== `${n % 20 + 1} / 20` || n !== +f2 + 1) throw new Error(`${c1} | ${c2} | front ${f2}`);
  });
  await check('reviews: de drie berichten uit de highlight', async () => {
    const t = await page.locator('.chats').textContent();
    for (const s of ['nog nooit betere gehad', 'Ik ben vaste klant vanaf nu', 'dankjewell meid ben er zo blij mee', 'nogsteeds zo blij met het resultaat']) if (!t.includes(s)) throw new Error(`mist ${s}`);
  });
  await check('kalender: zondag dicht, verleden dicht, volgeboekt geeft een melding', async () => {
    if (!(await page.locator('[data-day="2026-12-13"]').isDisabled()) || !(await page.locator('[data-day="2026-12-08"]').isDisabled())) throw new Error('dicht');
    await page.locator('[data-day="2026-12-19"]').click();
    if (!(await page.locator('[data-cal-status]').textContent()).includes('volgeboekt') || await page.locator('[name=date]').inputValue()) throw new Error('vol');
  });
  await check('vrije dag kiezen toont tijden, bezette tijden zijn uit', async () => {
    await page.locator('[data-day="2026-12-17"]').click();
    const n = await page.locator('[name=time]').count(), off = await page.locator('[name=time]:disabled').count();
    if (n !== 9 || off < 1 || off >= 9) throw new Error(`${n} tijden, ${off} bezet`);
  });
  await check('zonder tijd, naam en telefoon: duidelijke melding', async () => {
    await page.locator('[data-via=wa]').click();
    const t = await page.locator('[data-error]').textContent();
    if (!t.includes('een tijd') || !t.includes('naam') || !t.includes('telefoon')) throw new Error(t);
  });
  await check('afspraak compleet: WhatsApp naar +31 6 36 39 48 79 met alles ingevuld', async () => {
    const f = page.locator('[data-form="boek"]');
    await f.locator('.opts--t label', { hasText: 'Henna Brows' }).click();
    const t = await f.locator('[name=time]:not(:disabled)').first().getAttribute('value');
    await f.locator('.slots label', { hasText: t }).click();
    await f.locator('[name=name]').fill('Test (voorbeeld)'); await f.locator('[name=phone]').fill('06 12345678');
    await f.locator('.check').click(); await f.locator('[name=notes]').fill('natuurlijke vorm');
    await page.locator('[data-via=wa]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[0] ?? ''), text = decodeURIComponent(url.split('text=')[1] || '');
    if (!url.startsWith('https://wa.me/31636394879?text=')) throw new Error(url);
    for (const s of ['Henna Brows (45–60 minuten)', `donderdag 17 december 2026 om ${t}`, 'eerste afspraak', 'natuurlijke vorm', 'Test (voorbeeld)']) if (!text.includes(s)) throw new Error(`mist: ${s} in ${text}`);
  });
  await check('liever via Instagram: gekopieerd en Instagram opent', async () => {
    await page.locator('[data-via=ig]').click(); await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__o[1] ?? ''), clip = await page.evaluate(() => navigator.clipboard.readText());
    if (!url.includes('ig.me/m/thebrowbooth.nl') || !clip.includes('Henna Brows')) throw new Error(url);
  });
  await check('contact: adres met route, telefoon en DM', async () => {
    const t = await page.locator('.ct__card').textContent(), hrefs = await page.locator('.ct__card a').evaluateAll((as) => as.map((a) => a.href));
    if (!t.includes('Krooshooplanden 15') || !t.includes('7542 HZ, Enschede')) throw new Error(t);
    if (!hrefs.some((h) => h.startsWith('tel:+31636394879')) || !hrefs.some((h) => h.includes('google.com/maps/search') && h.includes('Krooshooplanden'))) throw new Error(hrefs.join(' '));
  });
  await ctx.close();
}

console.log('Eigen domein');
await check('klaar voor thebrowbooth.nl: canonical, CNAME, sitemap en lokale SEO-gegevens', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8'), cname = await readFile(new URL('../public/CNAME', import.meta.url), 'utf8'), sm = await readFile(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  if (!html.includes('<link rel="canonical" href="https://thebrowbooth.nl/">') || cname.trim() !== 'thebrowbooth.nl' || !sm.includes('https://thebrowbooth.nl/')) throw new Error('domein');
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  if (ld['@type'] !== 'BeautySalon' || ld.address.streetAddress !== 'Krooshooplanden 15' || ld.telephone !== '+31636394879') throw new Error(JSON.stringify(ld));
});

console.log('Zonder JavaScript en met minder beweging');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await check('zonder JS: titel, services en werk zichtbaar', async () => {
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
