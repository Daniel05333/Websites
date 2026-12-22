// Bouwt ./public voor Eleven Eleven by Hannah. Gebruik: npm run build
// Bron: Instagram @elevenelevenbyhannah (profiel, grid, highlights Prices, Rules, Products, Agenda), zie bron/.
// CONCEPT: telefoonnummer, adres en de echte agenda ontbreken nog.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'Eleven Eleven', owner: 'Hannah van der Weide', city: 'Borculo', instagram: 'elevenelevenbyhannah',
  // Leeg = aanvraag wordt gekopieerd en Instagram opent. Met een nummer gaat hij direct naar WhatsApp.
  whatsapp: '',
  // Extra openingsdagen (uit de post "Extra openingsdag voor kerst"). Datum: [titel, tekst].
  extraDays: { '2026-12-18': ['Extra openingsdag voor kerst', 'Wil jij nog een afspraak voor de feestdagen? Er zijn extra plekjes op vrijdag 18 december.'] },
  // Vaste werkdagen in de demo-agenda (0 = zondag). Te bevestigen.
  workDays: [1, 2, 3, 4, 6],
};
// [id, naam, prijs, extra?]  — prijzen uit de highlight "Prices"
const MENU = [
  { id: 'handen', name: 'Handen', img: 'milky', groups: [
    ['Behandelingen', [['h-gellak', 'Gellak', 35], ['h-biab', 'BIAB / Fiber gel nieuwe set', 45], ['h-icm', 'BIAB i.c.m. gellak', 50], ['h-french', 'French manicure', 55], ['h-babyboom', 'Babyboom', 60]]],
    ['Extra’s', [['h-art1', 'Nailart 1', 7.5, true], ['h-art2', 'Nailart 2', 15, true], ['h-art3', 'Nailart 3', 20, true], ['h-verl', 'Verlenging per nagel', 2, true]]],
    ['Overig', [['h-verw', 'Verwijderen product (andere salon)', 17], ['h-herst', 'Herstellen na 5 dagen', 5, 'vanaf']]],
  ] },
  { id: 'tenen', name: 'Tenen', img: 'tenen-french', groups: [
    ['Behandelingen', [['t-gellak', 'Gellak tenen', 30], ['t-biab', 'BIAB / Fiber gel tenen', 35], ['t-icm', 'BIAB i.c.m. gellak tenen', 40], ['t-french', 'French tenen', 45]]],
    ['Extra’s', [['t-art1', 'Nailart 1', 5, true], ['t-art2', 'Nailart 2', 7.5, true], ['t-art3', 'Nailart 3', 10, true]]],
    ['Overig', [['t-verw', 'Verwijderen product (andere salon)', 17], ['t-herst', 'Herstellen na 5 dagen', 5, 'vanaf']]],
  ] },
  { id: 'brows', name: 'Brows', img: 'brows-lami', groups: [
    ['Wenkbrauwen', [['b-verf', 'Verven', 20], ['b-verf-sh', 'Verven & shapen', 22.5], ['b-hybrid', 'Hybrid brows', 22], ['b-hybrid-sh', 'Hybrid & shapen', 24.5]]],
    ['Brow lamination', [['b-lami', 'Brow lamination', 35], ['b-lami-v', 'Brow lamination & verven', 45], ['b-lami-vs', 'Brow lamination, verven & shapen', 47.5], ['b-lami-h', 'Brow lamination & hybrid', 50], ['b-lami-hs', 'Brow lamination, hybrid & shapen', 52.5]]],
  ] },
  { id: 'lashes', name: 'Lashlift', img: 'lashlift', groups: [
    ['Wimpers', [['l-verf', 'Wimpers verven', 15], ['l-kll', 'Korean lash lift', 45], ['l-kll-t', 'Korean lash lift + tint', 50]]],
    ['Combi deal', [['c-combi', 'Korean lash lift + brow lamination', 70], ['c-combi-t', 'Combi deal + tint', 80]]],
  ] },
];
const PRODUCTS = [
  { t: 'Dadi’Oil', p: '3,75 ml voor €5,75', d: 'Nagelriemolie die stevigheid, flexibiliteit en glans geeft aan de natuurlijke nagel. Minimaal 1 keer, liefst 2 tot 3 keer per dag aanbrengen.' },
  { t: 'Seal & Protect', p: 'losse behandeling €17,50 · kuur (3×) €45', d: 'Nagelverharder die herstelt, versterkt en beschermt. Extra tijdens je behandeling voor €10, of €1,75 per nagel.' },
];
const RULES = [
  ['01', 'Kosteloos annuleren of verplaatsen', 'Kan tot 48 uur voor de afspraak.'],
  ['02', 'Binnen 48 uur', 'Bij annuleren of verplaatsen binnen 48 uur wordt 50% van de behandeling in rekening gebracht.'],
  ['03', 'Binnen 24 uur of no-show', 'Wordt 100% van de behandeling in rekening gebracht.'],
  ['04', 'Altijd een bevestiging', 'Je krijgt vóór de afspraak altijd een bevestiging. Niet gekregen? Check het even bij Hannah.'],
];
const GALLERY = ['art-kruis', 'milky', 'french-rood', 'cateye', 'art-herfst', 'babyboom', 'tortoise', 'french-blauw-stip', 'bordeaux', 'art-leopard', 'french-goud', 'art-stip-navy', 'koraal', 'glitter-goud', 'french-geel', 'art-mocha', 'rood', 'french-zwart-goud', 'art-sterren', 'french-lijnen'];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const eur = (p) => `€${Number.isInteger(p) ? `${p},-` : p.toFixed(2).replace('.', ',')}`;
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.8H21l-5.5 4 2.1 6.7L12 15.4l-5.6 4.1 2.1-6.7-5.5-4h6.8Z" fill="currentColor"/></svg>',
};
const logo = (cls = '') => `<span class="logo ${cls}"><span class="logo__ring"></span><span class="logo__a">ELEVEN</span><span class="logo__b" aria-hidden="true">ELEVEN</span><span class="logo__by">By hannahvanderweide</span></span>`;
const cta = (label, cls = 'btn btn--gold', attrs = '') => `<a class="${cls}" href="#afspraak"${attrs}><span>${label}</span>${I.arrow}</a>`;
const ticks = Array.from({ length: 60 }, (_, i) => `<i class="tick${i % 5 ? '' : ' tick--h'}" style="--a:${i * 6}deg"></i>`).join('');
const nums = Array.from({ length: 12 }, (_, i) => `<span class="num" style="--a:${(i + 1) * 30}deg"><b>${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i]}</b></span>`).join('');

const head = (title) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="Eleven Eleven by Hannah in Borculo: BIAB, fibergel, gellak, nailart, teennagels, Korean lashlift, wenkbrauwen en brow lamination. Bekijk prijzen en agenda en vraag direct je afspraak aan.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f3ede4">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#f3ede4" stroke="#b8924f" stroke-width="6"/><text x="50" y="62" font-family="Georgia,serif" font-size="34" text-anchor="middle" fill="#3a3026">11</text></svg>')}">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo('logo--sm')}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#prijzen">Prijzen</a><a href="#agenda">Agenda</a><a href="#werk">Werk</a><a href="#info">Info</a></nav>
  ${cta('Afspraak', 'btn btn--ink btn--sm nav__cta')}
</header>`;

const xmas = Object.entries(site.extraDays)[0];
const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <div class="clock-wrap" aria-hidden="true"><div class="clock" data-clock>
      <div class="clock__rim"></div><div class="clock__face">${ticks}${nums}
        <div class="clock__logo">${logo()}</div>
        <span class="hand hand--h" data-hh></span><span class="hand hand--m" data-mh></span><span class="clock__pin"></span></div>
      <div class="wish" data-wish>${Array.from({ length: 14 }, (_, i) => `<i style="--i:${i}">${I.star}</i>`).join('')}</div>
    </div></div>
    <div class="hero__copy">
      <p class="eyebrow">${I.pin}${site.city}, Gelderland</p>
      <h1 class="hero__title"><span class="ln"><span>Make a wish,</span></span> <span class="ln"><span><em>it’s 11:11.</em></span></span></h1>
      <p class="hero__lead">BIAB, fibergel, gellak, nailart en teennagels. Plus Korean lashlift, wenkbrauwen en brow lamination, door ${site.owner}.</p>
      <div class="hero__actions">${cta('Vraag je afspraak aan', 'btn btn--ink magnetic')}<a class="btn btn--line magnetic" href="#prijzen"><span>Prijslijst</span></a></div>
      <p class="hero__time" data-time aria-hidden="true">11:11</p>
    </div>
  </div>
</section>`;

const banner = xmas ? `<a class="xmas" href="#agenda" data-xmas><span class="xmas__bell">${I.star}</span><span><b>${xmas[1][0]}</b> ${xmas[1][1]}</span><span class="xmas__go">Bekijk agenda ${I.arrow}</span></a>` : '';

const prices = `<section class="section pr" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Price list</p><h2 class="title" id="pr-h">Nagels, lashes <em>en brows.</em></h2></div>
      <p class="lead">Kies een categorie. Tik op <b>+</b> en de behandeling staat meteen in je aanvraag, met de totaalprijs erbij.</p></div>
    <div class="tabs" role="tablist" aria-label="Categorie">${MENU.map((m, i) => `<button class="tab" type="button" role="tab" id="t-${m.id}" aria-controls="p-${m.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''} data-tab="${m.id}">${m.name}</button>`).join('')}</div>
    ${MENU.map((m, i) => `<div class="menu" role="tabpanel" id="p-${m.id}" aria-labelledby="t-${m.id}" data-panel="${m.id}"${i ? ' hidden' : ''}>
      <figure class="menu__img tilt"><img src="${img(m.img)}" alt="" loading="lazy"><figcaption>${m.name}</figcaption></figure>
      <div class="sheet"><p class="sheet__h">Price list</p>
        ${m.groups.map(([g, list]) => `<div class="pgroup"><h3>${g}</h3><ul>${list.map(([id, n, p, x]) => `<li class="row${x === true ? ' row--extra' : ''}"><span class="row__name">${esc(n)}</span><i></i><span class="row__price">${x === true ? '+ ' : x === 'vanaf' ? 'vanaf ' : ''}${eur(p)}</span><button class="add" type="button" data-add="${id}" aria-pressed="false" aria-label="${esc(n)} toevoegen aan je aanvraag">${I.plus}</button></li>`).join('')}</ul></div>`).join('')}
        <p class="sheet__foot">${site.city}, Gelderland · @${site.instagram}</p></div>
    </div>`).join('\n    ')}
  </div>
</section>`;

const agenda = `<section class="section ag" id="agenda" aria-labelledby="ag-h">
  <div class="wrap ag__grid">
    <div><p class="eyebrow">Agenda</p><h2 class="title" id="ag-h">Wanneer kan <em>je terecht?</em></h2>
      <p class="lead">Kies een dag in de agenda en zie welke tijden er nog vrij zijn. Extra openingsdagen, zoals voor kerst, zie je meteen gemarkeerd.</p>
      ${xmas ? `<div class="extra"><span class="extra__date"><b>18</b>dec</span><div><h3>${xmas[1][0]}</h3><p>${xmas[1][1]}</p></div></div>` : ''}
      <p class="fine">Agenda in deze preview is een voorbeeld. Gekoppeld aan Hannah’s echte agenda zie je hier de echte vrije plekken.</p></div>
    <div class="cal" data-cal>
      <div class="cal__head"><button class="round" type="button" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__month" data-cal-month aria-live="polite"></p><button class="round" type="button" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
      <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een dag"></div>
      <p class="cal__legend"><span><i class="free"></i>Plekjes vrij</span><span><i class="few"></i>Bijna vol</span><span><i class="xm"></i>Extra openingsdag</span><span><i class="off"></i>Gesloten / vol</span></p>
      <div class="slots" data-slots aria-live="polite"><p class="slots__empty">Kies een dag om de vrije tijden te zien.</p></div>
    </div>
  </div>
</section>`;

const werk = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">The work</p><h2 class="title" id="wk-h">Uit de <em>studio.</em></h2></div><p class="lead">Van milky en babyboom tot cat eye, leopard en gouden kruisjes. Tik op een foto om hem groot te zien.</p></div>
    <ul class="grid">${GALLERY.map((n, i) => `<li class="reveal" style="--d:${(i % 4) * 0.05}s"><button class="shot tilt" type="button" data-zoom="${img(n)}" data-label="Nagels door Eleven Eleven"><img src="${img(n)}" alt="Nagels door Eleven Eleven by Hannah" loading="lazy"></button></li>`).join('')}</ul>
    <div class="beauty">${[['lashlift', 'Korean lashlift'], ['brows-lami', 'Brow lamination'], ['tenen-french', 'Teennagels']].map(([n, l], i) => `<figure class="bcard reveal tilt" style="--d:${i * 0.08}s"><img src="${img(n)}" alt="${l} door Eleven Eleven" loading="lazy"><figcaption>${l}</figcaption></figure>`).join('')}</div>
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
    <div class="head head--split"><div><p class="eyebrow">Rules &amp; products</p><h2 class="title" id="in-h">Goed om <em>te weten.</em></h2></div><p class="lead">De annuleringsvoorwaarden zijn er om de agenda eerlijk te kunnen plannen, niet om streng te zijn. Dankjewel voor je begrip! 🤍</p></div>
    <ol class="rules">${RULES.map(([n, t, d], i) => `<li class="rule reveal" style="--d:${i * 0.06}s"><span>${n}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
    <div class="prods">${PRODUCTS.map((p, i) => `<article class="prod reveal" style="--d:${i * 0.08}s"><p class="prod__tag">Products</p><h3>${p.t}</h3><p class="prod__price">${p.p}</p><p>${p.d}</p></article>`).join('')}</div>
  </div>
</section>`;

const afspraak = `<section class="section req" id="afspraak" aria-labelledby="rq-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Afspraak</p><h2 class="title" id="rq-h">Direct je afspraak <em>aanvragen.</em></h2>
      <p class="lead">Kies je behandelingen en een vrij moment uit de agenda. Je aanvraag staat meteen compleet klaar, Hannah stuurt je daarna een bevestiging.</p>
      <div class="ticket" aria-live="polite"><div class="ticket__head">${logo('logo--sm')}<p>Jouw afspraak</p></div>
        <ul class="ticket__list" data-ticket-list></ul><p class="ticket__empty" data-ticket-empty>Nog niets gekozen. Tik op + bij <a href="#prijzen">de prijslijst</a>.</p>
        <p class="ticket__when" data-ticket-when></p>
        <p class="ticket__tot"><span>Totaal</span><b data-ticket-sum>€0,-</b></p></div></div>
    <form class="form" data-form data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <div class="field"><span class="field__lbl">Behandeling</span><div class="picked" data-picked></div>
        <select class="quick" data-quick aria-label="Behandeling toevoegen"><option value="">+ Behandeling toevoegen…</option>${MENU.map((m) => `<optgroup label="${m.name}">${m.groups.flatMap(([, l]) => l).map(([id, n, p, x]) => `<option value="${id}">${esc(n)} · ${x === true ? '+' : ''}${eur(p)}</option>`).join('')}</optgroup>`).join('')}</select></div>
      <div class="field"><span class="field__lbl">Datum en tijd</span><p class="when" data-when>Nog geen moment gekozen. <a href="#agenda">Kies in de agenda</a>.</p><input type="hidden" name="slot" data-slot-input></div>
      <fieldset class="field"><legend>Heb je nu iets op je nagels?</legend><div class="chips">${['Niets', 'Van Eleven Eleven', 'Van een andere salon'].map((v, i) => `<label><input type="radio" name="current" value="${v}"${i ? '' : ' checked'}><span>${v}</span></label>`).join('')}</div></fieldset>
      <p class="hint" data-hint></p>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <label class="field"><span class="field__lbl">Opmerking <small>(optioneel)</small></span><input name="note" placeholder="Bijv. kleurwens of inspiratiefoto’s"></label>
      <div class="check-row"><label class="check"><input type="checkbox" name="rules" required><span>Ik ken de annuleringsvoorwaarden.</span></label><a href="#info">Lees de voorwaarden</a></div>
      <div class="preview"><span>Je aanvraag</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--ink btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Verstuur aanvraag</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanvraag al ingevuld.' : 'Je aanvraag wordt gekopieerd en Instagram opent: plakken en versturen.'} Je afspraak staat vast zodra je de bevestiging van Hannah hebt.</p>
    </form>
  </div>
</section>
<div class="toast" data-toast role="status" aria-live="polite"></div>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo()}
  <p>BIAB · Fibergel · Gellak · Nailart · Teennagels<br>Korean lashlift · Wenkbrauwen · Brow lamination<br>${site.city}, Gelderland</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#prijzen">Prijzen</a><a href="#agenda">Agenda</a><a href="#afspraak">Afspraak</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Eleven Eleven by Hannah · Concept · Geen cookies, geen trackers.</p></div></footer>
<a class="dock" data-dock href="#afspraak">${I.plus}<span>Afspraak aanvragen</span></a>`;

const data = {
  menu: Object.fromEntries(MENU.flatMap((m) => m.groups.flatMap(([, l]) => l.map(([id, n, p, x]) => [id, { n, p, extra: x === true, from: x === 'vanaf', cat: m.name }])))),
  extraDays: site.extraDays, workDays: site.workDays,
};
const index = `${head(`Eleven Eleven by Hannah · Nagels, lashlift & brows · ${site.city}`)}
<body>
${nav}
<main id="main">
${hero}
${banner}
${prices}
${agenda}
${werk}
${info}
${afspraak}
</main>
${footer}
<script type="application/json" id="ee-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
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
