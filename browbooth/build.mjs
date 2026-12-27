// Bouwt ./public voor The Brow Booth. Gebruik: npm run build (concept, noindex) of LIVE=1 npm run build (voor thebrowbooth.nl).
// Bron: Instagram @thebrowbooth.nl (profiel, grid, highlights SERVICES, CONTACT US en REVIEWS), zie bron/.
// CONCEPT: openingstijden en bezette tijden zijn een voorbeeld. Prijzen staan niet in de highlights.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const LIVE = process.env.LIVE === '1';
const site = {
  name: 'The Brow Booth', domain: 'thebrowbooth.nl', url: 'https://thebrowbooth.nl/', instagram: 'thebrowbooth.nl',
  phone: '+31 6 36 39 48 79', whatsapp: '31636394879',
  street: 'Krooshooplanden 15', zip: '7542 HZ', city: 'Enschede',
  // VOORBEELD: openingsdagen (0 = zondag) en tijden. Pas aan naar de echte agenda.
  closed: [0], slots: ['09:30', '10:30', '11:30', '13:00', '14:00', '15:00', '16:00', '17:00', '18:30'],
  full: ['2026-12-19', '2026-12-23', '2027-01-09'],
};
// Highlight SERVICES (11 november), teksten van de stories
const SERVICES = [
  { id: 'shaping', n: 'Brow Shaping', img: 's-shaping', min: '20–30 minuten', short: 'Waxen en epileren in jouw vorm',
    t: 'Bij Brow Shaping worden de wenkbrauwen zorgvuldig in de gewenste vorm gebracht door middel van waxen en epileren. Overtollige haartjes worden verwijderd en de wenkbrauwen worden netjes bijgewerkt voor een strakke, symmetrische en verzorgde uitstraling.',
    t2: 'Hierbij wordt rekening gehouden met de natuurlijke vorm van jouw wenkbrauwen en de vorm die het beste bij je gezicht past.',
    res: [['Vorm', 3, 4, 'weken']], note: 'Ongeveer 3–4 weken, afhankelijk van de haargroei' },
  { id: 'tint', n: 'Brow Tint', img: 's-tint', min: '45–60 minuten', short: 'Vorm + kleur in de haartjes',
    t: 'Brow Tint is een behandeling waarbij vooral de wenkbrauwhaartjes worden gekleurd voor een vollere, natuurlijke en verzorgde uitstraling.',
    t2: 'De wenkbrauwen worden vooraf zorgvuldig in model gebracht, waarna de tint wordt aangebracht in een kleur die past bij jouw wenkbrauwen en uitstraling.',
    res: [['Huid', 6 / 7, 10 / 7, '6–10 dagen'], ['Haartjes', 4, 5, '4–5 weken']], note: 'Dit hangt af van je huidtype, huidverzorging en nazorg' },
  { id: 'henna', n: 'Henna Brows', img: 's-henna', min: '45–60 minuten', short: 'Vorm + henna op haartjes én huid',
    t: 'Henna brows is de perfecte behandeling voor volle, strakke en mooi gedefinieerde wenkbrauwen. Tijdens de behandeling worden de wenkbrauwen in model gebracht en gekleurd met henna.',
    t2: 'De henna kleurt zowel de haartjes als de huid, waardoor een voller effect ontstaat en eventuele lege plekjes mooi worden opgevuld.',
    res: [['Huid', 5 / 7, 2, '5–14 dagen'], ['Haartjes', 4, 6, '4–6 weken']], note: 'Dit hangt af van je huidtype, huidverzorging en nazorg' },
];
const WORK = Array.from({ length: 20 }, (_, i) => `w${String(i + 1).padStart(2, '0')}`);
// Highlight REVIEWS (27 en 30 juni 2025): berichten van klanten, zonder namen
const REVIEWS = [
  ['Hey, heel erg bedankt nog voor de goede service. Wenkbrauwen zijn echt top, nog nooit betere gehad 😊 Ik ben vaste klant vanaf nu 🥰', 'hoe lief 🥹', '30 juni 2025'],
  ['dankjewell meid ben er zo blij mee 💕', '🥹🥹🤍', '27 juni 2025'],
  ['ben trouwens nogsteeds zo blij met het resultaat! 🫶', 'love it 🤍✨', '27 juni 2025'],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.street}, ${site.zip} ${site.city}`)}`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`), close: S(`<path d="M6 6l12 12M18 6 6 18" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  wa: S('<path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/>'),
  pin: S('<path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2Z"/>'),
  phone: S('<path fill="currentColor" d="M6.6 2.6 9 2l2 4.7-1.8 1.5a11 11 0 0 0 6.6 6.6l1.5-1.8L22 15l-.6 2.4A3 3 0 0 1 18.5 20 16.5 16.5 0 0 1 4 5.5a3 3 0 0 1 2.6-2.9Z"/>'),
  mail: S('<path fill="currentColor" d="M3 5h18v14H3V5Zm2 2v.4l7 5 7-5V7H5Z"/>'),
  spark: S('<path d="M12 3c.5 4.2 2.8 6.5 7 7-4.2.5-6.5 2.8-7 7-.5-4.2-2.8-6.5-7-7 4.2-.5 6.5-2.8 7-7Z" fill="currentColor"/>'),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  clock: S(`<circle cx="12" cy="12" r="8.5" ${st}/><path d="M12 7.5V12l3 2" ${st}/>`),
};
const logo = (cls = '') => `<span class="logo ${cls}"><img src="${img('logo')}" alt="" width="46" height="46"><span class="logo__t">The Brow Booth</span></span>`;
const mono = '<span class="mono" aria-hidden="true"><span>T</span><span>B</span></span>';

const ld = { '@context': 'https://schema.org', '@type': 'BeautySalon', name: site.name, url: site.url, telephone: site.phone.replace(/\s/g, ''),
  image: `${site.url}assets/img/logo-180.png`, description: 'Certified Brow Artist in Enschede: brow shaping, brow tint en henna brows.',
  address: { '@type': 'PostalAddress', streetAddress: site.street, postalCode: site.zip, addressLocality: site.city, addressCountry: 'NL' },
  sameAs: [ig], makesOffer: SERVICES.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.n } })) };

const head = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>The Brow Booth · Brow artist in Enschede · Henna brows, brow tint &amp; shaping</title>
<meta name="description" content="The Brow Booth in Enschede: Certified Brow Artist voor brow shaping, brow tint en henna brows. Bekijk de behandelingen, het werk en de reviews en boek direct je afspraak.">
<meta name="robots" content="${LIVE ? 'index, follow' : 'noindex, nofollow'}">
<link rel="canonical" href="${site.url}">
<meta property="og:type" content="website"><meta property="og:url" content="${site.url}"><meta property="og:title" content="The Brow Booth · Enschede"><meta property="og:description" content="Brow shaping, brow tint en henna brows. With love."><meta property="og:image" content="${site.url}assets/img/s-henna.webp"><meta property="og:locale" content="nl_NL">
<meta name="theme-color" content="#f2d6d8">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top" aria-label="The Brow Booth, naar boven">${logo()}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#services">Services</a><a href="#werk">My work</a><a href="#reviews">Reviews</a><a href="#contact">Contact</a></nav>
  <a class="btn btn--ink btn--sm nav__cta" href="#boeken"><span>Boek je afspraak</span></a>
</header>`;

const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="satin" data-satin aria-hidden="true"></canvas>
    <canvas class="brow" data-brow aria-hidden="true"></canvas>
    <div class="hero__copy">
      <p class="eyebrow">${I.spark}Certified Brow Artist · Enschede</p>
      <h1 class="hero__title"><span class="sr-only">The Brow Booth: </span><span class="ln"><span>Brows die bij</span></span> <span class="ln"><span><em>jou</em> passen.</span></span></h1>
      <p class="hero__lead">Brow shaping, brow tint en henna brows. Zorgvuldig in model gebracht, in een kleur die past bij jouw wenkbrauwen en uitstraling.</p>
      <div class="hero__actions"><a class="btn btn--ink magnetic" href="#boeken">${I.cal}<span>Boek je afspraak</span></a><a class="btn btn--line magnetic" href="#services"><span>Bekijk services</span></a></div>
    </div>
    <ol class="steps" data-steps aria-hidden="true"><li data-step="1"><b>01</b>Brow shaping<small>mapping &amp; vorm</small></li><li data-step="2"><b>02</b>Brow tint<small>kleur in de haartjes</small></li><li data-step="3"><b>03</b>Henna brows<small>haartjes én huid</small></li></ol>
    <p class="hero__hint" aria-hidden="true">Scroll</p>
  </div>
</section>`;

const highlights = `<nav class="hl" aria-label="Highlights">
  <ul class="wrap hl__in">${[['#services', 'Services'], ['#werk', 'My work'], ['#reviews', 'Reviews'], ['#contact', 'Contact us']].map(([h, t]) => `<li><a href="${h}"><span class="hl__ring"><span class="hl__c">${t}</span></span><span class="hl__l">${t}</span></a></li>`).join('')}</ul>
</nav>`;

const weeks = (lo, hi) => `style="--lo:${(lo / 6 * 100).toFixed(1)}%;--hi:${(hi / 6 * 100).toFixed(1)}%"`;
const services = `<section class="section sv" id="services" aria-labelledby="sv-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Services</p><h2 class="title" id="sv-h">Drie behandelingen, <em>één doel.</em></h2></div>
      <p class="lead">Mooi gedefinieerde wenkbrauwen die passen bij je gezicht. Per behandeling zie je hoe lang hij duurt en hoe lang je ervan geniet.</p></div>
    <ul class="cards">${SERVICES.map((s, i) => `<li class="reveal" style="--d:${i * 0.08}s"><article class="card tilt" id="sv-${s.id}">
      <h3 class="card__h"><span aria-hidden="true">•</span> ${s.n}</h3>
      <figure class="card__img"><img src="${img(s.img)}" alt="${s.n}: resultaat van The Brow Booth" loading="lazy"></figure>
      <p>${s.t}</p><p>${s.t2}</p>
      <dl class="card__facts"><div><dt>${I.clock}Behandelduur</dt><dd>${s.min}</dd></div></dl>
      <div class="res"><p class="res__h">Resultaatduur</p>
        ${s.res.map(([l, lo, hi, txt]) => `<div class="res__row"><span>${l}</span><span class="res__bar" ${weeks(lo, hi)}><i></i></span><b>${txt}</b></div>`).join('')}
        <p class="res__scale" aria-hidden="true"><span>0</span><span>2</span><span>4</span><span>6 wk</span></p>
        <p class="res__note">${s.note}</p></div>
      <button class="btn btn--line btn--full" type="button" data-pick="${s.id}"><span>Boek ${s.n}</span>${I.arrow}</button>
    </article></li>`).join('')}</ul>
    <p class="sv__ps">Twijfel je welke bij je past? Kies er een en zet je vraag in de opmerking, dan denkt The Brow Booth met je mee.</p>
  </div>
</section>`;

const work = `<section class="section wk" id="werk" aria-labelledby="wk-h" data-wk>
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">My work</p><h2 class="title" id="wk-h">Elke brow, <em>met liefde.</em></h2></div>
      <p class="lead">Echte resultaten uit de salon in Enschede. Sleep of scroll om de ring te draaien, tik op een foto om hem groot te bekijken.</p></div>
  </div>
  <div class="ring" data-ring><ul class="ring__in" data-ring-in>${WORK.map((n, i) => `<li style="--i:${i}"><button class="shot" type="button" data-zoom="${img(n)}" data-label="Resultaat ${i + 1}"><img src="${img(n)}" alt="Wenkbrauwen na een behandeling bij The Brow Booth, foto ${i + 1}" loading="lazy" draggable="false"></button></li>`).join('')}</ul></div>
  <div class="wrap wk__foot"><div class="ring__nav"><button class="round" type="button" data-ring-prev aria-label="Draai terug">${I.arrowL}</button><button class="round" type="button" data-ring-next aria-label="Draai verder">${I.arrow}</button></div>
    <a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Meer op Instagram @${site.instagram}</a></div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;

const reviews = `<section class="section rv" id="reviews" aria-labelledby="rv-h">
  <div class="wrap rv__grid">
    <div><p class="eyebrow">Reviews</p><h2 class="title" id="rv-h">“Nog nooit <em>betere gehad.”</em></h2>
      <p class="lead">Berichten die klanten na hun afspraak stuurden, rechtstreeks uit de REVIEWS-highlight. Zonder namen, wel met de reactie van The Brow Booth.</p>
      <p class="rv__score">${mono}<span><b>Vaste klant</b> vanaf de eerste afspraak</span></p></div>
    <ul class="chats">${REVIEWS.map(([q, a, d], i) => `<li class="chat reveal" style="--d:${i * 0.1}s"><p class="chat__d">${d}</p><blockquote class="bubble bubble--in"><p>${esc(q)}</p></blockquote><p class="bubble bubble--out">${esc(a)}</p></li>`).join('')}</ul>
  </div>
</section>`;

const book = `<section class="section bk" id="boeken" aria-labelledby="bk-h">
  <div class="wrap bk__grid">
    <div class="bk__side">
      <p class="eyebrow">Boeken</p><h2 class="title" id="bk-h">Kies je dag, <em>kies je tijd.</em></h2>
      <p class="lead">Geen heen-en-weer in de DM's: kies je behandeling, een vrije dag en een tijd. Je aanvraag gaat in één bericht naar The Brow Booth.</p>
      <div class="cal" data-cal>
        <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
        <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => `<span>${x}</span>`).join('')}</div>
        <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een dag"></div>
        <ul class="cal__lg" aria-hidden="true"><li><i class="lg lg--free"></i>Tijden vrij</li><li><i class="lg lg--full"></i>Volgeboekt</li><li><i class="lg lg--pick"></i>Jouw dag</li></ul>
        <p class="cal__status" data-cal-status aria-live="polite">Nog geen dag gekozen.</p>
        <p class="cal__ex">Voorbeeldagenda: openingstijden en bezette tijden zijn een voorbeeld tot hij gekoppeld is aan de echte agenda.</p>
      </div>
    </div>
    <form class="form" data-form="boek" data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <fieldset class="field"><legend>Behandeling</legend><div class="opts opts--t">${SERVICES.map((s, i) => `<label><input type="radio" name="treat" value="${s.id}"${i === 2 ? ' checked' : ''}><span><b>${s.n}</b><small>${s.short} · ${s.min}</small></span></label>`).join('')}</div></fieldset>
      <div class="field"><span class="field__lbl">Dag</span><p class="picked" data-picked>Kies een dag in de kalender.</p><input type="hidden" name="date"></div>
      <fieldset class="field"><legend>Tijd</legend><div class="slots" data-slots><p class="fine">Kies eerst een dag.</p></div></fieldset>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <label class="check"><input type="checkbox" name="first"><span>Dit is mijn eerste afspraak bij The Brow Booth</span></label>
      <label class="field"><span class="field__lbl">Wensen of vragen <small>(optioneel)</small></span><input name="notes" placeholder="Bijv. natuurlijke vorm, iets donkerder"></label>
      <div class="total"><div><span>Jouw afspraak</span><p data-t-what></p><p data-t-when>Nog geen dag</p></div><b data-t-dur></b></div>
      <div class="preview"><span>Je bericht</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <div class="send"><button class="btn btn--ink" type="submit" data-via="wa">${I.wa}<span>Verstuur via WhatsApp</span></button><button class="btn btn--line" type="submit" data-via="ig">${I.ig}<span>Liever via Instagram</span></button></div>
      <p class="fine">WhatsApp opent met je afspraak al ingevuld naar ${site.phone}. Via Instagram wordt je bericht gekopieerd: plakken en versturen. Je afspraak staat vast zodra The Brow Booth bevestigt.</p>
    </form>
  </div>
</section>`;

const contact = `<section class="section ct" id="contact" aria-labelledby="ct-h">
  <div class="wrap ct__grid">
    <div class="ct__card reveal">
      <h2 class="ct__h" id="ct-h">Contact Us</h2>
      <ul class="ct__list">
        <li>${I.pin}<a href="${maps}" target="_blank" rel="noopener">${site.street}<br>${site.zip}, ${site.city}</a></li>
        <li>${I.phone}<a href="tel:${site.phone.replace(/\s/g, '')}">${site.phone}</a></li>
        <li>${I.ig}<a href="https://ig.me/m/${site.instagram}" target="_blank" rel="noopener">DM @${site.instagram}</a></li>
      </ul>
      <p class="ct__love"><span class="script">With Love</span><span>The Brow Booth</span></p>
      <a class="btn btn--line btn--sm" href="${maps}" target="_blank" rel="noopener">${I.pin}<span>Route plannen</span></a>
    </div>
    <div class="phone reveal" style="--d:.1s"><div class="phone__in"><img src="${img('c-phone')}" alt="Henna brows van dichtbij" loading="lazy"></div></div>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${mono}
  <p class="foot__name">The Brow Booth</p>
  <p class="script foot__s">With Love</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="tel:${site.phone.replace(/\s/g, '')}">${site.phone}</a><a href="#boeken">Boeken</a></nav>
  <p class="foot__fine">${site.domain} · ${site.street}, ${site.city} · © ${new Date().getFullYear()} The Brow Booth${LIVE ? '' : ' · Concept'} · Geen cookies, geen trackers.</p></div></footer>`;

const data = { t: Object.fromEntries(SERVICES.map((s) => [s.id, { n: s.n, min: s.min }])), closed: site.closed, slots: site.slots, full: site.full };
const index = `${head}
<body>
${nav}
<main id="main">
${hero}
${highlights}
${services}
${work}
${reviews}
${book}
${contact}
</main>
${footer}
<a class="dock" data-dock href="#boeken">${I.cal}<span>Boek je afspraak</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="tb-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head}<body><main class="lost">${mono}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--ink" href="/"><span>Naar thebrowbooth.nl</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', LIVE ? `User-agent: *\nAllow: /\nSitemap: ${site.url}sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
await writeFile('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site.url}</loc></url></urlset>\n`);
await writeFile('public/CNAME', `${site.domain}\n`);
console.log(`public/ gebouwd voor ${site.domain} (${LIVE ? 'live' : 'concept: noindex'})`);
