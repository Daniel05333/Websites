// Bouwt ./public voor The Confidence (Hengelo). Gebruik: npm run build
// Bron: Instagram @theconfidence._ (profiel, grid, highlights Regels en Kerst), zie bron/.
// CONCEPT: prijzen, voor-foto's, telefoonnummer en de echte kerstbeschikbaarheid ontbreken nog.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'The Confidence', city: 'Hengelo', instagram: 'theconfidence._',
  // Leeg = aanvraag wordt gekopieerd en Instagram opent. Met een nummer gaat hij direct naar WhatsApp.
  whatsapp: '',
  // Kerstbeschikbaarheid: datum → tijden. VOORBEELD: neem de echte data over uit de highlight 🎄.
  xmas: {
    '2026-12-15': ['10:00', '13:30'], '2026-12-16': ['09:30'], '2026-12-17': ['12:00', '16:00'],
    '2026-12-19': ['09:00', '11:30', '14:00'], '2026-12-22': ['10:00'], '2026-12-23': ['09:00', '13:00'], '2026-12-24': ['09:30'],
  },
  xmasIsExample: true,
};
const SERVICES = [
  { id: 'balayage', t: 'Balayage', img: 'balayage-goud', d: 'Met de hand geschilderde lichte partijen die zacht uitgroeien. Van subtiel sunkissed tot fullhead, ook op zwart haar.' },
  { id: 'highlights', t: 'Highlights', img: 'highlights-ash', d: 'Fijne folies voor een lichte, gelijkmatige blond. Strak geplaatst en afgewerkt met een toner in jouw tint: ash, beige of golden.' },
  { id: 'correctie', t: 'Kleurcorrectie', img: 'ijsblond', d: 'Van oranje of geel naar een koel blond, of van donker terug naar licht. Stap voor stap, met oog voor de conditie van je haar.' },
  { id: 'knippen', t: 'Knippen', img: 'bob-bruin', d: 'Van punten bijwerken tot een nieuwe coupe, layers of face framing.' },
  { id: 'treatment', t: 'Treatments', img: 'repair', d: 'Repair treatments die je haar herstellen en weer laten glanzen, los of na een blondering.' },
  { id: 'styling', t: 'Styling', img: 'koper-golf', d: 'Föhnen, waves of een opsteekkapsel voor een feest, bruiloft of gewoon voor jezelf.' },
];
const WORK = [
  ['ijsblond', 'blond', 'IJsblond'], ['balayage-goud', 'balayage', 'Golden balayage'], ['highlights-ash', 'highlights', 'Ash highlights'], ['bordeaux', 'kleur', 'Bordeaux'],
  ['blond-pinned', 'blond', 'Beige blond'], ['balayage-karamel', 'balayage', 'Karamel balayage'], ['highlights-bob', 'highlights', 'Highlights op lob'], ['brunette-glans', 'kleur', 'Brunette glans'],
  ['platina', 'blond', 'Platina'], ['karamel-golf', 'balayage', 'Karamel waves'], ['highlights-streep', 'highlights', 'Fijne highlights'], ['koper-roze', 'kleur', 'Koper en roze'],
  ['zilver-bob', 'blond', 'Zilverblond'], ['ash-golf', 'balayage', 'Ash balayage'], ['highlights-bruin', 'highlights', 'Highlights op bruin'], ['koper-golf', 'kleur', 'Koper waves'],
  ['golden-blond', 'blond', 'Golden blond'], ['blond-golf', 'balayage', 'Blonde waves'], ['ash-blond', 'highlights', 'Ash blond'], ['paars', 'kleur', 'Paars'],
];
const CAT = { blond: 'Blond', balayage: 'Balayage', highlights: 'Highlights', kleur: 'Kleur & brunette' };
const BA = [['ijsblond-2', 'Kleurcorrectie naar ijsblond'], ['balayage-goud', 'Balayage'], ['highlights-ash', 'Highlights']];
const RULES = [
  ['Iemand meenemen?', 'Laat het vooraf even weten, zodat er rekening gehouden kan worden met de beschikbare ruimte.'],
  ['Geen kinderen', 'In verband met de rust en ruimte is het helaas niet mogelijk om kinderen mee te nemen.'],
  ['15 minuten of later', 'Kom je 15 minuten of later en staat er daarna nog een afspraak, dan kan het zijn dat je afspraak niet meer door kan gaan.'],
  ['Toilet', 'Maak vóór je afspraak gebruik van het toilet. In de werkruimte is geen wc en de rest van het huis blijft privé.'],
  ['Meer dan 10 minuten te laat', 'Dan wordt bij je volgende afspraak een aanbetaling van €20 gevraagd. Kom je dan op tijd, dan wordt die €20 verrekend.'],
  ['Opnieuw te laat', 'Ben je opnieuw meer dan 10 minuten te laat, dan kan de afspraak niet doorgaan en vervalt de aanbetaling.'],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const pad = (n) => String(n).padStart(2, '0');
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1c.5 5.6 4.4 9.5 10 10-5.6.5-9.5 4.4-10 10-.5-5.6-4.4-9.5-10-10 5.6-.5 9.5-4.4 10-10Z"/></svg>',
  tree: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 6 10h3l-4 6h4l-3 4h12l-3-4h4l-4-6h3Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 20v2" stroke="currentColor" stroke-width="1.4"/></svg>',
  drag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 7-5 5 5 5M15 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const logo = (cls = '', w = 120) => `<img class="logo ${cls}" src="/assets/img/logo.png" alt="The Confidence" width="${w}" height="${w}">`;
const cta = (label, cls = 'btn btn--light', attrs = '') => `<a class="${cls}" href="#afspraak"${attrs}><span>${label}</span>${I.arrow}</a>`;

const head = (title) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="The Confidence in Hengelo: blonde specialist. Balayage, highlights, kleurcorrecties, knippen, treatments en styling in een home salon. Bekijk het werk en vraag direct je afspraak aan.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0c0c0c">
<link rel="icon" href="/assets/img/logo.png" type="image/png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo('', 52)}<span>The Confidence</span></a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#diensten">Diensten</a><a href="#werk">Werk</a><a href="#regels">Regels</a><a href="#kerst">Kerst</a></nav>
  ${cta('Afspraak', 'btn btn--light btn--sm nav__cta')}
</header>`;

const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="strands" data-strands aria-hidden="true"></canvas>
    <div class="hero__copy">
      <div class="hero__logo">${logo('', 170)}</div>
      <p class="eyebrow">${I.pin}${site.city} · Home salon</p>
      <h1 class="hero__title"><span class="ln"><span>Blonde</span></span> <span class="ln"><span><em>specialist.</em></span></span></h1>
      <p class="hero__lead">Balayage, highlights en kleurcorrecties. Van donker naar blond, met oog voor de conditie van je haar.</p>
      <div class="hero__actions">${cta('Vraag je afspraak aan', 'btn btn--light magnetic')}<a class="btn btn--line magnetic" href="#werk"><span>Bekijk het werk</span></a></div>
    </div>
    <p class="tone" aria-hidden="true"><span>Espresso</span><i><b data-tone-bar></b></i><span>Ice blonde</span></p>
  </div>
</section>`;

const xmasBanner = `<a class="xmas" href="#kerst">${I.tree}<span><b>Kerstbeschikbaarheid</b> Nog een paar plekjes vrij voor de feestdagen.</span><span class="xmas__go">Bekijk de data ${I.arrow}</span></a>`;

const services = `<section class="section sv" id="diensten" aria-labelledby="sv-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Diensten</p><h2 class="title" id="sv-h">Alles voor <em>jouw blond.</em></h2></div><p class="lead">Elke behandeling begint met een kort gesprek over je wens en je huidige haar. Tik op <b>+</b> om een dienst mee te nemen in je aanvraag.</p></div>
    <ul class="svgrid">${SERVICES.map((s, i) => `<li class="svc reveal tilt" style="--d:${(i % 3) * 0.07}s"><figure><img src="${img(s.img)}" alt="" loading="lazy"><span class="svc__n">${pad(i + 1)}</span></figure><div><h3>${s.t}</h3><p>${s.d}</p><button class="add" type="button" data-add="${s.id}" aria-pressed="false"><span>Toevoegen</span>${I.plus}</button></div></li>`).join('')}</ul>
  </div>
</section>`;

const ba = `<section class="section ba-sec" aria-labelledby="ba-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Voor &amp; na</p><h2 class="title" id="ba-h">Zie het <em>verschil.</em></h2></div><p class="lead">Sleep de lijn en zie de transformatie. Klaar om gevuld te worden met de echte voor- en na-foto’s van The Confidence.</p></div>
    <ul class="ba-grid">${BA.map(([n, l]) => `<li class="ba reveal"><div class="ba__frame" data-ba style="--x:50%"><img src="${img(n)}" alt="Na: ${l.toLowerCase()}" loading="lazy">
      <div class="ba__voor"><div class="ba__ph"><span>Voor-foto</span><small>komt hier</small></div></div>
      <span class="ba__lbl ba__lbl--l">Voor</span><span class="ba__lbl ba__lbl--r">Na</span><span class="ba__handle">${I.drag}</span>
      <input class="ba__range" type="range" min="0" max="100" value="50" aria-label="Vergelijk voor en na: ${l.toLowerCase()}"></div><p class="ba__cap">${l}</p></li>`).join('')}</ul>
  </div>
</section>`;

const work = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Werk</p><h2 class="title" id="wk-h">Uit de <em>salon.</em></h2></div>
      <div class="filters" role="group" aria-label="Filter">${[['alle', 'Alles'], ...Object.entries(CAT)].map(([k, l], i) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${!i}">${l}</button>`).join('')}</div></div>
    <ul class="grid" data-grid>${WORK.map(([n, c, l], i) => `<li class="reveal" data-cat="${c}" style="--d:${(i % 4) * 0.05}s"><button class="shot tilt" type="button" data-zoom="${img(n)}" data-label="${esc(l)}"><img src="${img(n)}" alt="${esc(l)} door The Confidence" loading="lazy"><span>${esc(l)}</span></button></li>`).join('')}</ul>
    <p class="wk__more"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Meer op Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;

const rules = `<section class="section info" id="regels" aria-labelledby="in-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Regels</p><h2 class="title" id="in-h">Een paar kleine <em>afspraken.</em></h2></div><p class="lead">“Ik hoop dat jullie daar rekening mee willen houden.” Zo blijft er rust en tijd voor iedereen die wél op tijd komt. Liefs, The Confidence 🤍</p></div>
    <ol class="rules">${RULES.map(([t, d], i) => `<li class="rule reveal" style="--d:${(i % 3) * 0.06}s"><span>${pad(i + 1)}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
  </div>
</section>`;

const xmas = `<section class="section ag" id="kerst" aria-labelledby="ag-h">
  <div class="wrap ag__grid">
    <div><p class="eyebrow">${I.tree}Kerst</p><h2 class="title" id="ag-h">Kerst<em>beschikbaarheid.</em></h2>
      <p class="lead">Mooi blond voor de feestdagen? Kies een dag en een tijd die nog vrij is. Je aanvraag staat meteen klaar.</p>
      ${site.xmasIsExample ? '<p class="fine">Data in deze preview zijn een voorbeeld. Hier komen de echte data uit de kerst-highlight.</p>' : ''}</div>
    <div class="cal" data-cal>
      <div class="cal__head"><button class="round" type="button" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__month" data-cal-month aria-live="polite"></p><button class="round" type="button" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
      <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een dag"></div>
      <p class="cal__legend"><span><i class="free"></i>Plekje vrij</span><span><i class="off"></i>Vol of gesloten</span></p>
      <div class="slots" data-slots aria-live="polite"><p class="slots__empty">Kies een dag om de vrije tijden te zien.</p></div>
    </div>
  </div>
</section>`;

const afspraak = `<section class="section req" id="afspraak" aria-labelledby="rq-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Afspraak</p><h2 class="title" id="rq-h">Direct je afspraak <em>aanvragen.</em></h2>
      <p class="lead">Vertel wat je wilt en hoe je haar er nu bij zit. Je aanvraag komt compleet binnen, zodat The Confidence meteen kan inschatten hoeveel tijd je nodig hebt.</p>
      <div class="ticket" aria-live="polite"><div class="ticket__head">${logo('', 44)}<p>Jouw aanvraag</p></div>
        <ul class="ticket__list" data-ticket-list></ul><p class="ticket__empty" data-ticket-empty>Nog niets gekozen. Tik op + bij <a href="#diensten">de diensten</a>.</p>
        <p class="ticket__when" data-ticket-when></p></div></div>
    <form class="form" data-form data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <fieldset class="field"><legend>Wat wil je laten doen?</legend><div class="chips">${SERVICES.map((s) => `<label><input type="checkbox" name="svc" value="${s.id}"><span>${s.t}</span></label>`).join('')}</div></fieldset>
      <fieldset class="field"><legend>Je haar nu</legend><div class="chips">${['Naturel', 'Geverfd', 'Al blond / geblondeerd', 'Zwart of heel donker'].map((v, i) => `<label><input type="radio" name="now" value="${v}"${i ? '' : ' checked'}><span>${v}</span></label>`).join('')}</div></fieldset>
      <fieldset class="field"><legend>Gewenste tint</legend><div class="chips">${['Ash / koel', 'Beige', 'Golden / warm', 'Weet ik nog niet'].map((v, i) => `<label><input type="radio" name="tone" value="${v}"${i === 3 ? ' checked' : ''}><span>${v}</span></label>`).join('')}</div></fieldset>
      <p class="hint" data-hint></p>
      <div class="field"><span class="field__lbl">Moment</span><p class="when" data-when>Nog geen moment gekozen. <a href="#kerst">Kies in de agenda</a> of laat een voorkeur achter hieronder.</p></div>
      <label class="field"><span class="field__lbl">Voorkeur dag/tijd <small>(als je nog niets koos)</small></span><input name="pref" placeholder="Bijv. dinsdagochtend of na 15:00"></label>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <div class="check-row"><label class="check"><input type="checkbox" name="rules" required><span>Ik ken de regels.</span></label><a href="#regels">Lees de regels</a></div>
      <div class="preview"><span>Je aanvraag</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--ink btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Verstuur aanvraag</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanvraag al ingevuld.' : 'Je aanvraag wordt gekopieerd en Instagram opent: plakken en versturen.'} Stuur er gerust een foto van je huidige haar en je inspiratie bij.</p>
    </form>
  </div>
</section>
<div class="toast" data-toast role="status" aria-live="polite"></div>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo('', 110)}
  <p>Blonde specialist · Balayage · Highlights · Kleurcorrecties<br>Knippen · Treatments · Styling<br>${site.city} · Home salon</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#werk">Werk</a><a href="#regels">Regels</a><a href="#afspraak">Afspraak</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.name} · Concept · Geen cookies, geen trackers.</p></div></footer>
<a class="dock" data-dock href="#afspraak">${I.spark}<span>Afspraak aanvragen</span></a>`;

const data = { svc: Object.fromEntries(SERVICES.map((s) => [s.id, s.t])), xmas: site.xmas };
const index = `${head(`${site.name} · Blonde specialist · ${site.city}`)}
<body>
${nav}
<main id="main">
${hero}
${xmasBanner}
${services}
${ba}
${work}
${rules}
${xmas}
${afspraak}
</main>
${footer}
<script type="application/json" id="cf-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden')}<body><main class="lost">${logo('', 140)}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--light" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
