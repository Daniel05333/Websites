// Bouwt ./public voor Mooibloem Events (elegant event decor, Nederland). Gebruik: npm run build
// Bron: Instagram @mooibloemevents (profiel, grid, highlight ✨), zie bron/.
// CONCEPT: namen van de opstellingen, bezette data en telefoonnummer zijn voorbeelden.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'Mooibloem Events', instagram: 'mooibloemevents',
  // Leeg = aanvraag wordt gekopieerd en Instagram opent. Met een nummer gaat hij direct naar WhatsApp.
  whatsapp: '',
  // VOORBEELD: al geboekte data. Vervang door hun echte agenda.
  busy: ['2026-12-12', '2026-12-19', '2026-12-26', '2027-01-09', '2027-01-16', '2027-01-30', '2027-02-06', '2027-02-13', '2027-02-14', '2027-03-06', '2027-03-20', '2027-04-17', '2027-05-08', '2027-05-15', '2027-06-05', '2027-06-12', '2027-06-19'],
};
const OCC = [['henna', 'Henna night'], ['bruiloft', 'Bruiloft'], ['verloving', 'Verloving'], ['celebration', 'Celebration']];
// Opstellingen: wat er op hun foto's te zien is. De namen zijn voorbeeldnamen.
const SETUPS = [
  { id: 'velvet', name: 'Velvet Rose', occ: ['henna', 'bruiloft'], imgs: ['velvet-roses', 'henna-neon'], text: 'Diep rood velours, een cascade van rode rozen en een zachte, gebogen bank. Warm, rijk en romantisch.', items: ['Rood velours backdrop', 'Rozencascade rond de bank', 'Ronde bank', 'Gouden bijzettafel en lichtstelen'] },
  { id: 'glow', name: 'Henna Glow', occ: ['henna'], imgs: ['henna-stage', 'venue-stage'], text: 'Rood gordijn in plooien, gouden lichtstelen en een neon "Henna Night". Een podium dat straalt op elke foto.', items: ['Rood geplooid backdrop', 'Gouden lichtstelen', 'Neon "Henna Night"', 'Bank met ibrik op tafel'] },
  { id: 'ivory', name: 'Ivory Drape', occ: ['bruiloft', 'verloving'], imgs: ['ivory-gold', 'ivory-drape'], text: 'Witte drapering in sierlijke bogen, gouden zuilen met kaarslicht en zachte rozen. Licht, tijdloos en chic.', items: ['Wit gedrapeerd backdrop', 'Gouden zuilen met kaarsen', 'Bouclé bank', 'Rozen in zacht roze'] },
  { id: 'swag', name: 'Red Swag', occ: ['henna', 'verloving'], imgs: ['red-swag', 'sena-roses-table'], text: 'Wit gordijn met een rode draperie, rozenzuilen en een koepel van rozen op rood velours. Speels en feestelijk.', items: ['Wit backdrop met rode draperie', 'Rozenzuilen', 'Rozenkoepel op velours', 'Ibrik met waxinelichtjes'] },
  { id: 'waves', name: 'Light Waves', occ: ['bruiloft', 'verloving', 'celebration'], imgs: ['light-waves', 'dubai'], text: 'Een verlichte golvenwand met witte bloemen en statafels in wit. Modern, sereen, met een Dubai-gevoel.', items: ['Verlichte golvenwand', 'Witte bloemcascade', 'Statafels in wit', 'Bank met ibrik'] },
  { id: 'butterfly', name: 'Butterfly Glow', occ: ['celebration', 'verloving'], imgs: ['butterfly', 'engaged'], text: 'Lichtgevende vlinders, een parelslinger en rode rozen op velours. Voor een feest dat net even anders is.', items: ['Rood velours backdrop', 'Lichtgevende vlinders', 'Parelslinger', 'Rozencascade'] },
  { id: 'arch', name: 'Rose Arch', occ: ['bruiloft', 'celebration'], imgs: ['wave-arch', 'rose-arch'], text: 'Een golvende boog of gouden frames, omarmd door rozenranken. Het perfecte decor voor jullie foto’s.', items: ['Boogwand of gouden frames', 'Rozenranken', 'Ronde bank', 'Bijzettafel'] },
];
const EXTRAS = [
  ['neon', 'Neon bord', 'Henna Night, Engaged of jullie eigen tekst.', 'engaged'],
  ['candy', 'Candy wall', 'Snoepwand met rozen, met jullie naam erop.', 'candy-wall'],
  ['banner', '“From Miss to Mrs”', 'Satijnen banner tussen het velours.', 'miss-mrs'],
  ['ibrik', 'Ibrik & kaarsen', 'Gouden ibrik op een dienblad met waxinelichtjes.', 'sena-ibrik'],
  ['pillar', 'Rozenzuil', 'Een losse zuil van rode rozen, ook bij de ingang.', 'rose-pillar'],
];
const GALLERY = [
  ['henna-stage', 'Henna night podium'], ['velvet-roses', 'Velvet & rozen'], ['ivory-gold', 'Ivory drape'], ['light-waves', 'Light waves'],
  ['rose-column', 'Rozenzuil'], ['butterfly', 'Butterfly glow'], ['red-swag', 'Red swag'], ['venue-stage', 'In de zaal'],
  ['wave-arch', 'Golvende boog'], ['henna-neon', 'Henna night neon'], ['velvet-lounge', 'Velvet lounge'], ['rose-arch', 'Gouden frames'],
  ['sena-lounge', 'Henna night'], ['rose-pillar', 'Rozenzuil bij de tafel'], ['sena-roses', 'Rode rozen'], ['jugs', 'Ibriks & kaarslicht'],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const pad = (n) => String(n).padStart(2, '0');
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.6 4.6 3.4 7.4 8 8-4.6.6-7.4 3.4-8 8-.6-4.6-3.4-7.4-8-8 4.6-.6 7.4-3.4 8-8Z" fill="currentColor"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// Pioenroos in lijnwerk, zoals in hun logo (procedureel getekend).
const peony = (() => {
  const P = [], f = (n) => n.toFixed(1);
  const rings = [[5, 14, 0.2], [7, 24, 0.9], [8, 34, 0.35], [10, 44, 1.3], [12, 50, 0.6]];
  for (const [n, r, off] of rings) {
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2, w = (Math.PI * 2) / n * 0.62;
      const pt = (ang, rad) => [50 + Math.cos(ang) * rad, 50 + Math.sin(ang) * rad];
      const [x0, y0] = pt(a - w * 0.5, r * 0.35), [x3, y3] = pt(a + w * 0.5, r * 0.35);
      const [c1x, c1y] = pt(a - w * 0.95, r * 1.05), [c2x, c2y] = pt(a + w * 0.95, r * 1.05);
      const [tx, ty] = pt(a, r * 1.02);
      const [wa, wb] = pt(a - w * 0.2, r * 0.93), [wc, wd] = pt(a + w * 0.2, r * 0.97);
      P.push(`M${f(x0)} ${f(y0)}C${f(c1x)} ${f(c1y)} ${f(wa)} ${f(wb)} ${f(tx)} ${f(ty)}C${f(wc)} ${f(wd)} ${f(c2x)} ${f(c2y)} ${f(x3)} ${f(y3)}`);
      for (const k of [-0.18, 0.05, 0.22]) { const [vx, vy] = pt(a + w * k, r * 0.42), [ux, uy] = pt(a + w * k * 1.4, r * 0.86); P.push(`M${f(vx)} ${f(vy)}L${f(ux)} ${f(uy)}`); }
    }
  }
  return `<svg class="peony" viewBox="0 0 100 100" aria-hidden="true"><path d="${P.join('')}" fill="none" stroke="currentColor" stroke-width=".28" stroke-linecap="round"/></svg>`;
})();
const logo = (cls = '', flower = false) => `<span class="logo ${cls}">${flower ? peony : ''}<span class="logo__m">Mooibloem</span><span class="logo__e">EVENTS</span></span>`;

const head = (title) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="Mooibloem Events: elegant event decor in heel Nederland. Stylings voor bruiloften, henna nights, verlovingen en celebrations. Check je datum en vraag direct je styling aan.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f5f0e8">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#f5f0e8"/><text x="50" y="66" font-family="Georgia,serif" font-weight="700" font-size="48" text-anchor="middle" fill="#7a1020">M</text></svg>')}">
<link rel="preload" href="/assets/fonts/cormorant-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo('logo--sm')}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#stylings">Stylings</a><a href="#extras">Extra’s</a><a href="#galerij">Galerij</a><a href="#werkwijze">Werkwijze</a></nav>
  <a class="btn btn--red btn--sm nav__cta" href="#datum"><span>Check je datum</span></a>
</header>`;

const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="bloom" data-bloom aria-hidden="true"></canvas>
    <div class="hero__copy">
      <p class="eyebrow">${I.spark}Elegant event decor · Nederland</p>
      <h1 class="hero__title"><span class="sr-only">Mooibloem Events. </span><span class="ln"><span>Laat jullie dag</span></span> <span class="ln"><span><em>openbloeien.</em></span></span></h1>
      <p class="hero__lead">Stylings voor bruiloften, henna nights, verlovingen en celebrations. Fluweel, rozen en goud, tot in het kleinste detail.</p>
      <div class="hero__actions"><a class="btn btn--red magnetic" href="#datum">${I.cal}<span>Check je datum</span></a><a class="btn btn--line magnetic" href="#stylings"><span>Bekijk stylings</span></a></div>
    </div>
    <p class="hero__hint" aria-hidden="true">Scroll · laat hem bloeien</p>
  </div>
</section>`;

const pillars = `<section class="pillars" aria-label="Waarvoor"><div class="wrap pillars__grid">
  ${[['henna-stage', 'Henna night', 'Rood, goud en kaarslicht'], ['ivory-gold', 'Bruiloft', 'Tijdloos en licht'], ['butterfly', 'Celebrations', 'Verloving, verjaardag, feest']].map(([n, t, s], i) => `<a class="pillar reveal tilt" href="#stylings" data-jump="${['henna', 'bruiloft', 'celebration'][i]}" style="--d:${i * 0.08}s"><figure><img src="${img(n)}" alt="" loading="lazy"></figure><span class="pillar__t">${t}</span><span class="pillar__s">${s}</span></a>`).join('')}
</div></section>`;

const stylings = `<section class="section st" id="stylings" aria-labelledby="st-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Onze stylings</p><h2 class="title" id="st-h">Kies jullie <em>opstelling.</em></h2></div>
      <div><p class="lead">Elke opstelling is op maat aan te passen aan jullie kleuren, zaal en wensen. Kies er één en hij staat meteen in je aanvraag.</p>
      <div class="filters" role="group" aria-label="Filter op gelegenheid"><button class="chip" type="button" data-f="alle" aria-pressed="true">Alles</button>${OCC.map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="false">${l}</button>`).join('')}</div></div></div>
    <ul class="setups" data-setups>${SETUPS.map((s, i) => `<li class="setup reveal" data-occ="${s.occ.join(' ')}" style="--d:${(i % 3) * 0.06}s">
      <figure class="setup__img tilt"><img src="${img(s.imgs[0])}" alt="Opstelling ${esc(s.name)} door Mooibloem Events" loading="lazy"><img class="setup__alt" src="${img(s.imgs[1])}" alt="" loading="lazy"><span class="setup__n">${pad(i + 1)}</span></figure>
      <div class="setup__body"><p class="setup__occ">${s.occ.map((o) => OCC.find(([k]) => k === o)[1]).join(' · ')}</p><h3>${s.name}</h3><p>${s.text}</p>
        <ul class="ticks">${s.items.map((x) => `<li>${I.check}${x}</li>`).join('')}</ul>
        <button class="btn btn--line btn--sm" type="button" data-pick="${s.id}" aria-pressed="false"><span>Kies deze styling</span>${I.arrow}</button></div></li>`).join('')}</ul>
    <p class="st__note">Prijs op aanvraag: afhankelijk van de opstelling, extra’s, zaal en datum. De namen van de opstellingen zijn een voorbeeld.</p>
  </div>
</section>`;

const extras = `<section class="section ex" id="extras" aria-labelledby="ex-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Extra’s</p><h2 class="title" id="ex-h">Maak het <em>helemaal van jullie.</em></h2></div><p class="lead">Combineer een opstelling met details die jullie gasten bijblijven. Tik aan wat je wilt en het gaat mee in je aanvraag.</p></div>
    <ul class="extras">${EXTRAS.map(([id, n, d, im], i) => `<li class="reveal" style="--d:${i * 0.05}s"><button class="extra tilt" type="button" data-extra="${id}" aria-pressed="false"><img src="${img(im)}" alt="" loading="lazy"><span class="extra__t">${n}</span><span class="extra__d">${d}</span><span class="extra__ok">${I.check}<span>Toegevoegd</span></span></button></li>`).join('')}</ul>
  </div>
</section>`;

const gallery = `<section class="gal" id="galerij" aria-labelledby="gl-h" data-gal>
  <div class="gal__sticky">
    <div class="wrap gal__head"><div><p class="eyebrow">Galerij</p><h2 class="title" id="gl-h">Onze mooiste <em>setups.</em></h2></div><p class="lead">Scroll door de zaal. Tik op een foto om hem groot te zien.</p></div>
    <div class="gal__stage"><ul class="gal__track" data-track>${GALLERY.map(([n, l], i) => `<li><button class="gshot" type="button" data-zoom="${img(n)}" data-label="${esc(l)}"><img src="${img(n)}" alt="${esc(l)}, styling door Mooibloem Events" loading="${i < 4 ? 'eager' : 'lazy'}"><span>${esc(l)}</span></button></li>`).join('')}</ul></div>
    <p class="gal__more wrap"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Meer op Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;

const how = `<section class="section how" id="werkwijze" aria-labelledby="hw-h"><div class="wrap">
  <div class="head"><p class="eyebrow">Werkwijze</p><h2 class="title" id="hw-h">Van idee <em>tot decor.</em></h2></div>
  <ol class="steps">${[['Check je datum', 'Zie meteen of jullie datum nog vrij is.'], ['Kies je styling', 'Een opstelling plus de extra’s die bij jullie passen.'], ['Persoonlijk voorstel', 'Mooibloem stemt alles af op jullie zaal, kleuren en wensen.'], ['Jullie dag', 'Jullie decor staat klaar en jullie hoeven nergens aan te denken.']].map(([t, d], i) => `<li class="reveal" style="--d:${i * 0.07}s"><span>${pad(i + 1)}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
</div></section>`;

const book = `<section class="section req" id="datum" aria-labelledby="rq-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Datum &amp; aanvraag</p><h2 class="title" id="rq-h">Is jullie datum <em>nog vrij?</em></h2>
      <p class="lead">Kies een datum in de kalender. Is hij vrij, vul dan je wensen in. Je aanvraag staat meteen compleet klaar.</p>
      <div class="cal" data-cal>
        <div class="cal__head"><button type="button" class="cal__nav" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="cal__nav" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
        <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een datum"></div>
        <p class="cal__legend"><span class="lg lg--free"></span>Vrij <span class="lg lg--busy"></span>Al geboekt <span class="lg lg--pick"></span>Jouw datum</p>
        <p class="cal__status" data-cal-status aria-live="polite">Nog geen datum gekozen.</p>
        <p class="cal__ex">Voorbeeldagenda: de geboekte data zijn een voorbeeld.</p>
      </div></div>
    <form class="form" data-form="aanvraag" data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <div class="field"><span class="field__lbl">Datum</span><p class="picked-date" data-picked-date>Kies een datum in de kalender.</p><input type="hidden" name="date"></div>
      <fieldset class="field"><legend>Gelegenheid</legend><div class="chips">${OCC.map(([k, l], i) => `<label><input type="radio" name="occ" value="${k}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</div></fieldset>
      <label class="field"><span class="field__lbl">Styling</span><select name="setup"><option value="">Nog geen idee, adviseer ons</option>${SETUPS.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
      <fieldset class="field"><legend>Extra’s <small>(optioneel)</small></legend><div class="chips">${EXTRAS.map(([id, n]) => `<label><input type="checkbox" name="extra" value="${id}"><span>${n}</span></label>`).join('')}</div></fieldset>
      <div class="field-row"><label class="field"><span class="field__lbl">Plaats of zaal</span><input name="place" placeholder="Bijv. zaal in Rotterdam"></label><label class="field"><span class="field__lbl">Aantal gasten <small>(ongeveer)</small></span><input name="guests" inputmode="numeric" placeholder="Bijv. 250"></label></div>
      <label class="field"><span class="field__lbl">Kleuren of wensen <small>(optioneel)</small></span><input name="wish" placeholder="Bijv. rood met goud, veel rozen"></label>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <div class="preview"><span>Je aanvraag</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--red btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Verstuur aanvraag</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanvraag al ingevuld.' : 'Je aanvraag wordt gekopieerd en Instagram opent: plakken en versturen.'} De datum is pas vastgelegd na bevestiging door Mooibloem.</p>
    </form>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo('logo--lg', true)}
  <p>Elegant event decor · Based in the Netherlands<br>Weddings, henna nights, celebrations &amp; special events</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#stylings">Stylings</a><a href="#galerij">Galerij</a><a href="#datum">Check je datum</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.name} · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { setups: Object.fromEntries(SETUPS.map((s) => [s.id, s.name])), extras: Object.fromEntries(EXTRAS.map(([id, n]) => [id, n])), occ: Object.fromEntries(OCC), busy: site.busy };
const index = `${head(`${site.name} · Elegant event decor · Bruiloft, henna night & celebrations`)}
<body>
${nav}
<main id="main">
${hero}
${pillars}
${stylings}
${extras}
${gallery}
${how}
${book}
</main>
${footer}
<a class="dock" data-dock href="#datum">${I.cal}<span>Check je datum</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="mb-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden')}<body><main class="lost">${logo('logo--lg', true)}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--red" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
