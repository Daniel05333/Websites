// Bouwt ./public voor SK Beauty Studio. Gebruik: npm run build
// Bron: Instagram @skbeautystudiox (bio, grid, highlights "Over mij", "Nazorg SK", "Brow Lamination", "Korean LashLift"), zie bron/.
// Nazorgtips en de teksten uit "Over mij" staan letterlijk zoals in de highlights.
import { cp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';

const site = { name: 'SK Beauty Studio', owner: 'Seyma Köse', instagram: 'skbeautystudiox', street: 'Tubbergenbrink', city: 'Enschede' };
const PLACES = [['enschede', 'Enschede', 'Tubbergenbrink'], ['haaksbergen', 'Haaksbergen', ''], ['gronau', 'Gronau', '']];
// VOORBEELD: openingstijden, prijzen en duur staan niet op Instagram. Eén plek om ze aan te passen.
const HOURS = { 1: ['10:00', '18:00'], 2: ['10:00', '18:00'], 3: ['13:00', '21:00'], 4: ['10:00', '18:00'], 5: ['10:00', '17:00'], 6: ['09:00', '15:00'] }; // 0 = zondag
const ITEMS = [
  { id: 'mu', cat: 'mu', n: 'Make-up', d: 'Van natuurlijk tot glam, afgestemd op jouw gelegenheid', p: 65, m: 60 },
  { id: 'kll', cat: 'lash', n: 'Korean Lash Lift + Tint', d: 'Lift, krul en kleur voor je eigen wimpers', p: 45, m: 60, care: 'lash' },
  { id: 'bl', cat: 'brow', n: 'Brow Lamination', d: 'Haartjes in model gebracht voor vollere, strakke wenkbrauwen', p: 40, m: 45, care: 'brow' },
  { id: 'bs', cat: 'brow', n: 'Brow Styling', d: 'Wenkbrauwen in vorm en in balans met je gezicht', p: 20, m: 20 },
  { id: 'fw', cat: 'wax', n: 'Full Face Waxing', d: 'Gladde huid op je hele gezicht', p: 25, m: 30 },
];
const CATS = [
  { c: 'mu', h: 'Make-up', tag: 'Make-up Artist', img: 'mu-eye', alt: 'Close-up van een oog met warme oogmake-up en wimpers', t: 'Als gecertificeerd make-up artist zorgt Seyma voor een look die bij jou en je moment past, van zacht en natuurlijk tot vol glam.' },
  { c: 'lash', h: 'Korean Lash Lift', tag: '+ Tint', img: 'lash-lift', alt: 'Gelifte, gekrulde wimpers en een gelamineerde wenkbrauw na de behandeling', t: 'Je eigen wimpers krijgen lift en krul vanaf de basis, en met de tint meer kleur. Geen extensions: het werkt met je eigen wimpers.' },
  { c: 'brow', h: 'Brow Lamination', tag: '& Brow Styling', img: 'brow-lam', alt: 'Gelamineerde wenkbrauw, haartjes strak omhoog geborsteld', t: 'De haartjes van je wenkbrauwen worden in model gebracht voor een vollere, verzorgde look. Met brow styling krijgen ze de vorm die bij je past.' },
  { c: 'wax', h: 'Full Face Waxing', tag: 'Glad & verzorgd', img: null, alt: '', t: 'Ongewenste haartjes op je gezicht verwijderd met wax, voor een gladde basis. Fijn los, of samen met make-up of je brows.' },
];
const CARE = {
  brow: { h: 'Brow', h2: 'Lamination', tips: [['drop', 'Houd je wenkbrauwen 24 uur droog'], ['hand', 'Raak je wenkbrauwen 24 uur niet aan'], ['jar', 'Gebruik de eerste 24 uur geen producten op je wenkbrauwen'], ['brush', 'Borstel je wenkbrauwen dagelijks in model']] },
  lash: { h: 'Korean', h2: 'Lash Lift', plus: '+ Tint', tips: [['drop', 'Houd je wimpers 24 uur droog'], ['mascara', 'Gebruik de eerste 24 uur geen mascara'], ['lash', 'Wrijf of trek niet aan je wimpers'], ['serum', 'Gebruik een voedend serum voor gezonde, sterke wimpers.', '(Vraag naar onze aanbevolen serums!)']] },
};
const RESULTS = [
  ['lash-eye', 'lash', 'Korean lash lift: gekrulde, gelifte wimpers'], ['brows-ba', 'brow', 'Brow lamination: voor- en nafoto'], ['brow-lam', 'brow', 'Brow lamination by Seyma'],
  ['mu-eye', 'mu', 'Make-up: warme oogmake-up met wimpers'], ['brows-2', 'brow', 'Wenkbrauwen: voor- en nafoto'], ['lash-lift', 'lash', 'Korean lash lift by Seyma'], ['mu-lips', 'mu', 'Make-up: nude lippen'],
];
// VOORBEELD: de echte reviews staan in haar highlight "Reviews" (niet meegestuurd). Deze kaarten zijn duidelijk gemarkeerd als voorbeeld.
const REVIEWS = [
  ['Voorbeeld', 'Korean Lash Lift + Tint', 'Hier komt een review uit je highlight “Reviews”, bijvoorbeeld over hoe mooi en natuurlijk de wimpers zijn geworden.'],
  ['Voorbeeld', 'Brow Lamination', 'Plek voor een tweede echte review. Kort citaat, voornaam en behandeling zijn genoeg.'],
  ['Voorbeeld', 'Make-up', 'Plek voor een review van een make-up-klant, bijvoorbeeld na een bruiloft of feest.'],
];
const SZ = JSON.parse(await readFile('assets/img/sizes.json', 'utf8'));
const wh = (n) => `width="${SZ[n][0]}" height="${SZ[n][1]}"`;

const img = (n) => `/assets/img/${n}.webp`;
const eur = (p) => `€${p}`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const dm = `https://ig.me/m/${site.instagram}`;
const S = (p, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  pin: S(`<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" ${st}/><circle cx="12" cy="9.5" r="2.5" ${st}/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  clock: S(`<circle cx="12" cy="12" r="8.5" ${st}/><path d="M12 7.5V12l3 2" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
  heart: S(`<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" ${st}/>`),
  star: S('<path fill="currentColor" d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7Z"/>'),
  leaf: S(`<path d="M4 20C10 14 13 9 20 4" ${st}/><path d="M9 15c-3-.5-4.5-2.5-4.5-5 2.5 0 4.3 1.6 4.5 5ZM12.5 11.5c-.3-3 1-5.2 3.2-6.2.6 2.6-.4 4.9-3.2 6.2ZM13 12c2.8-1.2 5.3-.8 7 1-2 1.8-4.5 1.6-7-1ZM9.5 15.5c2.8-1 5-.4 6.5 1.6-2.3 1.4-4.6 1-6.5-1.6Z" ${st}/>`),
  lips: S(`<path d="M3 12c3-4 5.5-5 7-3.5 1 1 1 1 2 0 1.5-1.5 4-.5 7 3.5-3 4-6 6-9 6s-4.5-2-7-6Z" ${st}/><path d="M3 12h18" ${st}/>`),
  eye: S(`<path d="M3 12c4.5-5 13.5-5 18 0" ${st}/><path d="M5 13.5 4 16M8.5 14.8 8 17.5M12 15.3V18M15.5 14.8l.5 2.7M19 13.5l1 2.5" ${st}/>`),
  brow: S(`<path d="M3 14c4-5 10-6.5 18-3.5" ${st}/><path d="M5 13c3.5-3.5 8.5-4.5 14-3" ${st}/>`),
  wax: S(`<path d="M7 3.5h10M8.5 3.5V8a3.5 3.5 0 0 0 7 0V3.5" ${st}/><path d="M12 11.5V20" ${st}/><path d="M9 20h6" ${st}/>`),
  drop: S(`<path d="M12 4s5 5.5 5 9.2A5 5 0 0 1 7 13.2C7 9.5 12 4 12 4Z" ${st}/><path d="M4 4l16 16" ${st}/>`),
  hand: S(`<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12m0-6.5V4.5a1.5 1.5 0 0 1 3 0V12m0-6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6.5 7S5 17.5 4.5 15.5L3.8 12a1.4 1.4 0 0 1 2.6-1l1.6 2" ${st}/>`),
  jar: S(`<path d="M6 10h12v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z" ${st}/><path d="M5 8h14v2H5zM8 8c0-3 2-4.5 4-4.5S16 5 16 8" ${st}/><path d="M9 14h6" ${st}/>`),
  brush: S(`<path d="M3 20 14 9" ${st}/><path d="M14 9l2-2M15.5 4.5l4 4M17 3.5l3.5 3.5M14 6l4 4" ${st}/>`),
  mascara: S(`<rect x="3" y="8" width="11" height="4" rx="1" ${st}/><path d="M14 9h3v2h-3M3 15h8l2 1.5h7.5M16 15v3M18 15v3M20 15.5v2" ${st}/>`),
  lash: S(`<path d="M3 12c5 5 13 5 18 0" ${st}/><path d="M6 13.5 4.5 16M9 14.8l-.8 2.7M12 15.2v2.8M15 14.8l.8 2.7M18 13.5l1.5 2.5" ${st}/>`),
  serum: S(`<path d="M10 3.5h4v3.5h-4zM9 7h6l-1 3h-4z" ${st}/><path d="M10.5 10 9 19.5a1.5 1.5 0 0 0 3 0L13.5 10" ${st}/>`),
  dm: S(`<path d="M4 5h16v11H8l-4 3.5Z" ${st}/>`),
};
const CAT_ICON = { mu: I.lips, lash: I.eye, brow: I.brow, wax: I.wax };

const coin = (n = 12, cls = '') => `<span class="coin ${cls}" aria-hidden="true"><span class="coin__spin">${Array.from({ length: n }, (_, i) => `<span class="coin__l" style="--z:${i};--n:${n}"></span>`).join('')}<img class="coin__f" src="${img('logo')}" alt="" width="500" height="500"><span class="coin__b">${I.leaf}<b>Natural Beauty</b><small>Specialist</small></span></span></span>`;
const tube = (cls = '') => `<span class="tube ${cls}" aria-hidden="true"><span class="tube__cap"></span><span class="tube__glass"><span class="tube__label"><b>SK</b><small>Beauty Studio</small><i>♡</i></span><span class="tube__brush"></span></span></span>`;
const careCard = (k) => {
  const c = CARE[k];
  return `<article class="clip reveal" data-tilt id="nazorg-${k}" aria-labelledby="care-${k}-h">
    <span class="clip__clamp" aria-hidden="true"><i></i></span>
    <h3 class="clip__h" id="care-${k}-h"><span>${c.h}</span><small>${c.h2}</small>${c.plus ? `<em>${c.plus}</em>` : ''}</h3>
    <p class="clip__pill">After care</p>
    <ul class="clip__l">${c.tips.map(([ic, t, x]) => `<li><span class="clip__ico">${I[ic]}</span><span>${t}${x ? `<i>${x}</i>` : ''}</span></li>`).join('')}</ul>
    <p class="clip__sig">Seyma Köse</p>
  </article>`;
};

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f7f1e8">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top"><img src="${img('logo')}" alt="" width="46" height="46"><span>SK <small>Beauty Studio</small></span></a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#behandelingen">Prijzen</a><a href="#resultaten">Resultaten</a><a href="#reviews">Reviews</a><a href="#nazorg">Nazorg</a></nav>
    <a class="btn btn--gold btn--sm" href="#boeken">${I.cal}<span>Boek <span class="hide-xs">direct</span></span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="silk" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">${I.leaf}Natural Beauty Specialist</p>
      <h1 class="hero__h" id="hero-h"><span class="hero__sk">SK</span><span class="hero__w">Beauty Studio</span></h1>
      <p class="hero__by">by Seyma Köse</p>
      <p class="hero__lead">Make-up, Korean lash lift, brow lamination en full face waxing. Behandelingen die werken met je eigen wimpers en wenkbrauwen. Bekijk de prijzen en boek direct je afspraak, zonder eerst te DM’en.</p>
      <div class="hero__cta"><a class="btn btn--gold" href="#boeken">${I.cal}<span>Boek je afspraak</span></a><a class="btn btn--line" href="#behandelingen"><span>Prijzen &amp; behandelingen</span>${I.arrow}</a></div>
      <ul class="facts"><li>${I.pin}Enschede · Haaksbergen · Gronau</li><li>${I.spark}Gecertificeerd make-up artist</li></ul>
    </div>
    <div class="stage" aria-hidden="true">
      <div class="stage__tilt" data-tilt>
        <div class="halo"></div>
        ${coin(12)}
        <span class="branch">${I.leaf}</span>
        ${tube('tube--a')}${tube('tube--b')}
        <p class="note-card"><span>Korean</span><b>Lash Lift</b><span>&amp; Brow Lamination</span></p>
      </div>
    </div>
  </div>
  <div class="ribbon" aria-hidden="true"><div class="ribbon__t">${Array.from({ length: 2 }, () => ['Make-up Artist', 'Korean Lash Lift', 'Brow Lamination', 'Full Face Waxing', 'Brow Styling', 'Natural Beauty'].map((w) => `<span>${w}</span><i>✦</i>`).join('')).join('')}</div></div>
</section>`;

const about = `<section class="section about" id="over" aria-labelledby="ab-h">
  <div class="wrap about__grid">
    <figure class="about__img reveal"><img src="${img('aftercare')}" alt="Flesjes Brow and lash aftercare met het SK Beauty Studio-label" ${wh('aftercare')} loading="lazy"><figcaption>Brow and lash aftercare ${I.leaf}</figcaption></figure>
    <div class="about__txt reveal" style="--i:1">
      <p class="eyebrow">Over mij</p>
      <h2 class="title" id="ab-h">Welkom bij <em>SK Beauty Studio</em> <span class="heart">🤍</span></h2>
      <p class="about__q">Hi! Ik ben Seyma Köse, gecertificeerd Make-up Artist en gespecialiseerd in Korean Lash Lift &amp; Brow Lamination.</p>
      <p>Mijn doel is om jouw natuurlijke schoonheid te benadrukken met behandelingen die werken met je eigen wimpers en wenkbrauwen.</p>
      <p>Ik kijk ernaar uit om je binnenkort te mogen verwelkomen. ✨</p>
      <p class="about__sig">Seyma Köse</p>
    </div>
  </div>
</section>`;

const treatments = `<section class="section treat" id="behandelingen" aria-labelledby="tr-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Behandelingen &amp; prijzen</p><h2 class="title" id="tr-h">Alles <em>overzichtelijk</em> op een rij</h2>
      <p class="lead">Kies je behandeling, zie meteen wat hij kost en hoe lang hij duurt, en boek hem met één tik.</p></div>
    <div class="cats">${CATS.map((c, i) => `<article class="cat reveal" style="--i:${i}" data-tilt>
      <div class="cat__img${c.img ? '' : ' cat__img--art'}">${c.img ? `<img src="${img(c.img)}" alt="${c.alt}" ${wh(c.img)} loading="lazy">` : `<span class="cat__art" aria-hidden="true">${I.leaf}</span>`}<span class="cat__ico">${CAT_ICON[c.c]}</span></div>
      <div class="cat__body"><p class="cat__tag">${c.tag}</p><h3 class="cat__h">${c.h}</h3><p class="cat__t">${c.t}</p>
        <ul class="plist">${ITEMS.filter((it) => it.cat === c.c).map((it) => `<li><span><b>${it.n}</b><small>± ${it.m} min</small></span><em>${eur(it.p)}<sup>*</sup></em><button type="button" class="btn btn--gold btn--xs" data-pick="${it.id}" aria-label="Boek ${it.n}">${I.cal}<span>Boek</span></button></li>`).join('')}</ul>
      </div></article>`).join('')}</div>
    <p class="star-note reveal"><sup>*</sup> Voorbeeldprijzen en -duur in dit concept. Seyma vult haar eigen prijzen in voordat de site live gaat.</p>
  </div>
</section>`;

const results = `<section class="section results" id="resultaten" aria-labelledby="rs-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Resultaten</p><h2 class="title" id="rs-h">Natuurlijk, <em>maar dan op z’n mooist</em></h2>
      <p class="lead">Werk van Seyma, van Instagram. Filter op behandeling.</p></div>
    <div class="filters js-only" role="group" aria-label="Filter resultaten">${[['all', 'Alles'], ['lash', 'Korean lash lift'], ['brow', 'Brow lamination'], ['mu', 'Make-up']].map(([f, l], i) => `<button type="button" class="fbtn" aria-pressed="${!i}" data-filter="${f}">${l}</button>`).join('')}</div>
    <ul class="gal">${RESULTS.map(([n, f, t], i) => `<li class="gal__i reveal" data-f="${f}" style="--i:${i % 4}"><figure><img src="${img(n)}" alt="${t}" ${wh(n)} loading="lazy"><figcaption>${t}</figcaption></figure></li>`).join('')}</ul>
    <p class="more"><a class="btn btn--line" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op @${site.instagram}</span></a></p>
  </div>
</section>`;

const reviews = `<section class="section reviews" id="reviews" aria-labelledby="rv-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Reviews</p><h2 class="title" id="rv-h">Wat klanten <em>zeggen</em></h2>
      <p class="lead">In dit concept staan hier nog voorbeeldkaarten. De echte reviews uit de highlight “Reviews” komen op deze plek.</p></div>
    <div class="revs">${REVIEWS.map(([tag, t, q], i) => `<figure class="rev reveal" style="--i:${i}"><span class="rev__tag">${tag}</span><div class="rev__stars" aria-hidden="true">${I.star.repeat(5)}</div><blockquote>${q}</blockquote><figcaption>${t}</figcaption></figure>`).join('')}</div>
    <p class="more"><a class="btn btn--line" href="${ig}" target="_blank" rel="noopener">${I.heart}<span>Reviews op Instagram</span></a></p>
  </div>
</section>`;

const care = `<section class="section care" id="nazorg" aria-labelledby="nz-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Nazorg</p><h2 class="title" id="nz-h">After care <em>tips</em></h2>
      <p class="lead">Zo blijft het resultaat het mooist. Vul in wanneer je behandeling was en zie tot wanneer je de 24-uursregels aanhoudt.</p></div>
    <div class="care__grid">
      ${careCard('brow')}
      ${careCard('lash')}
    </div>
    <div class="timer reveal js-only" data-timer>
      <p class="timer__h">${I.clock}<b>Wanneer mag het weer?</b></p>
      <label class="sub"><span>Mijn behandeling was op</span><input type="datetime-local" data-timer-in></label>
      <p class="timer__out" data-timer-out aria-live="polite">Vul de datum en tijd van je behandeling in.</p>
    </div>
  </div>
</section>`;

const book = `<section class="section book" id="boeken" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">${I.cal}Afspraak</p><h2 class="title" id="bk-h">Boek direct, <em>zonder te DM’en</em></h2>
      <p class="lead">Kies je behandeling en locatie, zie de vrije tijden en je afspraak staat meteen vast. Je krijgt je nazorgtips er direct bij.</p></div>
    <p class="nojs-only fine">Online boeken werkt met JavaScript. Je kunt ook een <a href="${dm}">DM sturen op Instagram</a>.</p>
    <div class="book__grid" data-bookwrap>
      <form class="bform" id="bf" novalidate data-book>
        <fieldset class="field"><legend><span class="step">1</span>Behandeling</legend>
          <div class="opts">${ITEMS.map((it) => `<label class="opt"><input type="checkbox" name="t" value="${it.id}"><span><b>${it.n}</b><small>${it.d} · ± ${it.m} min</small><em>${eur(it.p)}</em></span></label>`).join('')}</div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">2</span>Locatie</legend>
          <div class="places">${PLACES.map(([v, n, s], i) => `<label class="place"><input type="radio" name="place" value="${v}"${i ? '' : ' checked'}><span>${I.pin}<b>${n}</b>${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}</div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">3</span>Dag en tijd</legend>
          <div class="days" data-days role="radiogroup" aria-label="Kies een dag"></div>
          <div class="days__nav"><button type="button" class="round" data-wk="-1" aria-label="Vorige week">${I.arrowL}</button><span data-wk-l aria-live="polite"></span><button type="button" class="round" data-wk="1" aria-label="Volgende week">${I.arrow}</button></div>
          <div class="slots" data-slots role="radiogroup" aria-label="Kies een tijd"></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">4</span>Jouw gegevens</legend>
          <div class="row"><label class="sub"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="sub"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
          <div class="row"><label class="sub"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label><label class="sub"><span>Opmerking <small>(optioneel)</small></span><input name="note" placeholder="bijv. make-up voor een bruiloft, of gevoelige huid"></label></div>
        </fieldset>
      </form>
      <aside class="side" aria-label="Je afspraak">
        <div class="appt" data-tilt>
          <div class="appt__top"><img src="${img('logo')}" alt="" width="56" height="56"><span>Afspraak</span></div>
          <ul class="appt__list" data-a-list><li class="appt__empty">Kies een behandeling</li></ul>
          <div class="appt__when"><div><span>Datum</span><b data-a-date>–</b></div><div><span>Tijd</span><b data-a-time>–</b></div><div><span>Duur</span><b data-a-dur>–</b></div></div>
          <p class="appt__tot"><span>Totaal</span><b data-total>€0</b></p>
          <p class="appt__place">${I.pin}<span data-a-place>Enschede</span></p>
        </div>
        <button class="btn btn--gold btn--full" type="submit" form="bf" data-send>${I.check}<span>Bevestig mijn afspraak</span></button>
        <p class="err" data-error role="alert"></p>
        <p class="fine">Verplaatsen of annuleren doe je vanuit je bevestiging. Prijzen en tijden zijn voorbeelden in dit concept.</p>
      </aside>
    </div>
    <div class="done" data-done hidden tabindex="-1">
      <div class="done__seal">${coin(6, 'coin--seal')}</div><p class="eyebrow">Afspraak bevestigd</p>
      <h3 class="title done__h">Tot snel, <em data-d-name></em></h3><p>Afspraaknummer <b data-d-ref></b></p>
      <dl class="done__sum" data-d-sum></dl>
      <div class="done__care" data-d-care hidden><p class="done__careh">${I.leaf}Jouw nazorg</p><ul data-d-care-l></ul></div>
      <p class="fine">Je krijgt een bevestiging per e-mail met het exacte adres, en de dag ervoor een herinnering.</p>
      <div class="done__btns"><button type="button" class="btn btn--gold btn--sm" data-ics>${I.cal}<span>Zet in mijn agenda</span></button><button type="button" class="btn btn--line btn--sm" data-move>Verplaatsen</button><button type="button" class="btn btn--line btn--sm" data-cancel>Annuleren</button><button type="button" class="btn btn--line btn--sm" data-again>Nog een afspraak</button></div>
    </div>
    <details class="backstage reveal" data-backstage><summary>${I.spark}Kijkje achter de schermen: zo ziet Seyma de agenda</summary>
      <div class="backstage__in"><p class="fine">Nieuwe afspraken komen hier binnen met behandeling, locatie en contactgegevens. In dit concept blijven ze in je eigen browser.</p><ul class="inbox" data-inbox><li class="inbox__empty">Nog geen afspraken.</li></ul></div></details>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${coin(6, 'coin--sm')}
  <p class="foot__tag">Natural Beauty Specialist</p>
  <nav aria-label="Contact"><a href="#boeken">${I.cal}Boek je afspraak</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a><a href="#nazorg">${I.leaf}Nazorg</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} SK Beauty Studio · Seyma Köse · ${site.street}, ${site.city} · Enschede · Haaksbergen · Gronau · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { hours: HOURS, places: Object.fromEntries(PLACES.map(([v, n, s]) => [v, s ? `${n}, ${s}` : n])), items: Object.fromEntries(ITEMS.map((i) => [i.id, { n: i.n, p: i.p, m: i.m, care: i.care || null }])), care: Object.fromEntries(Object.entries(CARE).map(([k, c]) => [k, c.tips.map((t) => t[1])])) };
const index = `${head('SK Beauty Studio · Make-up, Korean lash lift en brow lamination in Enschede', 'SK Beauty Studio van Seyma Köse: make-up, Korean lash lift, brow lamination, brow styling en full face waxing in Enschede, Haaksbergen en Gronau. Bekijk prijzen, resultaten en nazorg en boek direct online.')}
<body>
${nav}
<main id="main">
${hero}
${about}
${treatments}
${results}
${reviews}
${care}
${book}
</main>
${footer}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="sk-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · SK Beauty Studio', 'Deze pagina bestaat niet.')}<body><main class="lost"><img src="${img('logo')}" alt="SK Beauty Studio logo" width="200" height="200"><h1 class="title">Deze pagina <em>bestaat niet</em></h1><a class="btn btn--gold" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
