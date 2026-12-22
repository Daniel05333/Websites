// Bouwt ./public voor Pretty Best Beauty. Gebruik: npm run build
// Bron: Instagram @prettybest.beauty (profiel, posts, highlights Prijslijst, Beauty, Huisregels), zie bron/.
// CONCEPT: haarprijzen, telefoonnummer en exacte adres ontbreken nog.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'Pretty Best Beauty', city: 'Haaksbergen', instagram: 'prettybest.beauty',
  // Leeg = aanvraag wordt gekopieerd en Instagram opent. Met een nummer gaat hij direct naar WhatsApp.
  whatsapp: '',
  // Vastgezette post "Klantenstop": nieuwe klanten weer welkom vanaf januari.
  newClientsFrom: '2027-01-01',
  // Uit de post "Vrije plekjes": de vaste starttijden.
  times: ['11.00', '13.00', '16.00', '18.45'],
};
// [id, naam, prijs (null = op aanvraag), extra?]
const MENU = [
  { id: 'nagels', name: 'Nagels', intro: 'BIAB, builder gel, Gel-X en poly gel, op je eigen nagel of met verlenging. Afgewerkt met een design of French naar keuze.',
    groups: [
      ['Handen', [['biab', 'BIAB eigen nagel', 40], ['biab-v', 'BIAB + verlenging', 42.5], ['builder', 'Builder gel eigen nagel', 40], ['builder-v', 'Builder gel + verlenging', 42.5], ['gelx', 'Gel-X', 42.5], ['poly', 'Poly gel', 45]]],
      ['Extra’s handen', [['d-simpel', 'Design simpel', 2.5, true], ['d-moeilijk', 'Design moeilijk', 7.5, true], ['french', 'French tip', 5, true]]],
      ['Pedicure', [['pedi', 'Basis pedicure', 12.5], ['pedi-gel', 'Pedicure + gellak', 25], ['pedi-biab', 'Pedicure + BIAB', 37.5], ['pd-simpel', 'Design simpel (voeten)', 2.5, true], ['pd-french', 'Design moeilijk / French (voeten)', 5, true]]],
    ] },
  { id: 'beauty', name: 'Beauty', intro: 'Als allround schoonheidsspecialiste verzorgt ze ook wenkbrauwen, wimpers en harsen.',
    groups: [
      ['Wenkbrauwen', [['wb-epil', 'Harsen of epileren', 12.5], ['wb-verf', 'Verven', 13.5], ['wb-combi', 'Verven en epileren', 17.5]]],
      ['Wimpers', [['wi-verf', 'Verven', 13.5], ['lashlift', 'Lashlift + verven', 40]]],
      ['Harsen', [['h-gezicht', 'Gezicht los', 12.5], ['h-combi', 'Combi harsen gezicht', 17.5], ['h-benen', 'Benen of oksels', 17.5]]],
    ] },
  { id: 'haar', name: 'Haar', intro: 'Allround kapster: knippen, kleuren en stylen. De prijzen voor haar volgen nog, vraag ze gerust mee in je aanvraag.',
    groups: [['Haar', [['knippen', 'Knippen', null], ['kleuren', 'Kleuren', null], ['stylen', 'Föhnen en stylen', null]]]] },
];
const GALLERY = ['nude-glans', 'art-goud', 'french-stip', 'rood-klassiek', 'glitter-lila', 'art-zebra', 'nude-parel', 'art-oranje', 'french-glitter', 'bordeaux', 'art-zwart-groen', 'roze', 'chrome-nude', 'french-zwart', 'glitter-roze', 'art-herfst', 'nude-ringen', 'chocolade', 'art-groen-goud', 'rood'];
const RULES = [
  ['Kom op tijd', 'Bij te laat komen kan de behandeling worden ingekort of geannuleerd.'],
  ['Locatie', 'Ik werk vanuit huis, in mijn eigen kamer. Niet in een externe salon. Dit is op de eerste verdieping.'],
  ['Aankomst', 'Graag niet aanbellen. Stuur een bericht wanneer je er bent.'],
  ['Bezoekers', 'In overleg mogen meerdere personen meekomen.'],
  ['Betaling', 'Kan met tikkie of contant, gelijk na de behandeling.'],
  ['Respect, open zijn', 'Ik behandel mijn klanten met respect en verwacht dat ook wederzijds. Zijn de nagels toch niet zoals je had gehoopt? Geef het aan, dan bedenken we samen een oplossing.'],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const pad = (n) => String(n).padStart(2, '0');
const eur = (p) => (p == null ? 'op aanvraag' : `€${p.toFixed(2).replace('.', ',')}`);
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7v9H4z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M10 20v-5h4v5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
};
const logo = (cls = '') => `<img class="logo ${cls}" src="/assets/img/logo.png" alt="Pretty Best Beauty" width="645" height="411">`;
const cta = (label, cls = 'btn btn--light', attrs = '') => `<a class="${cls}" href="#afspraak"${attrs}><span>${label}</span>${I.arrow}</a>`;

const head = (title) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="Pretty Best Beauty in Haaksbergen: nagelstyliste, allround schoonheidsspecialiste en kapster, home based. BIAB, Gel-X, pedicure, wenkbrauwen, lashlift en haar. Bekijk de prijslijst en vraag direct je afspraak aan.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0e0e0e">
<link rel="icon" href="/assets/img/logo.png" type="image/png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo()}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#prijzen">Prijzen</a><a href="#werk">Werk</a><a href="#info">Info</a></nav>
  ${cta('Afspraak', 'btn btn--light btn--sm nav__cta')}
</header>`;

const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="silk" data-silk aria-hidden="true"></canvas>
    <div class="cards" aria-hidden="true">${['nude-glans', 'art-goud', 'brows', 'rood-klassiek', 'french-glitter'].map((n, i) => `<figure class="fc fc--${i}" data-depth="${[0.9, 0.5, 0.7, 0.35, 0.6][i]}"><img src="${img(n)}" alt=""></figure>`).join('')}</div>
    <div class="hero__copy">
      ${logo('hero__logo')}
      <p class="eyebrow">${I.home}Home based · ${site.city}</p>
      <h1 class="hero__title"><span class="ln"><span>Nagels, beauty</span></span> <span class="ln"><span><em>en haar.</em></span></span></h1>
      <p class="hero__lead">Nagelstyliste, allround schoonheidsspecialiste en kapster in ${site.city}. Alles op één plek, in een rustige eigen behandelkamer.</p>
      <div class="hero__actions">${cta('Vraag je afspraak aan', 'btn btn--light magnetic')}<a class="btn btn--line magnetic" href="#prijzen"><span>Prijslijst</span></a></div>
    </div>
  </div>
</section>`;

const notice = `<div class="notice" data-notice><p><b>Klantenstop tot het einde van het jaar.</b> Bestaande klanten kunnen gewoon terecht. Nieuwe klanten zijn vanaf januari weer van harte welkom: je kunt nu al een aanvraag doen.</p></div>`;

const prices = `<section class="section tr" id="prijzen" aria-labelledby="tr-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Prijslijst</p><h2 class="title" id="tr-h">Nagels, beauty <em>en haar.</em></h2></div>
      <p class="lead">Kies een categorie. Tik op <b>+</b> en de behandeling staat meteen in je aanvraag, met de totaalprijs erbij.</p></div>
    <div class="tabs" role="tablist" aria-label="Categorie">${MENU.map((m, i) => `<button class="tab" type="button" role="tab" id="t-${m.id}" aria-controls="p-${m.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''} data-tab="${m.id}"><span>${pad(i + 1)}</span>${m.name}</button>`).join('')}</div>
    ${MENU.map((m, i) => `<div class="menu" role="tabpanel" id="p-${m.id}" aria-labelledby="t-${m.id}" data-panel="${m.id}"${i ? ' hidden' : ''}>
      <div class="menu__side"><p class="menu__intro">${m.intro}</p>
        <figure class="menu__img tilt"><img src="${img({ nagels: 'french-glitter', beauty: 'lashlift', haar: 'lashes' }[m.id])}" alt="" loading="lazy"></figure></div>
      <div class="menu__lists">${m.groups.map(([g, list]) => `<div class="mgroup"><h3>${g}</h3><ul>${list.map(([id, n, p, extra]) => `<li class="row${extra ? ' row--extra' : ''}"><span class="row__name">${esc(n)}</span><i></i><span class="row__price">${extra ? '+' : ''}${eur(p)}</span><button class="add" type="button" data-add="${id}" aria-pressed="false" aria-label="${esc(n)} toevoegen aan je aanvraag">${I.plus}</button></li>`).join('')}</ul></div>`).join('')}</div>
    </div>`).join('\n    ')}
  </div>
</section>`;

const werk = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Werk</p><h2 class="title" id="wk-h">Op zilver <em>gefotografeerd.</em></h2></div><p class="lead">Elke set wordt na de behandeling vastgelegd op de bekende zilveren satijnen doek. Tik op een foto om hem groot te zien.</p></div>
    <ul class="grid" data-grid>${GALLERY.map((n, i) => `<li class="reveal" style="--d:${(i % 4) * 0.05}s"><button class="shot tilt" type="button" data-zoom="${img(n)}" data-label="Nagels door Pretty Best Beauty"><img src="${img(n)}" alt="Nagels door Pretty Best Beauty" loading="lazy"></button></li>`).join('')}</ul>
    <div class="beauty">${[['brows', 'Wenkbrauwen'], ['lashlift', 'Lashlift + verven'], ['lashes', 'Wimpers']].map(([n, l], i) => `<figure class="bcard reveal tilt" style="--d:${i * 0.08}s"><img src="${img(n)}" alt="${l} door Pretty Best Beauty" loading="lazy"><figcaption>${l}</figcaption></figure>`).join('')}</div>
    <p class="wk__more"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Meer op Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;

const info = `<section class="section info" id="info" aria-labelledby="in-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Huisregels &amp; info</p><h2 class="title" id="in-h">Goed om <em>te weten.</em></h2></div>
      <ul class="facts"><li>${I.home}<span><b>Home based</b>Eigen behandelkamer, eerste verdieping</span></li><li>${I.pin}<span><b>${site.city}</b>Overijssel</span></li><li><span class="facts__eur">€</span><span><b>Betalen</b>Tikkie of contant, na de behandeling</span></li></ul></div>
    <ol class="rules">${RULES.map(([t, d], i) => `<li class="rule reveal" style="--d:${(i % 3) * 0.06}s"><span>${i + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
  </div>
</section>`;

const afspraak = `<section class="section req" id="afspraak" aria-labelledby="rq-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Afspraak</p><h2 class="title" id="rq-h">Direct je afspraak <em>aanvragen.</em></h2>
      <p class="lead">Kies je behandeling, je voorkeursdagen en een van de vaste tijden. Je aanvraag staat meteen compleet klaar, met de totaalprijs.</p>
      <div class="ticket" aria-live="polite"><div class="ticket__head">${logo('ticket__logo')}<p>Jouw afspraak</p></div>
        <ul class="ticket__list" data-ticket-list></ul><p class="ticket__empty" data-ticket-empty>Nog niets gekozen. Tik op + bij <a href="#prijzen">de prijslijst</a>.</p>
        <p class="ticket__tot"><span>Totaal</span><b data-ticket-sum>€0,00</b></p></div></div>
    <form class="form" data-form data-wa="${site.whatsapp}" data-ig="${site.instagram}" data-new-from="${site.newClientsFrom}" novalidate>
      <fieldset class="field"><legend>Ben je al klant?</legend><div class="chips">${['Ja, ik ben al klant', 'Nee, ik ben nieuw'].map((v, i) => `<label><input type="radio" name="client" value="${i ? 'nieuw' : 'bestaand'}"${i ? ' checked' : ''}><span>${v}</span></label>`).join('')}</div></fieldset>
      <div class="field"><span class="field__lbl">Behandeling</span><div class="picked" data-picked></div>
        <select class="quick" data-quick aria-label="Behandeling toevoegen"><option value="">+ Behandeling toevoegen…</option>${MENU.map((m) => `<optgroup label="${m.name}">${m.groups.flatMap(([, l]) => l).map(([id, n, p, extra]) => `<option value="${id}">${esc(n)} · ${extra ? '+' : ''}${eur(p)}</option>`).join('')}</optgroup>`).join('')}</select></div>
      <label class="field"><span class="field__lbl">Vanaf welke datum?</span><input type="date" name="date" required></label>
      <p class="hint" data-hint></p>
      <fieldset class="field"><legend>Voorkeursdagen</legend><div class="chips">${['ma', 'di', 'wo', 'do', 'vr', 'za'].map((d) => `<label><input type="checkbox" name="days" value="${d}"><span>${d}</span></label>`).join('')}</div></fieldset>
      <fieldset class="field"><legend>Voorkeurstijd</legend><div class="chips">${[...site.times, 'Maakt niet uit'].map((t, i, a) => `<label><input type="checkbox" name="times" value="${t}"${i === a.length - 1 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <label class="field"><span class="field__lbl">Opmerking <small>(optioneel)</small></span><input name="note" placeholder="Bijv. kleurwens of inspiratiefoto’s"></label>
      <div class="check-row"><label class="check"><input type="checkbox" name="rules" required><span>Ik heb de huisregels gelezen.</span></label><a href="#info">Lees de huisregels</a></div>
      <div class="preview"><span>Je aanvraag</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--ink btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Verstuur aanvraag</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanvraag al ingevuld.' : 'Je aanvraag wordt gekopieerd en Instagram opent: plakken en versturen.'} Je afspraak staat vast na bevestiging.</p>
    </form>
  </div>
</section>
<div class="toast" data-toast role="status" aria-live="polite"></div>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo('foot__logo')}
  <p>Nagelstyliste · Allround schoonheidsspecialiste · Allround kapster<br>Home based · ${site.city}, Overijssel</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#prijzen">Prijslijst</a><a href="#info">Huisregels</a><a href="#afspraak">Afspraak</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.name} · Concept · Geen cookies, geen trackers.</p></div></footer>
<a class="dock" data-dock href="#afspraak">${I.plus}<span>Afspraak aanvragen</span></a>`;

const data = Object.fromEntries(MENU.flatMap((m) => m.groups.flatMap(([g, l]) => l.map(([id, n, p, extra]) => [id, { n, p, extra: !!extra, cat: m.name }]))));
const index = `${head(`${site.name} · Nagels, beauty & haar · ${site.city}`)}
<body>
${nav}
<main id="main">
${hero}
${notice}
${prices}
${werk}
${info}
${afspraak}
</main>
${footer}
<script type="application/json" id="pb-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden')}<body><main class="lost">${logo('foot__logo')}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--light" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
