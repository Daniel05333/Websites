// Bouwt ./public voor Vesna Beauty Institute (Enschede). Gebruik: npm run build
// Bron: Instagram @vesna.beautyinstitute (profiel, grid, highlight Prices), zie bron/.
// CONCEPT: Enschede-data en tijden zijn een voorbeeld, telefoonnummer ontbreekt nog.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'Vesna Beauty Institute', city: 'Enschede', instagram: 'vesna.beautyinstitute',
  // Leeg = aanvraag wordt gekopieerd en Instagram opent. Met een nummer gaat hij direct naar WhatsApp.
  whatsapp: '',
  // VOORBEELD: "elke 3 weken in Enschede". Vervang door haar echte data.
  dates: ['2026-12-19', '2027-01-09', '2027-01-30', '2027-02-20', '2027-03-13'],
  slots: ['10:00', '12:00', '14:00', '16:00'],
  taken: { '2026-12-19': ['10:00', '12:00', '14:00', '16:00'], '2027-01-09': ['12:00'] }, // demo: al bezet
};
// Uit de highlight "Prices" (24 oktober). [id, naam, nieuwe set, bijvullen tot 3 weken, uitleg, stijl voor 3D]
const SETS = [
  ['one', 'One by One', 55, 50, 'Eén extension per eigen wimper. Natuurlijk, licht en verfijnd: je eigen wimpers, maar dan mooier.', 'one'],
  ['light', 'Light Volume', 60, 50, 'Kleine, lichte waaiers voor iets meer vulling. Zacht en fluffy, nog steeds natuurlijk.', 'light'],
  ['wispy', 'Wispy / Hybrid', 60, 50, 'Een mix van losse wimpers en waaiers met langere pieken. Textuur en die gewilde wispy look.', 'wispy'],
  ['lux', 'Signature Lux Set', 70, 60, 'Elke wimper voorzien van een extension. Vol, gelijkmatig en luxe: de signature van Vesna.', 'lux'],
  ['mega', 'Mega Volume', 75, 65, 'Dichte, donkere waaiers voor maximale volheid. Een statement-look met diepte.', 'mega'],
  ['custom', 'Lash Custom', 75, 65, 'Volledig gestyled op jouw oogvorm: lengte, krul en dikte precies afgestemd op jou.', 'custom'],
];
// [bestand, onderschrift] – onderschriften uit haar posts waar bekend.
const WORK = [
  ['l-green-lux', 'Wet look'], ['l-amaris', 'Dark brown Amaris lashset'], ['l-fluffy', 'Lash extensions'], ['l-anime', 'Anime lashes'],
  ['l-brown-1', 'Lash extensions'], ['l-fox', 'Foxeye'], ['l-green-2', 'Lash extensions'], ['l-wet', 'Dark brown wet look'],
  ['l-girl', 'Lash extensions'], ['l-mega', 'Volume'], ['l-blue', 'Lash extensions'], ['l-green-3', 'Lash extensions'],
  ['l-brows', 'Lash extensions'], ['l-spiky', 'Wet look'], ['l-mature', 'Lash extensions'], ['l-green-4', 'Brown lashes'],
];
const RING = ['l-green-lux', 'l-amaris', 'l-fox', 'l-anime', 'l-wet', 'l-girl', 'l-mega', 'l-blonde', 'l-green-1', 'l-brown-girl', 'l-compact', 'l-natural'];
// Uit de post "Afspraken beleid".
const RULES = [
  ['Kosteloos annuleren', 'Afspraken kunnen kosteloos worden geannuleerd of verzet tot 24 uur vóór de afspraak.'],
  ['Binnen 24 uur', 'Bij annulering binnen 24 uur vóór de afspraak wordt 50% van het bedrag in rekening gebracht.'],
  ['No-show', 'Bij een no-show wordt het gehele bedrag in rekening gebracht. Dit bedrag dient te worden voldaan vóór het maken van een nieuwe afspraak.'],
  ['10 minuten te laat', 'Bij 10 minuten te laat arriveren wordt een late fee van €10 gerekend.'],
  ['15 minuten of later', 'Bij 15 minuten of later wordt de afspraak geannuleerd en wordt het gehele bedrag in rekening gebracht.'],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const pad = (n) => String(n).padStart(2, '0');
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.6 4.6 3.4 7.4 8 8-4.6.6-7.4 3.4-8 8-.6-4.6-3.4-7.4-8-8 4.6-.6 7.4-3.4 8-8Z" fill="currentColor"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
};
const swash = '<svg class="swash" viewBox="0 0 120 10" aria-hidden="true"><path d="M2 6c20-6 40 4 58 0s38-5 58 0" fill="none" stroke="currentColor" stroke-width="1"/><path d="M14 7c18-3 32 2 46-1s30-3 46 0" fill="none" stroke="currentColor" stroke-width=".6"/></svg>';
const logo = (cls = '', sub = true) => `<span class="logo ${cls}"><span class="logo__v">VESNA</span><span class="logo__s">Beauty Institute</span>${sub ? '<span class="logo__d">Defined by elegance</span>' : ''}</span>`;

const DAYS = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
const MONTHS = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const d = (v) => new Date(`${v}T12:00`);

const head = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${site.name} · Lash extensions · ${site.city}</title>
<meta name="description" content="Vesna Beauty Institute: certified lash extensions in Enschede. One by One, Volume, Wispy, Signature Lux en Lash Custom. Bekijk de prijzen en vraag direct je afspraak aan.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f3efe8">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#f3efe8"/><text x="50" y="64" font-family="Georgia,serif" font-size="44" text-anchor="middle" fill="#2a2622">V</text></svg>')}">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo('logo--sm', false)}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#prijzen">Prijzen</a><a href="#werk">Werk</a><a href="#enschede">Enschede</a><a href="#beleid">Beleid</a></nav>
  <a class="btn btn--ink btn--sm nav__cta" href="#afspraak"><span>Afspraak</span></a>
</header>`;

const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="emboss" data-emboss aria-hidden="true"></canvas>
    <div class="hero__copy">
      <p class="eyebrow">${I.spark}Lash extensions · certified · ${site.city}</p>
      <h1 class="hero__title"><span class="sr-only">Vesna Beauty Institute. </span><span class="ln"><span>Defined</span></span> <span class="ln"><span><em>by elegance.</em></span></span></h1>
      <p class="hero__lead">Lash extensions op maat, van een natuurlijke One by One tot Mega Volume. Elke drie weken in Enschede, met een beperkt aantal plekken.</p>
      <div class="hero__actions"><a class="btn btn--ink magnetic" href="#afspraak"><span>Plan je afspraak</span>${I.arrow}</a><a class="btn btn--line magnetic" href="#prijzen"><span>Bekijk prijzen</span></a></div>
    </div>
    <p class="hero__hint" aria-hidden="true">Scroll</p>
  </div>
</section>`;

const intro = `<section class="intro" aria-label="Over Vesna"><div class="wrap intro__grid">
  <figure class="intro__img intro__img--a reveal"><img src="${img('m-silk')}" alt="" loading="lazy"></figure>
  <div class="intro__txt reveal"><p class="eyebrow">Vesna Beauty Institute</p><p class="intro__big">Rust, precisie en <em>een look die bij jou past.</em> Geen lopende band, maar een set die is afgestemd op jouw ogen.</p>
    <ul class="facts"><li><b>6</b><span>lash-stijlen</span></li><li><b>3</b><span>weken tot bijvullen</span></li><li><b>1</b><span>certified artist</span></li></ul></div>
  <figure class="intro__img intro__img--b reveal"><img src="${img('l-green-lux')}" alt="Wet look lash extensions bij Vesna" loading="lazy"></figure>
</div></section>`;

const prices = `<section class="section pr" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Price list · Lash treatments</p><h2 class="title" id="pr-h">Kies jouw <em>set.</em></h2></div>
      <div><p class="lead">Tik op een set en zie hem in 3D op het oog. Wissel tussen een nieuwe set en bijvullen.</p>
        <div class="seg" role="group" aria-label="Soort afspraak"><button type="button" data-mode="new" aria-pressed="true">Nieuwe set</button><button type="button" data-mode="fill" aria-pressed="false">Bijvullen <small>tot 3 weken</small></button></div></div></div>
    <div class="pr__grid">
      <div class="studio" aria-hidden="true"><canvas data-lash3d></canvas><p class="studio__lbl"><span data-studio-name>Signature Lux Set</span><b data-studio-price>€70</b></p></div>
      <ul class="sets">${SETS.map(([id, n, a, b, txt], i) => `<li class="set reveal" style="--d:${i * 0.04}s"><button type="button" class="set__btn" data-set="${id}" aria-pressed="${id === 'lux'}">
        <span class="set__n">${pad(i + 1)}</span><span class="set__name">${n}</span><span class="set__txt">${txt}</span>
        <span class="set__p"><span data-p-new>€${a}</span><span data-p-fill hidden>€${b}</span></span></button></li>`).join('')}</ul>
    </div>
    <p class="pr__note">Prijzen uit de prijslijst van Vesna. Bijvullen geldt tot 3 weken na je laatste afspraak. De bijvulprijzen variëren afhankelijk van de periode tussen de afspraken.</p>
  </div>
</section>`;

const ring = `<section class="ringsec" id="werk" aria-labelledby="wk-h" data-ringsec>
  <div class="ringsec__sticky">
    <div class="wrap ringsec__head"><p class="eyebrow">Werk</p><h2 class="title" id="wk-h">Zie wat <em>ze doet.</em></h2></div>
    <div class="ring" data-ring aria-hidden="true">${RING.map((n, i) => `<figure style="--i:${i}"><img src="${img(n)}" alt="" loading="lazy"></figure>`).join('')}</div>
  </div>
</section>
<section class="section wk" aria-label="Alle foto's">
  <div class="wrap">
    <ul class="grid" data-grid>${WORK.map(([n, l], i) => `<li class="reveal" style="--d:${(i % 4) * 0.05}s"><button class="shot tilt" type="button" data-zoom="${img(n)}" data-label="${esc(l)}"><img src="${img(n)}" alt="${esc(l)} door Vesna Beauty Institute" loading="lazy"><span>${esc(l)}</span></button></li>`).join('')}</ul>
    <p class="wk__more"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Meer op Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;

const enschede = `<section class="section ens" id="enschede" aria-labelledby="en-h"><div class="wrap ens__grid">
  <div><p class="eyebrow">${I.pin}Momentele beschikbaarheid</p><h2 class="title" id="en-h">Elke 3 weken <em>in Enschede.</em></h2>
    <p class="lead">Elke drie weken komt Vesna naar Enschede voor het zetten van jouw wimpers. Daardoor zijn er een beperkt aantal plekken. Boek je afspraak dus op tijd.</p>
    <p class="lead">Afspraken buiten de geplande data zijn in overleg en bij uitzondering mogelijk.</p></div>
  <ol class="cycle" aria-label="Volgende data in Enschede (voorbeeld)">${site.dates.slice(0, 4).map((v, i) => { const x = d(v); const free = site.slots.length - (site.taken[v]?.length ?? 0); return `<li class="reveal" style="--d:${i * 0.06}s"><span class="cycle__d"><small>${DAYS[x.getDay()]}</small>${x.getDate()}<small>${MONTHS[x.getMonth()]}</small></span><span class="cycle__s">${free ? `${free} ${free === 1 ? 'plek' : 'plekken'} vrij` : 'Vol'}</span></li>`; }).join('')}</ol>
  <p class="ens__ex">Voorbeelddata: Vesna vult hier haar echte Enschede-data in.</p>
</div></section>`;

const rules = `<section class="section rules-s" id="beleid" aria-labelledby="bl-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Afsprakenbeleid</p><h2 class="title" id="bl-h">Tijd en aandacht <em>voor iedereen.</em></h2></div><p class="lead">Om de planning zorgvuldig te kunnen beheren en iedere klant de juiste tijd, aandacht en kwaliteit te bieden, hanteert Vesna het volgende. Bedankt voor je begrip en medewerking.</p></div>
    <ol class="rules">${RULES.map(([t, x], i) => `<li class="rule reveal" style="--d:${i * 0.05}s"><span>${pad(i + 1)}</span><h3>${t}</h3><p>${x}</p></li>`).join('')}</ol>
  </div>
</section>`;

const book = `<section class="section req" id="afspraak" aria-labelledby="rq-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Afspraak</p><h2 class="title" id="rq-h">Direct je plek <em>vastleggen.</em></h2>
      <p class="lead">Kies je set, een datum in Enschede en een tijd. Je aanvraag staat meteen compleet klaar.</p>
      <div class="card3d" data-card aria-live="polite"><div class="card3d__in">${logo('logo--sm', false)}${swash}
        <dl><div><dt>Set</dt><dd data-c-set>Signature Lux Set</dd></div><div><dt>Soort</dt><dd data-c-mode>Nieuwe set</dd></div><div><dt>Wanneer</dt><dd data-c-when>Nog kiezen</dd></div></dl>
        <p class="card3d__p"><span>Prijs</span><b data-c-price>€70</b></p></div></div></div>
    <form class="form" data-form="afspraak" data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <label class="field"><span class="field__lbl">Set</span><select name="set">${SETS.map(([id, n]) => `<option value="${id}"${id === 'lux' ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <fieldset class="field"><legend>Soort afspraak</legend><div class="chips">${[['new', 'Nieuwe set'], ['fill', 'Bijvullen']].map(([v, l], i) => `<label><input type="radio" name="mode" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</div></fieldset>
      <label class="field" data-weeks hidden><span class="field__lbl">Laatste afspraak</span><select name="weeks"><option value="2">1–2 weken geleden</option><option value="3" selected>3 weken geleden</option><option value="4">Langer dan 3 weken geleden</option></select></label>
      <p class="hint" data-weeks-hint hidden>Na 3 weken geldt bijvullen niet meer standaard. Vesna laat je weten of het een bijvulling of nieuwe set wordt.</p>
      <fieldset class="field"><legend>Datum in Enschede <small>(voorbeeld)</small></legend><div class="dates">${site.dates.map((v) => { const x = d(v); const full = (site.taken[v]?.length ?? 0) >= site.slots.length; return `<label><input type="radio" name="date" value="${v}"${full ? ' disabled' : ''}><span><small>${DAYS[x.getDay()]}</small><b>${x.getDate()}</b><small>${MONTHS[x.getMonth()]}</small></span></label>`; }).join('')}<label><input type="radio" name="date" value="anders"><span class="dates__other"><b>Anders</b><small>in overleg</small></span></label></div></fieldset>
      <fieldset class="field" data-slots-f><legend>Tijd</legend><div class="chips" data-slots><p class="fine">Kies eerst een datum.</p></div></fieldset>
      <label class="field" data-other hidden><span class="field__lbl">Welke datum zou je willen?</span><input name="other" placeholder="Bijv. een vrijdagmiddag in januari"></label>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <div class="check-row"><label class="check"><input type="checkbox" name="rules" required><span>Ik ga akkoord met het afsprakenbeleid.</span></label><a href="#beleid">Lees het beleid</a></div>
      <div class="preview"><span>Je aanvraag</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--ink btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Verstuur aanvraag</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanvraag al ingevuld.' : 'Je aanvraag wordt gekopieerd en Instagram opent: plakken en versturen.'}</p>
    </form>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo()}
  <p>Schoonheidssalon · Lash extensions · certified<br>${site.city}</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#prijzen">Prijzen</a><a href="#beleid">Beleid</a><a href="#afspraak">Afspraak</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.name} · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { sets: Object.fromEntries(SETS.map(([id, n, a, b, , s]) => [id, { n, a, b, s }])), slots: site.slots, taken: site.taken };
const index = `${head}
<body>
${nav}
<main id="main">
${hero}
${intro}
${prices}
${ring}
${enschede}
${rules}
${book}
</main>
${footer}
<a class="dock" data-dock href="#afspraak">${I.cal}<span>Afspraak aanvragen</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="vs-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head}<body><main class="lost">${logo()}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--ink" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
