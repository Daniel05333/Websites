// Bouwt ./public voor MISA Decorations. Gebruik: npm run build
// Bron: Instagram @misadecorations (profiel, grid, highlights), zie bron/.
// CONCEPT: telefoonnummer en verhuurprijzen ontbreken nog.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'MISA Decorations', city: 'Enschede', instagram: 'misadecorations',
  // Leeg = aanvraag wordt gekopieerd en Instagram opent. Met een nummer gaat hij direct naar WhatsApp.
  whatsapp: '',
};
const OCC = [
  { id: 'verjaardag', name: 'Verjaardagen', en: 'Birthday', lead: 'Van eerste verjaardag tot 18, 25 of 30. Ballonnen, bogen en lichtcijfers in jouw kleuren.',
    photos: [['jungle-2', 'Jungle-thema voor 2 jaar'], ['achttien-goud', '18 in zwart en goud'], ['verjaardag-25', '25e verjaardag in crème'], ['football-1', 'Voetbalthema voor 1 jaar'], ['achttien-groen', '18 in groen en goud'], ['noella-1', 'Eerste verjaardag in roze']] },
  { id: 'babyshower', name: 'Baby showers', en: 'Baby shower', lead: 'Zacht, lief en met een grote knuffelbeer. Voor een babyshower of gender reveal die klopt tot op de tafel.',
    photos: [['babyshower-beer', 'Babyshower met beer en wolk'], ['babyshower-tafel', 'Gedekte tafel met beren en ballonnen'], ['babyshower-nova', 'Boog met beer en ballonnen'], ['babyshower-zaal', 'Babyshower in blauw en beige']] },
  { id: 'thema', name: 'Thema events', en: 'Theme events', lead: 'Casino, cherry, leopard of jouw eigen idee. Een compleet thema, van backdrop tot tafel.',
    photos: [['thema-casino', 'Casino-thema “Lucky 25”'], ['thema-cherry', '“She’s the cherry on top”'], ['thema-thirty', '“Talk thirty to me” met leopard'], ['thema-tafel-roze', 'Tafel in roze en goud'], ['tafels-licht', 'Tafels met lichtballonnen']] },
  { id: 'meer', name: 'Doop, communie & liefde', en: 'And more', lead: 'Ook voor de stille, mooie momenten: een doop, communie, aanzoek of diner in het wit.',
    photos: [['communie-boog', 'Communie met witte bloemen'], ['doop-michael', 'Heilige doop in blauw en bruin'], ['doop-beer', 'Doop met beer en bogen'], ['liefde-bloemen', 'Bloemenwand met namen'], ['liefde-kaarsen', 'Zuilen, rozen en kaarsen'], ['feest-tent', 'Diner in de tent'], ['doop-kerk', 'Ronde boog in de kerk']] },
];
// Verhuur: uit de highlight "For Rent" en de posts. Prijzen op aanvraag.
const ITEMS = [
  { id: 'zuilen-wit', name: 'Witte zuilen', img: 'verhuur-zuilen-wit', d: 'Set van 5 glanzend witte zuilen in verschillende hoogtes.' },
  { id: 'zuilen-creme', name: 'Crème plissé-zuilen', img: 'verhuur-zuilen-creme', d: 'Set van 5 geplooide zuilen met glazen blad.' },
  { id: 'bloemen', name: 'Bloemstukken', img: 'verhuur-bloemen', d: 'Witte rozen, gipskruid en eucalyptus, of in roze.' },
  { id: 'bogen', name: 'Bogen & backdrops', img: 'communie-boog', d: 'Witte boogpanelen, met namen of tekst naar keuze.' },
  { id: 'ring', name: 'Ronde ballonboog', img: 'doop-kerk', d: 'Metalen ring voor ballonnen of bloemen.' },
  { id: 'cijfers', name: 'Lichtcijfers', img: 'achttien-groen', d: 'Grote cijfers met lampjes, voor elke leeftijd.' },
  { id: 'beren', name: 'Knuffelberen', img: 'babyshower-nova', d: 'Grote teddyberen voor babyshower en doop.' },
  { id: 'tafel', name: 'Tafeldecoratie', img: 'tafels-licht', d: 'Ballonnen met lichtbol als tafelstuk.' },
];
const STEPS = [['Aanvraag', 'Kies je gelegenheid, datum, thema en wat je wilt huren. Je aanvraag komt compleet binnen.'], ['Voorstel', 'Je ontvangt een voorstel op maat, in jouw kleuren en thema.'], ['Opbouw', 'Op de dag zelf bouwen we alles op in de zaal, in ' + 'Enschede en omgeving.'], ['Feest', 'Jij geniet. Na afloop halen we alles weer op.']];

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
const dot = '<svg class="dot" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="10" r="7" fill="currentColor"/><path d="M12 17l-1.5 3h3z" fill="currentColor"/></svg>';
const logo = (cls = '') => `<span class="logo ${cls}"><span class="logo__misa">MISA</span><span class="logo__sub">Decorations</span></span>`;
const cta = (label, cls = 'btn btn--ink', attrs = '') => `<a class="${cls}" href="#aanvraag"${attrs}><span>${label}</span>${I.arrow}</a>`;

const head = (title) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="MISA Decorations uit Enschede: ballondecoratie, thema events, baby showers en verjaardagen, plus verhuur van zuilen, bogen en bloemstukken. Vraag direct je datum en thema aan.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f3eee6">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#f1ebe2"/><text x="50" y="60" font-family="Georgia,serif" font-size="30" letter-spacing="1" text-anchor="middle" fill="#6b6155">MISA</text></svg>')}">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo('logo--sm')}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#werk">Werk</a><a href="#verhuur">Verhuur</a><a href="#werkwijze">Werkwijze</a></nav>
  ${cta('Aanvraag', 'btn btn--ink btn--sm nav__cta')}
</header>`;

const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="balloons" data-balloons aria-hidden="true"></canvas>
    <div class="hero__fallback" aria-hidden="true"><img src="${img('parelballonnen')}" alt=""></div>
    <div class="hero__copy">
      <p class="eyebrow">${I.pin}Evenementenplanner · ${site.city}</p>
      <h1 class="hero__title"><span class="ln"><span>Jouw feest,</span></span> <span class="ln"><span><em>tot in elk detail.</em></span></span></h1>
      <p class="hero__lead">Ballondecoratie, thema events en baby showers. Plus verhuur van zuilen, bogen en bloemstukken, opgebouwd in ${site.city} en omgeving.</p>
      <div class="hero__actions">${cta('Vraag je datum aan', 'btn btn--ink magnetic')}<a class="btn btn--line magnetic" href="#werk"><span>Bekijk het werk</span></a></div>
    </div>
  </div>
</section>`;

const strip = `<div class="strip"><p class="sr-only">Ballonnen decoratie · Thema events · Baby shower · Verhuur · Enschede</p><div class="strip__track" aria-hidden="true">${[0, 1].map(() => `<span>${['Ballonnen decoratie', 'Thema events', 'Baby shower', 'Verjaardagen', 'Verhuur', 'Enschede'].map((t) => `${t}<i>${dot}</i>`).join('')}</span>`).join('')}</div></div>`;

const werk = `<section class="section deco" id="werk" aria-labelledby="dc-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Werk</p><h2 class="title" id="dc-h">Per <em>gelegenheid.</em></h2></div><p class="lead">Kies je gelegenheid en zie wat MISA ervoor maakte. Tik op een foto om hem groot te zien.</p></div>
    <div class="tabs" role="tablist" aria-label="Gelegenheid">${OCC.map((o, i) => `<button class="tab" type="button" role="tab" id="t-${o.id}" aria-controls="p-${o.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''} data-tab="${o.id}"><span>${pad(i + 1)}</span>${o.name}<sup>${o.photos.length}</sup></button>`).join('')}</div>
    ${OCC.map((o, i) => `<div class="panel" role="tabpanel" id="p-${o.id}" aria-labelledby="t-${o.id}" data-panel="${o.id}"${i ? ' hidden' : ''}>
      <div class="panel__intro"><p class="panel__en">${o.en}</p><p>${o.lead}</p>${cta('Dit wil ik ook', 'btn btn--line btn--sm', ` data-occ="${o.id}"`)}</div>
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

const verhuur = `<section class="section items" id="verhuur" aria-labelledby="it-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">For rent</p><h2 class="title" id="it-h">Verhuur, <em>op een rij.</em></h2></div><p class="lead">Huur los of als compleet pakket. Tik op <b>+</b> om een artikel mee te nemen in je aanvraag. Prijzen op aanvraag.</p></div>
    <ul class="cards">${ITEMS.map((t, i) => `<li class="card reveal tilt" style="--d:${(i % 4) * 0.06}s"><figure><img src="${img(t.img)}" alt="${esc(t.name)}" loading="lazy"><span class="badge badge--ship">For rent</span></figure>
      <div class="card__body"><h3>${t.name}</h3><p>${t.d}</p><button class="add" type="button" data-add="${t.id}" aria-pressed="false" aria-label="${esc(t.name)} toevoegen aan je aanvraag">${I.plus}<span>Toevoegen</span></button></div></li>`).join('')}</ul>
  </div>
</section>`;

const steps = `<section class="section ww" id="werkwijze" aria-labelledby="ww-h">
  <div class="wrap">
    <div class="head head--center"><p class="eyebrow">Werkwijze</p><h2 class="title" id="ww-h">Van idee <em>tot feest.</em></h2></div>
    <ol class="steps">${STEPS.map(([t, d], i) => `<li class="step reveal" style="--d:${i * 0.08}s"><span>${pad(i + 1)}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
  </div>
</section>`;

const form = `<section class="section req" id="aanvraag" aria-labelledby="rq-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Aanvraag</p><h2 class="title" id="rq-h">Jouw datum, <em>jouw thema.</em></h2>
      <p class="lead">Vul je datum en thema in. Je aanvraag staat meteen compleet klaar, zodat MISA direct laat weten of de datum vrij is.</p>
      <div class="sum" aria-live="polite"><p class="sum__h">Jouw aanvraag</p><dl data-sum></dl></div></div>
    <form class="form" data-form data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <fieldset class="field"><legend>Gelegenheid</legend><div class="chips">${OCC.map((o, i) => `<label><input type="radio" name="occ" value="${o.id}"${i ? '' : ' checked'}><span>${o.name}</span></label>`).join('')}</div></fieldset>
      <fieldset class="field"><legend>Wat wil je?</legend><div class="chips">${['Complete decoratie', 'Alleen huren', 'Allebei'].map((v, i) => `<label><input type="radio" name="what" value="${v}"${i ? '' : ' checked'}><span>${v}</span></label>`).join('')}</div></fieldset>
      <fieldset class="field"><legend>Verhuurartikelen <small>(optioneel)</small></legend><div class="chips">${ITEMS.map((t) => `<label><input type="checkbox" name="items" value="${t.id}"><span>${t.name}</span></label>`).join('')}</div></fieldset>
      <div class="field-row"><label class="field"><span class="field__lbl">Datum</span><input type="date" name="date" required></label><label class="field"><span class="field__lbl">Aantal gasten <small>(schatting)</small></span><input type="number" name="guests" min="1" max="1000" inputmode="numeric" placeholder="Bijv. 60"></label></div>
      <div class="field-row"><label class="field"><span class="field__lbl">Thema en kleuren</span><input name="theme" placeholder="Bijv. jungle, groen en goud" required></label><label class="field"><span class="field__lbl">Locatie of zaal</span><input name="place" placeholder="Bijv. zaal in Enschede" required></label></div>
      <label class="field"><span class="field__lbl">Tekst op de boog <small>(optioneel)</small></span><input name="text" placeholder="Bijv. een naam en leeftijd"></label>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <div class="preview"><span>Je aanvraag</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--ink btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Verstuur aanvraag</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanvraag al ingevuld.' : 'Je aanvraag wordt gekopieerd en Instagram opent: plakken en versturen.'} Je datum staat vast na bevestiging.</p>
    </form>
  </div>
</section>
<div class="toast" data-toast role="status" aria-live="polite"></div>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo()}
  <p>Ballonnen decoratie · Thema events · Baby shower<br>${site.city}, Overijssel</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#werk">Werk</a><a href="#verhuur">Verhuur</a><a href="#aanvraag">Aanvraag</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.name} · Concept · Geen cookies, geen trackers.</p></div></footer>
<a class="dock" data-dock href="#aanvraag">${dot}<span>Aanvraag</span></a>`;

const data = { occ: Object.fromEntries(OCC.map((o) => [o.id, o.name])), items: Object.fromEntries(ITEMS.map((t) => [t.id, t.name])) };
const index = `${head(`${site.name} · Ballondecoratie & thema events · ${site.city}`)}
<body>
${nav}
<main id="main">
${hero}
${strip}
${werk}
${verhuur}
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
