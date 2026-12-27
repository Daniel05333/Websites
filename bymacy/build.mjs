// Bouwt ./public voor by macy (bymacy.nl). Gebruik: npm run build
// Bron: Instagram @bymacy.nl en haar vev-pagina (prijzen, duur, reviews), zie bron/.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'by macy', domain: 'bymacy.nl', city: 'Enschede', instagram: 'bymacy.nl',
  booking: 'https://vev.co/bymacy-nl',
};
// Uit vev: [id, naam, omschrijving, prijs, minuten]
const MENU = [
  { id: 'biab', name: 'BIAB', items: [['biab', 'BIAB', 'Een manicure gecombineerd met BIAB: een versterkende gel op je eigen nagels.', 50, 75], ['french', 'French', 'Te boeken als extra bij BIAB.', 10, 15, true], ['nailart', 'Nailart', 'Te boeken als extra bij BIAB.', 10, 30, true]] },
  { id: 'manicure', name: 'Manicure', items: [['mani', 'Manicure', 'Handen en nagels worden professioneel verzorgd.', 30, 45], ['mani-gel', 'Manicure + gelpolish', 'Manicure met gelpolish in de kleur van je keuze.', 35, 45]] },
  { id: 'pedicure', name: 'Pedicure', note: 'Let op: geen medische pedicure.', items: [['pedi', 'Pedicure', 'De voeten worden volledig verzorgd: eelt en nagelriemen worden verwijderd en de huid wordt gehydrateerd.', 50, 60], ['pedi-gel', 'Pedicure + BIAB of gellak', 'Pedicure met BIAB of gellak op de teennagels.', 60, 75]] },
  { id: 'verwijderen', name: 'Verwijderen', items: [['rm-own', 'BIAB verwijderen (door Macy gezet)', '', 10, 15], ['rm-other', 'BIAB verwijderen (door iemand anders gezet)', '', 15, 15], ['rm-acryl', 'Acryl verwijderen', '', 20, 30]] },
];
const GALLERY = [
  ['roze-amandel', 'biab', 'BIAB in zacht roze'], ['french-close', 'french', 'Pink French'], ['art-hartjes-paars', 'art', 'Hartjes'], ['pedi-bloem', 'pedi', 'Pedicure'],
  ['roze-handen', 'biab', 'BIAB'], ['french-amandel', 'french', 'French op amandelvorm'], ['art-sterren', 'art', 'Sterretjes'], ['pedi-roze', 'pedi', 'Pedicure in roze'],
  ['roze-geel', 'biab', 'Milky pink'], ['french-bordeaux', 'french', 'Bordeaux French'], ['art-lijn', 'art', 'Lijntjes'], ['pedi-bloem-2', 'pedi', 'Pedicure met BIAB'],
  ['roze-ombre', 'biab', 'Roze ombré'], ['french-hartjes', 'french', 'French met hartjes'], ['art-bloem', 'art', 'Bloemetje'], ['geel-vierkant', 'biab', 'Pastelgeel'],
  ['french-oranje', 'french', 'Oranje French'], ['art-stip', 'art', 'Stipjes en bloem'], ['wit-kaartje', 'biab', 'Milky white'], ['french-zwart', 'french', 'Zwarte micro French'],
  ['art-horloge', 'art', 'Fijne art'], ['roze-trui', 'biab', 'Babyroze'], ['french-blauw', 'french', 'Klassieke French'], ['roze-tattoo', 'biab', 'Roze, lang'],
];
const CAT = { biab: 'BIAB & manicure', french: 'French', art: 'Nailart', pedi: 'Pedicure' };
const RULES = [
  ['Afzeggen', 'Afspraken moeten 24 uur van tevoren geannuleerd worden. Gebeurt dat niet, dan wordt 100% van het bedrag in rekening gebracht.'],
  ['Te laat', 'Na 10 minuten te laat wordt de afspraak geannuleerd en wordt ook 100% van het bedrag in rekening gebracht.'],
  ['Juiste behandeling', 'Boek de juiste behandeling, zodat Macy voldoende tijd kan inplannen. Extra’s zoals French of nailart boek je erbij.'],
  ['Op tijd', 'Kom op tijd: de afspraken sluiten strak op elkaar aan.'],
];
const REVIEWS = [
  ['FK', 'Nog nooit zulke mooie nagels gehad! Macy werkt zorgvuldig, hygiënisch en netjes! Daarnaast is het altijd gezellig om bij haar in de stoel te zitten.'],
  ['KS', 'Altijd zitten de nagels PERFECT!!! Zo ontzettend blij mee. Naast dat de nagels mooi zijn is het ook super gezellig. Echt een aanrader!!!!'],
  ['DJ', 'Super aardige toffe meid! Werkt mega netjes en heel secuur! Zeker een aanrader :)'],
  ['BB', 'Hoewel ze helemaal vol zat, maakte ze toch ruimte om mijn nagels te doen… Super attent en meedenkend! Ik ga er altijd met plezier naartoe. Daarnaast werkt ze erg schoon!'],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)}${['', '¼', '½', '¾'][Math.round((m % 60) / 15)]} uur` : `${m} min`);
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 10h17M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  thumb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4v-9h3Zm0 0 4-7c1.5 0 2.5 1 2.2 2.6L12.6 10H18a2 2 0 0 1 2 2.3l-1.1 6A2 2 0 0 1 17 20H7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
};
const logo = (cls = '') => `<img class="logo ${cls}" src="/assets/img/logo.png" alt="by macy.nl" width="615" height="393">`;
const cta = (label, cls = 'btn btn--ink', attrs = '') => `<a class="${cls}" href="#afspraak"${attrs}><span>${label}</span>${I.arrow}</a>`;

const head = (title) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="by macy: advanced nailartist en manicurist in Enschede. BIAB, French, nailart, manicure en pedicure. Bekijk prijzen en reviews en maak direct je afspraak.">
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="https://${site.domain}/">
<meta name="theme-color" content="#f3ece2">
<link rel="icon" href="/assets/img/logo.png" type="image/png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'NailSalon', name: 'by macy', url: `https://${site.domain}/`, address: { '@type': 'PostalAddress', addressLocality: site.city, addressCountry: 'NL' }, sameAs: [ig], makesOffer: MENU.flatMap((g) => g.items.map(([, n, , p]) => ({ '@type': 'Offer', name: n, price: p, priceCurrency: 'EUR' }))) })}</script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top" aria-label="by macy, naar boven">${logo()}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#behandelingen">Behandelingen</a><a href="#werk">Werk</a><a href="#info">Info</a><a href="#reviews">Reviews</a></nav>
  ${cta('Afspraak maken', 'btn btn--ink btn--sm nav__cta')}
</header>`;

const floaters = ['roze-amandel', 'french-close', 'pedi-bloem', 'art-hartjes-paars', 'roze-ombre'];
const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="silk" data-silk aria-hidden="true"></canvas>
    <div class="cards" aria-hidden="true">${floaters.map((n, i) => `<figure class="fc fc--${i}" data-depth="${[0.9, 0.5, 0.7, 0.35, 0.6][i]}"><img src="${img(n)}" alt=""></figure>`).join('')}</div>
    <div class="hero__copy">
      ${logo('hero__logo')}
      <p class="eyebrow">${I.pin}BIAB · Pedicure · ${site.city}</p>
      <h1 class="hero__title"><span class="ln"><span>The best cure</span></span> <span class="ln"><span><em>is a manicure.</em></span></span></h1>
      <p class="hero__lead">Advanced nailartist en manicurist in ${site.city}. BIAB, French, nailart, manicure en pedicure: zorgvuldig, hygiënisch en altijd gezellig.</p>
      <div class="hero__actions">${cta('Maak je afspraak', 'btn btn--ink magnetic')}<a class="btn btn--line magnetic" href="#behandelingen"><span>Prijzen bekijken</span></a></div>
    </div>
  </div>
</section>`;

const strip = `<div class="strip"><p class="sr-only">BIAB · French · Nailart · Manicure · Pedicure · Enschede</p><div class="strip__track" aria-hidden="true">${[0, 1].map(() => `<span>${['BIAB', 'French', 'Nailart', 'Manicure', 'Pedicure', 'Oil your cuticles', 'Enschede'].map((t) => `${t}<i></i>`).join('')}</span>`).join('')}</div></div>`;

const behandelingen = `<section class="section tr" id="behandelingen" aria-labelledby="tr-h">
  <div class="wrap tr__grid">
    <div class="tr__side"><p class="eyebrow">Behandelingen &amp; prijzen</p><h2 class="title" id="tr-h">Kies je <em>behandeling.</em></h2>
      <p class="lead">Alle behandelingen met prijs en duur. Tik op <b>+</b> om ze aan je afspraak toe te voegen. Zo boek je meteen de juiste tijd.</p>
      <figure class="tr__img tilt">${'<img src="' + img('wit-flesjes') + '" alt="Nagels in milky white voor een rij gelflesjes" loading="lazy">'}</figure></div>
    <div>
      <div class="tabs" role="tablist" aria-label="Soort behandeling">${MENU.map((g, i) => `<button class="tab" type="button" role="tab" id="t-${g.id}" aria-controls="p-${g.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''} data-tab="${g.id}">${g.name}</button>`).join('')}</div>
      ${MENU.map((g, i) => `<div class="menu" role="tabpanel" id="p-${g.id}" aria-labelledby="t-${g.id}" data-panel="${g.id}"${i ? ' hidden' : ''}>
        ${g.note ? `<p class="menu__note">${g.note}</p>` : ''}
        <ul>${g.items.map(([id, n, d, p, m, extra]) => `<li class="row${extra ? ' row--extra' : ''}"><div><h3>${esc(n)}${extra ? ' <small>extra</small>' : ''}</h3>${d ? `<p>${esc(d)}</p>` : ''}<span class="row__dur">${I.clock}${dur(m)}</span></div><button class="add" type="button" data-add="${id}" aria-pressed="false" aria-label="${esc(n)} toevoegen, €${p}"><b>€${p}</b>${I.plus}</button></li>`).join('')}</ul>
      </div>`).join('\n      ')}
    </div>
  </div>
</section>`;

const werk = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Werk</p><h2 class="title" id="wk-h">Zacht, clean <em>en tijdloos.</em></h2></div>
      <div class="filters" role="group" aria-label="Filter">${[['alle', 'Alles'], ...Object.entries(CAT)].map(([k, l], i) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${!i}">${l}</button>`).join('')}</div></div>
    <ul class="grid" data-grid>${GALLERY.map(([n, c, l], i) => `<li class="reveal" data-cat="${c}" style="--d:${(i % 4) * 0.05}s"><button class="shot tilt" type="button" data-zoom="${img(n)}" data-label="${esc(l)}"><img src="${img(n)}" alt="${esc(l)} door by macy" loading="lazy"><span>${esc(l)}</span></button></li>`).join('')}</ul>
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
  <div class="wrap info__grid">
    <div class="info__photos" data-photos>${['tas', 'gordijn', 'zand-bloem'].map((n, i) => `<figure class="ip ip--${i}"><img src="${img(n)}" alt="" loading="lazy"></figure>`).join('')}</div>
    <div><p class="eyebrow">Info</p><h2 class="title" id="in-h">Goed om <em>te weten.</em></h2>
      <ol class="rules">${RULES.map(([t, d], i) => `<li class="reveal" style="--d:${i * 0.06}s"><span>0${i + 1}</span><div><h3>${t}</h3><p>${d}</p></div></li>`).join('')}</ol>
      <p class="tip"><b>Feestdagen?</b> Plan je afspraak op tijd. Vol is écht vol!</p></div>
  </div>
</section>`;

const reviews = `<section class="section rv" id="reviews" aria-labelledby="rv-h">
  <div class="wrap">
    <div class="head head--center"><p class="eyebrow">Reviews</p><h2 class="title" id="rv-h">Wat klanten <em>zeggen.</em></h2><p class="rv__score">${I.thumb}<b>18</b> duimpjes omhoog, <b>0</b> omlaag</p></div>
    <div class="stack" data-stack tabindex="0" aria-label="Reviews, gebruik de pijltjestoetsen">${REVIEWS.map(([who, t], i) => `<blockquote class="rcard" data-rcard style="--i:${i}"><p>“${esc(t)}”</p><footer><span>${who}</span>Klant van by macy</footer></blockquote>`).join('')}</div>
    <div class="stack__bar"><button class="round" type="button" data-stack-prev aria-label="Vorige review">${I.arrowL}</button><p aria-live="polite"><b data-stack-i>1</b> / ${REVIEWS.length}</p><button class="round" type="button" data-stack-next aria-label="Volgende review">${I.arrow}</button></div>
  </div>
</section>`;

const afspraak = `<section class="section bk" id="afspraak" aria-labelledby="bk-h">
  <div class="wrap bk__grid">
    <div><p class="eyebrow">Afspraak</p><h2 class="title" id="bk-h">Direct geboekt, <em>geen DM nodig.</em></h2>
      <p class="lead">Stel je afspraak samen en kies daarna een vrije tijd in de agenda van by macy. Je ziet meteen wat het kost en hoe lang het duurt.</p>
      <ol class="bsteps">${['Kies je behandeling en extra’s', 'Kies een vrije dag en tijd', 'Bevestig met je gegevens'].map((s, i) => `<li><span>${i + 1}</span>${s}</li>`).join('')}</ol></div>
    <div class="ticket" data-ticket aria-live="polite">
      <div class="ticket__head">${logo('ticket__logo')}<p>Jouw afspraak</p></div>
      <ul class="ticket__list" data-ticket-list></ul>
      <p class="ticket__empty" data-ticket-empty>Nog niets gekozen. Kies hieronder of bij <a href="#behandelingen">de behandelingen</a>.</p>
      <div class="quick">${MENU.flatMap((g) => g.items.filter((x) => !x[5]).slice(0, g.id === 'verwijderen' ? 0 : 2)).map(([id, n]) => `<button class="qchip" type="button" data-add="${id}" aria-pressed="false">${esc(n)}</button>`).join('')}</div>
      <p class="ticket__hint" data-ticket-hint></p>
      <div class="ticket__tot"><span>${I.clock}<b data-ticket-dur>0 min</b></span><span>Totaal <b data-ticket-sum>€0</b></span></div>
      <a class="btn btn--ink btn--full" href="${site.booking}" target="_blank" rel="noopener" data-book>${I.cal}<span>Kies je tijd in de agenda</span></a>
      <p class="fine">De agenda opent in een nieuw venster. Kies daar dezelfde behandelingen en een vrij moment. Afzeggen kan tot 24 uur van tevoren.</p>
    </div>
  </div>
</section>
<div class="toast" data-toast role="status" aria-live="polite"></div>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo('foot__logo')}
  <p>Advanced nailartist &amp; manicurist · ${site.city}</p>
  <nav aria-label="Footer"><a href="${site.booking}" target="_blank" rel="noopener">Online afspraak</a><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#behandelingen">Prijzen</a><a href="#info">Info</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.domain} · Concept · Geen cookies, geen trackers.</p></div></footer>
<a class="dock" data-dock href="#afspraak">${I.cal}<span>Afspraak maken</span></a>`;

const data = Object.fromEntries(MENU.flatMap((g) => g.items.map(([id, n, , p, m, extra]) => [id, { n, p, m, extra: !!extra, g: g.id }])));
const index = `${head(`${site.name} · BIAB & pedicure in ${site.city}`)}
<body>
${nav}
<main id="main">
${hero}
${strip}
${behandelingen}
${werk}
${info}
${reviews}
${afspraak}
</main>
${footer}
<script type="application/json" id="bm-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden')}<body><main class="lost">${logo('foot__logo')}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--ink" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
