// Bouwt ./public voor BIAB Clinic. Gebruik: npm run build
// Bron: Instagram @biabclinic_ (profiel, grid, highlights Prijslijst, Cadeaubon, Huisregels), zie bron/.
// CONCEPT: prijs verlenging, telefoonnummer en adres ontbreken nog.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'BIAB Clinic', city: 'Hengelo', instagram: 'biabclinic_',
  // Leeg = aanvraag wordt gekopieerd en Instagram opent. Met een nummer gaat hij direct naar WhatsApp.
  whatsapp: '',
  giftcards: [25, 55, 65, 100],
};
// [id, naam, prijs (null = in overleg), uitleg]
const PRICES = [
  ['BIAB', [['biab', 'BIAB behandeling', 55], ['biab-gel', 'BIAB behandeling + gellak', 60], ['biab-french', 'BIAB behandeling + French', 65], ['verlenging', 'BIAB met verlenging', null]]],
  ['Manicure', [['mani', 'Manicure', 20], ['verwijderen', 'BIAB verwijderen + manicure', 30]]],
  ['Extra', [['reparatie', 'Reparatie per nagel', 1.5]]],
];
const EXPLAIN = [
  { id: 'biab', t: 'BIAB', img: 'milky', d: 'Builder in a bottle: een versterkende gel op je eigen nagels. Je nagels worden sterker, breken minder snel en blijven weken mooi. Met gellak of een French erop maak je hem helemaal af.', price: 'vanaf €55' },
  { id: 'verlenging', t: 'BIAB met verlenging', img: 'roze-lang', d: 'Wil je langere nagels? Met BIAB kan je nagel ook verlengd worden. Dit gaat in overleg: zo kijkt ze samen met jou naar de lengte en vorm die bij je nagels past.', price: 'in overleg' },
  { id: 'russian', t: 'Russian manicure', img: 'nude-kort', d: 'Een zeer nauwkeurige, droge manicure waarbij de nagelriemen met een frees netjes worden verzorgd. Daardoor komt de BIAB strak tegen de nagelriem en groeit hij mooier uit. Bij elke BIAB-behandeling inbegrepen.', price: 'inbegrepen bij BIAB' },
];
const GALLERY = ['bordeaux-leer', 'french-stippen', 'milky-pink', 'french-zwart', 'rood-vierkant', 'babyboomer', 'french-kers', 'bordeaux-bloem', 'milky-wit', 'french-blauw', 'roze-glans', 'hartjes-rood', 'french-goud', 'nude-tulpen', 'zwart', 'french-micro', 'geel', 'koraal', 'french-wit', 'rood'];
const RULES = [
  ['Betaling', 'Betaling kan contant of via Tikkie.'],
  ['Afzeggen', 'Graag minimaal 24 uur van tevoren afzeggen.'],
  ['Niet komen', 'Niet komen opdagen? Dan wordt 100% van de behandeling in rekening gebracht.'],
  ['Vorige salon', 'Geef aan als je al iets op je nagels hebt van een vorige salon.'],
  ['Alleen komen', 'Het is niet toegestaan iemand mee te nemen, tenzij dit in overleg is.'],
  ['Nieuwe klanten', 'Voor nieuwe klanten geldt: geen aanbetaling = geen afspraak.'],
  ['Acryl', 'Acrylnagels worden niet verwijderd.'],
  ['Schone nagels', 'Kom graag met schone nagels naar je afspraak.'],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const pad = (n) => String(n).padStart(2, '0');
const eur = (p) => (p == null ? 'in overleg' : `€${Number.isInteger(p) ? p : p.toFixed(2).replace('.', ',')}`);
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
  gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="9" width="16" height="11" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9Zm0 0c2-4 6-4 6-1.5S14 9 12 9Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
};
const spark = '<svg class="logo__spark" viewBox="0 0 20 20" aria-hidden="true"><path d="M8 2l1 4 4 1-4 1-1 4-1-4-4-1 4-1Zm8-1 .5 2 2 .5-2 .5L16 6l-.5-2-2-.5 2-.5Z" fill="currentColor"/></svg>';
const logo = (cls = '') => `<span class="logo ${cls}"><span class="logo__biab">BIAB${spark}</span><span class="logo__clinic"><i></i>CLINIC</span></span>`;
const cta = (label, cls = 'btn btn--ink', attrs = '') => `<a class="${cls}" href="#afspraak"${attrs}><span>${label}</span>${I.arrow}</a>`;

const head = (title) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="BIAB Clinic in Hengelo: BIAB, BIAB met verlenging en Russian manicure. Bekijk de prijslijst, bestel een cadeaubon en vraag direct je afspraak aan.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#efe4dc">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#efe4dc"/><text x="50" y="60" font-family="Arial,sans-serif" font-weight="700" font-size="30" text-anchor="middle" fill="#a07f75">BIAB</text></svg>')}">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo('logo--sm')}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#behandelingen">Behandelingen</a><a href="#prijzen">Prijzen</a><a href="#cadeaubon">Cadeaubon</a><a href="#info">Huisregels</a></nav>
  ${cta('Afspraak', 'btn btn--ink btn--sm nav__cta')}
</header>`;

const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="silk" data-silk aria-hidden="true"></canvas>
    <div class="cards" aria-hidden="true">${['milky-pink', 'bordeaux-leer', 'french-stippen', 'babyboomer', 'rood-vierkant'].map((n, i) => `<figure class="fc fc--${i}" data-depth="${[0.9, 0.5, 0.7, 0.35, 0.6][i]}"><img src="${img(n)}" alt=""></figure>`).join('')}</div>
    <div class="hero__copy">
      ${logo('hero__logo')}
      <p class="eyebrow">${I.pin}Nagelstylist · ${site.city}</p>
      <h1 class="hero__title"><span class="ln"><span>Sterke nagels,</span></span> <span class="ln"><span><em>strak tot de riem.</em></span></span></h1>
      <p class="hero__lead">BIAB, BIAB met verlenging en Russian manicure. Elke BIAB-behandeling is inclusief een Russian manicure.</p>
      <div class="hero__actions">${cta('Vraag je afspraak aan', 'btn btn--ink magnetic')}<a class="btn btn--line magnetic" href="#prijzen"><span>Prijslijst</span></a></div>
    </div>
  </div>
</section>`;

const explain = `<section class="section ex" id="behandelingen" aria-labelledby="ex-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Behandelingen</p><h2 class="title" id="ex-h">Wat is <em>wat?</em></h2></div><p class="lead">Drie behandelingen, kort uitgelegd. Zo weet je precies wat je boekt.</p></div>
    <ol class="arches">${EXPLAIN.map((e, i) => `<li class="arch reveal tilt" style="--d:${i * 0.08}s"><figure><img src="${img(e.img)}" alt="" loading="lazy"></figure><div><span class="arch__n">${pad(i + 1)}</span><h3>${e.t}</h3><p>${e.d}</p><p class="arch__price">${e.price}</p>${e.id === 'russian' ? '' : `<button class="btn btn--line btn--sm" type="button" data-add="${e.id}" aria-pressed="false"><span>Toevoegen aan afspraak</span>${I.plus}</button>`}</div></li>`).join('')}</ol>
  </div>
</section>`;

const prices = `<section class="section pr" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap pr__grid">
    <div><p class="eyebrow">Prijslijst</p><h2 class="title" id="pr-h">Helder <em>vooraf.</em></h2>
      <p class="lead">Tik op <b>+</b> en de behandeling staat meteen in je aanvraag. BIAB-behandelingen zijn inclusief een Russian manicure.</p>
      <figure class="pr__img tilt"><img src="${img('werkplek')}" alt="De werkplek van BIAB Clinic" loading="lazy"></figure></div>
    <div class="board reveal"><p class="board__h">Prijslijst</p>
      ${PRICES.map(([g, list]) => `<div class="pgroup"><h3>${g}</h3><ul>${list.map(([id, n, p]) => `<li class="row"><span class="row__name">${esc(n)}</span><i></i><span class="row__price">${eur(p)}</span><button class="add" type="button" data-add="${id}" aria-pressed="false" aria-label="${esc(n)} toevoegen aan je aanvraag">${I.plus}</button></li>`).join('')}</ul></div>`).join('')}
      <p class="board__note">*BIAB-behandelingen zijn inclusief een Russian manicure</p></div>
  </div>
</section>`;

const werk = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Werk</p><h2 class="title" id="wk-h">Uit de <em>clinic.</em></h2></div><p class="lead">Van milky white en babyboomer tot bordeaux en French. Tik op een foto om hem groot te zien.</p></div>
    <ul class="grid">${GALLERY.map((n, i) => `<li class="reveal" style="--d:${(i % 4) * 0.05}s"><button class="shot tilt" type="button" data-zoom="${img(n)}" data-label="BIAB door BIAB Clinic"><img src="${img(n)}" alt="BIAB-nagels door BIAB Clinic" loading="lazy"></button></li>`).join('')}</ul>
    <p class="wk__more"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Meer op Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;

const gift = `<section class="section gift" id="cadeaubon" aria-labelledby="gf-h">
  <div class="wrap gift__grid">
    <div class="gc3d" data-gift3d aria-hidden="true">
      <div class="gc" data-gc>
        <div class="gc__face gc__front">${logo()}</div>
        <div class="gc__face gc__back"><p class="gc__name">BIAB CLINIC</p><dl><div><dt>voor:</dt><dd data-gc-for>&nbsp;</dd></div><div><dt>van:</dt><dd data-gc-from>&nbsp;</dd></div><div><dt>bedrag:</dt><dd data-gc-amount>€55</dd></div></dl><p class="gc__small">${I.pin}${site.city} · Behandelingen: BIAB, gellak en Russian manicure</p></div>
      </div>
    </div>
    <div><p class="eyebrow">${I.gift}Cadeaubon</p><h2 class="title" id="gf-h">Cadeau tip: <em>een BIAB Clinic-bon.</em></h2>
      <p class="lead">Handig voor de feestdagen: een cadeaubon voor BIAB, gellak of een Russian manicure. Kies een bedrag, vul de namen in en zie je bon meteen.</p>
      <form class="giftform" data-giftform>
        <fieldset class="field"><legend>Bedrag</legend><div class="chips">${site.giftcards.map((a, i) => `<label><input type="radio" name="amount" value="${a}"${i === 1 ? ' checked' : ''}><span>€${a}</span></label>`).join('')}</div></fieldset>
        <div class="field-row"><label class="field"><span class="field__lbl">Voor</span><input name="for" placeholder="Naam ontvanger"></label><label class="field"><span class="field__lbl">Van</span><input name="from" placeholder="Jouw naam"></label></div>
        <button class="btn btn--ink" type="button" data-add-gift><span>Cadeaubon aanvragen</span>${I.gift}</button>
        <figure class="gift__photo"><img src="${img('cadeaubonnen')}" alt="Echte cadeaubonnen van BIAB Clinic" loading="lazy"><figcaption>De echte bonnen, op stevig papier</figcaption></figure>
      </form></div>
  </div>
</section>`;

const info = `<section class="section info" id="info" aria-labelledby="in-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Huisregels</p><h2 class="title" id="in-h">Goed om <em>te weten.</em></h2></div>
      <figure class="oil"><img src="${img('nagelriemolie')}" alt="Flesjes nagelriemolie van BIAB Clinic" loading="lazy"><figcaption>Nu ook nagelriemolie in de salon</figcaption></figure></div>
    <ol class="rules">${RULES.map(([t, d], i) => `<li class="rule reveal" style="--d:${(i % 4) * 0.05}s"><span>${pad(i + 1)}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
  </div>
</section>`;

const afspraak = `<section class="section req" id="afspraak" aria-labelledby="rq-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Afspraak</p><h2 class="title" id="rq-h">Direct je afspraak <em>aanvragen.</em></h2>
      <p class="lead">Kies je behandeling en voorkeur. Je aanvraag staat meteen compleet klaar, met de prijs erbij.</p>
      <div class="ticket" aria-live="polite"><div class="ticket__head">${logo('logo--sm')}<p>Jouw afspraak</p></div>
        <ul class="ticket__list" data-ticket-list></ul><p class="ticket__empty" data-ticket-empty>Nog niets gekozen. Tik op + bij <a href="#prijzen">de prijslijst</a>.</p>
        <p class="ticket__tot"><span>Totaal</span><b data-ticket-sum>€0</b></p></div></div>
    <form class="form" data-form data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <fieldset class="field"><legend>Ben je al klant?</legend><div class="chips">${['Ja, ik ben al klant', 'Nee, ik ben nieuw'].map((v, i) => `<label><input type="radio" name="client" value="${i ? 'nieuw' : 'bestaand'}"${i ? ' checked' : ''}><span>${v}</span></label>`).join('')}</div></fieldset>
      <div class="field"><span class="field__lbl">Behandeling</span><div class="picked" data-picked></div>
        <select class="quick" data-quick aria-label="Behandeling toevoegen"><option value="">+ Behandeling toevoegen…</option>${PRICES.map(([g, l]) => `<optgroup label="${g}">${l.map(([id, n, p]) => `<option value="${id}">${esc(n)} · ${eur(p)}</option>`).join('')}</optgroup>`).join('')}</select></div>
      <fieldset class="field"><legend>Heb je nu iets op je nagels?</legend><div class="chips">${['Niets', 'BIAB of gellak van BIAB Clinic', 'Iets van een andere salon', 'Acryl'].map((v, i) => `<label><input type="radio" name="current" value="${v}"${i ? '' : ' checked'}><span>${v}</span></label>`).join('')}</div></fieldset>
      <p class="hint" data-hint></p>
      <div class="field-row"><label class="field"><span class="field__lbl">Vanaf welke datum?</span><input type="date" name="date" required></label><label class="field"><span class="field__lbl">Voorkeur dagdeel</span><select class="quick" name="part"><option>Maakt niet uit</option><option>Ochtend</option><option>Middag</option><option>Avond</option></select></label></div>
      <fieldset class="field"><legend>Voorkeursdagen</legend><div class="chips">${['ma', 'di', 'wo', 'do', 'vr', 'za'].map((d) => `<label><input type="checkbox" name="days" value="${d}"><span>${d}</span></label>`).join('')}</div></fieldset>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <div class="check-row"><label class="check"><input type="checkbox" name="rules" required><span>Ik heb de huisregels gelezen.</span></label><a href="#info">Lees de huisregels</a></div>
      <div class="preview"><span>Je aanvraag</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--ink btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Verstuur aanvraag</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanvraag al ingevuld.' : 'Je aanvraag wordt gekopieerd en Instagram opent: plakken en versturen.'} Je afspraak staat vast na bevestiging${''}.</p>
    </form>
  </div>
</section>
<div class="toast" data-toast role="status" aria-live="polite"></div>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo()}
  <p>BIAB · BIAB met verlenging · Russian manicure<br>${site.city}</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#prijzen">Prijslijst</a><a href="#cadeaubon">Cadeaubon</a><a href="#afspraak">Afspraak</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.name} · Concept · Geen cookies, geen trackers.</p></div></footer>
<a class="dock" data-dock href="#afspraak">${I.plus}<span>Afspraak aanvragen</span></a>`;

const data = Object.fromEntries(PRICES.flatMap(([g, l]) => l.map(([id, n, p]) => [id, { n, p, cat: g }])));
const index = `${head(`${site.name} · BIAB & Russian manicure · ${site.city}`)}
<body>
${nav}
<main id="main">
${hero}
${explain}
${prices}
${werk}
${gift}
${info}
${afspraak}
</main>
${footer}
<script type="application/json" id="bc-data">${JSON.stringify(data)}</script>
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
