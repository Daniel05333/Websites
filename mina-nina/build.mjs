// Bouwt ./public voor Mina Nina Design. Gebruik: npm run build
// Bron: Instagram @mina_nina_design (profiel, grid, highlights), zie bron/.
// CONCEPT: telefoonnummer, prijzen en verzendkosten ontbreken nog.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'Mina Nina Design', city: 'Enschede', instagram: 'mina_nina_design',
  // Leeg = aanvraag wordt gekopieerd en Instagram opent. Met een nummer gaat hij direct naar WhatsApp.
  whatsapp: '',
};
const OCC = [
  { id: 'bruiloft', name: 'Bruiloft', en: 'Wedding', lead: 'Champagnemuren, welkomstborden, tafelplannen en ballonbogen. Zodat je gasten vanaf de entree weten: dit wordt een bijzondere dag.',
    photos: [['bruiloft-champagne', 'Champagnemuur met witte bloemen'], ['bruiloft-welkom-zwart', 'Welkomstbord “We saved a seat for you”'], ['bruiloft-tafelplan', 'Tafelplan in zwart en goud'], ['bruiloft-champagne-zwart', 'Champagnemuur met zwarte strikken'], ['bruiloft-ballonboog', 'Ballonboog als entree'], ['bruiloft-welkom', 'Welkomstbord met champagnemuur'], ['bruiloft-tafel', 'Gedekte tafel met ballonnen']] },
  { id: 'communie', name: 'Communie', en: 'Communion', lead: 'Wit, licht en sereen. Kruisen van bloemen, engelenvleugels en zuilen die de dag zijn betekenis geven.',
    photos: [['communie-vleugels', 'Engelenvleugels met IHS'], ['communie-kruis', 'Kruis met witte bloemen'], ['communie-zaal', 'Witte zaal met bloemenkruis'], ['communie-engel', 'Engelenvleugels en bogen'], ['communie-zuilen', 'Bloemenzuilen']] },
  { id: 'doop', name: 'Doop', en: 'Christening', lead: 'Trapbogen, bloemen en doopjurken. In de kerk en op het feest, van de doopkaars tot de complete backdrop.',
    photos: [['doop-kruis-bloemen', 'Kruis met bloemen en bogen'], ['doop-bogen-wit', 'Trapbogen met witte bloemen'], ['doop-kerk-boog', 'Boog in de kerk'], ['doop-jezus', 'Backdrop met Jezus en kind'], ['doop-maria', 'Bogen buiten met groen'], ['doop-bogen-blauw', 'Bogen in blauw en goud'], ['doop-narek', 'Verlicht kruis'], ['doop-kerk-bloemen', 'Bloemen in de kerk'], ['doop-god-bless', 'God Bless-boog'], ['doop-jurken', 'Doopjurken bij het kruis'], ['doop-jezus-goud', 'Backdrop met taart'], ['doop-monte', 'Rond paneel met bloemen']] },
  { id: 'events', name: 'Evenementen', en: 'Events', lead: 'Verjaardagen, babyshowers en sweet tables. Van een sprookjeskasteel tot een wit springkussen.',
    photos: [['event-kasteel', 'Sprookjeskasteel met ballonnen'], ['event-fee', 'Feeënthema in roze'], ['event-18', '18e verjaardag met rozen'], ['event-springkussen', 'Wit springkussen'], ['event-baby-blauw', 'Babythema in blauw'], ['event-beer-1', 'Eerste verjaardag met beren'], ['event-hertje', 'Hertje met bloemen'], ['event-bogen-ballon', 'Bogen met ballonnen'], ['event-snoep', 'Snoeptafel met bogen'], ['event-sweets', 'Sweet table'], ['event-roze-ballon', 'Roze ballonnen'], ['event-beer-tafel', 'Tafeldecoratie met beer']] },
];
// Items uit de highlights. ship: verzendbaar (bio: worldwide shipping); anders verhuur/opbouw.
const ITEMS = [
  { id: 'welkom', name: 'Welkomstborden', img: 'bruiloft-welkom-zwart', d: 'Op maat, met jullie namen, datum en tafelindeling.', ship: false },
  { id: 'champagne', name: 'Champagnemuur', img: 'bruiloft-champagne-zwart', d: 'Met strikken of bloemen in jullie kleur.', ship: false },
  { id: 'bogen', name: 'Backdrops & bogen', img: 'doop-bogen-wit', d: 'Trapbogen, panelen, zuilen en bloemen, compleet opgebouwd.', ship: false },
  { id: 'kaarsen', name: 'Doop- en palmkaarsen', img: 'item-doopkaars', d: 'Gepersonaliseerd met naam, datum en kruis.', ship: true },
  { id: 'bijbel', name: 'Bijbel', img: 'item-kaars-bijbel', d: 'Met eigen omslag en naam, als set met de kaars.', ship: true },
  { id: 'jurk', name: 'Doopjurken', img: 'item-jurk-kant', d: 'Met kant, parels en een geborduurd kruis.', ship: true },
  { id: 'box', name: 'Christening box & babybox', img: 'item-kaars-medaille', d: 'Een doos vol herinneringen, met gouden naamplaatje.', ship: true },
  { id: 'gifts', name: 'Bedankjes & babypin', img: 'item-kaars-bijbel-2', d: 'Thank-you gifts, rompers met naam en babypins.', ship: true },
];
const STEPS = [['Aanvraag', 'Kies je gelegenheid, datum, locatie en wat je zoekt. Je aanvraag komt compleet binnen.'], ['Offerte & ontwerp', 'Je ontvangt een voorstel op maat, in jouw kleuren en met jullie namen.'], ['Opbouw of verzending', 'Decoraties worden opgebouwd op locatie. Items worden verzonden, ook naar het buitenland.'], ['Jullie dag', 'Alles staat klaar. Jullie hoeven alleen te genieten.']];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const pad = (n) => String(n).padStart(2, '0');
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
  globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5S9.5 6.1 12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  truck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5h11v9H3zM14 9.5h4l3 3v3h-7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="17.5" cy="17.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
};
const leaf = '<svg class="leaf" viewBox="0 0 60 70" aria-hidden="true"><path d="M8 66C20 46 30 30 52 6" fill="none" stroke="currentColor" stroke-width="1.3"/><g fill="none" stroke="currentColor" stroke-width="1.1">' + [[18, 50], [24, 41], [30, 33], [36, 25], [43, 17]].map(([x, y], i) => `<path d="M${x} ${y}c-8-2-12-8-11-14 7 1 11 7 11 14Z"/><path d="M${x} ${y}c2-8 9-11 15-9-2 7-8 10-15 9Z"/>`).join('') + '</g></svg>';
const logo = (cls = '') => `<span class="logo ${cls}">${leaf}<span class="logo__mina">Mina</span><span class="logo__nina">Nina Design</span></span>`;
const cta = (label, cls = 'btn btn--ink', attrs = '') => `<a class="${cls}" href="#offerte"${attrs}><span>${label}</span>${I.arrow}</a>`;

const head = (title) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="Mina Nina Design uit Enschede: decoraties voor bruiloft, communie, doop en evenementen. Welkomstborden, backdrops, doopkaarsen en meer, wereldwijd verzonden. Vraag direct een offerte aan.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#ece6dc">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#d9d1c3"/><text x="50" y="64" font-family="Georgia,serif" font-style="italic" font-size="44" text-anchor="middle" fill="#6d6250">M</text></svg>')}">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo('logo--sm')}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#decoraties">Decoraties</a><a href="#items">Items</a><a href="#verzending">Verzending</a><a href="#werkwijze">Werkwijze</a></nav>
  ${cta('Offerte aanvragen', 'btn btn--ink btn--sm nav__cta')}
</header>`;

const HERO = ['doop-bogen-wit', 'bruiloft-champagne', 'communie-vleugels', 'event-kasteel'];
const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <div class="hero__copy">
      <p class="eyebrow">${I.pin}${site.city} · ${I.globe}Wereldwijde verzending</p>
      <h1 class="hero__title"><span class="ln"><span>Decoraties voor</span></span> <span class="ln"><span><em>jullie mooiste dag.</em></span></span></h1>
      <p class="hero__lead">Bruiloft, communie, doop en evenementen. Backdrops, welkomstborden en gepersonaliseerde items, met de hand ontworpen in ${site.city}.</p>
      <div class="hero__actions">${cta('Vraag een offerte aan', 'btn btn--ink magnetic')}<a class="btn btn--line magnetic" href="#decoraties"><span>Bekijk decoraties</span></a></div>
    </div>
    <div class="stage" aria-hidden="true">
      <div class="wall" data-wall>
        ${[0, 1, 2, 3, 4].map((i) => `<span class="layer" style="--k:${i}"></span>`).join('')}
        <div class="window">${HERO.map((n, i) => `<img src="${img(n)}" alt="" data-slide${i ? '' : ' class="on"'}>`).join('')}</div>
        <span class="plinth plinth--a"></span><span class="plinth plinth--b"></span><span class="plinth plinth--c"></span>
        <span class="vine">${leaf}</span>
      </div>
      <span class="stage__floor"></span>
    </div>
  </div>
</section>`;

const strip = `<div class="strip"><p class="sr-only">Wedding · Communion · Christening · Events · Worldwide shipping</p><div class="strip__track" aria-hidden="true">${[0, 1].map(() => `<span>${['Wedding', 'Communion', 'Christening', 'Events', 'Welkomstborden', 'Doopkaarsen', 'Worldwide shipping'].map((t) => `${t}<i>${leaf}</i>`).join('')}</span>`).join('')}</div></div>`;

const deco = `<section class="section deco" id="decoraties" aria-labelledby="dc-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Decoraties</p><h2 class="title" id="dc-h">Per <em>gelegenheid.</em></h2></div><p class="lead">Kies je gelegenheid en zie wat Mina Nina Design ervoor maakte. Geen ${'783'} posts doorscrollen: hier staat het overzichtelijk bij elkaar.</p></div>
    <div class="tabs" role="tablist" aria-label="Gelegenheid">${OCC.map((o, i) => `<button class="tab" type="button" role="tab" id="t-${o.id}" aria-controls="p-${o.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''} data-tab="${o.id}"><span>${pad(i + 1)}</span>${o.name}<sup>${o.photos.length}</sup></button>`).join('')}</div>
    ${OCC.map((o, i) => `<div class="panel" role="tabpanel" id="p-${o.id}" aria-labelledby="t-${o.id}" data-panel="${o.id}"${i ? ' hidden' : ''}>
      <div class="panel__intro"><p class="panel__en">${o.en}</p><p>${o.lead}</p>${cta(`Offerte voor ${o.name.toLowerCase()}`, 'btn btn--line btn--sm', ` data-occ="${o.id}"`)}</div>
      <ul class="grid">${o.photos.map(([n, l], j) => `<li class="item" style="--j:${j}"><button class="shot tilt" type="button" data-zoom="${img(n)}" data-label="${esc(l)}"><img src="${img(n)}" alt="${esc(l)}" loading="lazy"><span>${esc(l)}</span></button></li>`).join('')}</ul>
    </div>`).join('\n    ')}
    <p class="deco__more"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Meer op Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;

const items = `<section class="section items" id="items" aria-labelledby="it-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Welkomstborden &amp; items</p><h2 class="title" id="it-h">Alles op <em>één plek.</em></h2></div><p class="lead">Van welkomstbord tot doopkaars. Tik op <b>+</b> om een item mee te nemen in je offerte-aanvraag.</p></div>
    <ul class="cards">${ITEMS.map((t, i) => `<li class="card reveal tilt" style="--d:${(i % 4) * 0.06}s"><figure><img src="${img(t.img)}" alt="" loading="lazy"><span class="badge${t.ship ? ' badge--ship' : ''}">${t.ship ? `${I.globe}Verzendbaar` : `${I.truck}Opbouw op locatie`}</span></figure>
      <div class="card__body"><h3>${t.name}</h3><p>${t.d}</p><button class="add" type="button" data-add="${t.id}" aria-pressed="false" aria-label="${esc(t.name)} toevoegen aan je aanvraag">${I.plus}<span>Toevoegen</span></button></div></li>`).join('')}</ul>
  </div>
</section>`;

const ship = `<section class="section ship" id="verzending" aria-labelledby="sh-h">
  <div class="wrap ship__grid">
    <div class="globe" data-globe aria-hidden="true"><div class="globe__ball">${Array.from({ length: 6 }, (_, i) => `<i class="mer" style="--m:${i}"></i>`).join('')}${Array.from({ length: 4 }, (_, i) => `<i class="par" style="--p:${i}"></i>`).join('')}</div><span class="globe__pin">${I.pin}<b>${site.city}</b></span><span class="parcel"><img src="${img('item-kaars-medaille')}" alt=""></span></div>
    <div><p class="eyebrow">Verzendinfo</p><h2 class="title" id="sh-h">Van ${site.city} <em>naar de hele wereld.</em></h2>
      <ul class="shipinfo">
        <li>${I.globe}<div><h3>Items: wereldwijd verzonden</h3><p>Doopkaarsen, bijbels, doopjurken, christening boxes, bedankjes, rompers en babypins worden zorgvuldig verpakt en verzonden, ook naar het buitenland.</p></div></li>
        <li>${I.truck}<div><h3>Decoraties: opgebouwd op locatie</h3><p>Backdrops, bogen, champagnemuren en welkomstborden worden geleverd en opgebouwd op jullie locatie, in de kerk of de zaal.</p></div></li>
        <li>${I.pin}<div><h3>Op maat en op tijd</h3><p>Gepersonaliseerde items worden voor jullie gemaakt. Vraag op tijd aan, zodat alles ruim voor de dag klaarligt.</p></div></li>
      </ul>
      <p class="fine">Verzendkosten, levertijden en het opbouwgebied staan in de offerte.</p></div>
  </div>
</section>`;

const steps = `<section class="section ww" id="werkwijze" aria-labelledby="ww-h">
  <div class="wrap">
    <div class="head head--center"><p class="eyebrow">Werkwijze</p><h2 class="title" id="ww-h">Van idee <em>tot decor.</em></h2></div>
    <ol class="steps">${STEPS.map(([t, d], i) => `<li class="step reveal" style="--d:${i * 0.08}s"><span>${pad(i + 1)}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
  </div>
</section>`;

const form = `<section class="section req" id="offerte" aria-labelledby="rq-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Offerte</p><h2 class="title" id="rq-h">Vraag je offerte <em>direct aan.</em></h2>
      <p class="lead">Vul in wat je zoekt. Je aanvraag staat meteen compleet klaar, zodat Mina Nina Design je een voorstel op maat kan sturen.</p>
      <div class="sum" aria-live="polite"><p class="sum__h">Jouw aanvraag</p><dl data-sum></dl></div></div>
    <form class="form" data-form data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <fieldset class="field"><legend>Gelegenheid</legend><div class="chips">${OCC.map((o, i) => `<label><input type="radio" name="occ" value="${o.id}"${i ? '' : ' checked'}><span>${o.name}</span></label>`).join('')}</div></fieldset>
      <fieldset class="field"><legend>Wat zoek je?</legend><div class="chips">${ITEMS.map((t) => `<label><input type="checkbox" name="items" value="${t.id}"><span>${t.name}</span></label>`).join('')}</div></fieldset>
      <fieldset class="field"><legend>Levering</legend><div class="chips">${['Opbouw op locatie', 'Verzenden', 'Allebei'].map((v, i) => `<label><input type="radio" name="deliver" value="${v}"${i ? '' : ' checked'}><span>${v}</span></label>`).join('')}</div></fieldset>
      <div class="field-row"><label class="field"><span class="field__lbl">Datum</span><input type="date" name="date" required></label><label class="field"><span class="field__lbl">Aantal gasten <small>(schatting)</small></span><input type="number" name="guests" min="1" max="2000" inputmode="numeric" placeholder="Bijv. 120"></label></div>
      <div class="field-row"><label class="field"><span class="field__lbl" data-where-lbl>Locatie of zaal</span><input name="place" placeholder="Bijv. kerk of zaal, plaats" required></label><label class="field"><span class="field__lbl">Kleuren of thema</span><input name="theme" placeholder="Bijv. wit, groen en goud"></label></div>
      <label class="field"><span class="field__lbl">Namen op de items <small>(optioneel)</small></span><input name="names" placeholder="Bijv. naam van de dopeling of het bruidspaar"></label>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <div class="preview"><span>Je aanvraag</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--ink btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Verstuur offerte-aanvraag</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanvraag al ingevuld.' : 'Je aanvraag wordt gekopieerd en Instagram opent: plakken en versturen.'} Je ontvangt een offerte op maat.</p>
    </form>
  </div>
</section>
<div class="toast" data-toast role="status" aria-live="polite"></div>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo()}
  <p>Wedding · Communion · Christening · Events<br>${site.city}, Nederland · Wereldwijde verzending</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#decoraties">Decoraties</a><a href="#items">Items</a><a href="#offerte">Offerte</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.name} · Concept · Geen cookies, geen trackers.</p></div></footer>
<a class="dock" data-dock href="#offerte">${leaf}<span>Offerte aanvragen</span></a>`;

const data = { occ: Object.fromEntries(OCC.map((o) => [o.id, o.name])), items: Object.fromEntries(ITEMS.map((t) => [t.id, t.name])) };
const index = `${head(`${site.name} · Decoraties voor bruiloft, communie & doop · ${site.city}`)}
<body>
${nav}
<main id="main">
${hero}
${strip}
${deco}
${items}
${ship}
${steps}
${form}
</main>
${footer}
<script type="application/json" id="mn-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden')}<body><main class="lost">${logo()}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--ink" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
