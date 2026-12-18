// Bouwt ./public voor Cana.Moments. Gebruik: npm run build
// Bron: Instagram @cana.moments (bio, grid, highlights BAPTISM, LOVE, PHOTOBOOTH, DECOR), zie bron/.
// CONCEPT: er staan geen prijzen in de bron -> price: null toont "prijs volgt". Vul een getal in (bijv. price: 295) en het staat overal.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = { instagram: 'cana.moments', wa: '31616123344', full: ['2026-12-19', '2026-12-26', '2027-01-09', '2027-02-13'], option: ['2026-12-20', '2027-01-16', '2027-01-30'] };
const OCC = [
  { id: 'doop', n: 'Doop', en: 'Baptism', img: 'arch-floral-baptism', thumbs: ['baptism-gown', 'arch-blue-floral', 'baptism-church'],
    s: 'Van de kerk tot het feest: een stijlvolle, rustige setting voor de doop van je kindje.',
    inc: ['Boog met bloemenzuil en gouden kruis', 'Rek voor de doopjurk met ballonnen', 'Witte zuilen met kaarsen', 'Welkomstbord met naam en datum', 'Styling in de kerk én op de feestlocatie'] },
  { id: 'verjaardag', n: 'Verjaardag', en: 'Birthday', img: 'arch-balloon-pink', thumbs: ['hello-30', 'mirror-wall', 'champagne-wall'],
    s: 'Van sweet 18 tot "Hello 30": ballonnen, bogen en een fotomoment waar iedereen voor wil poseren.',
    inc: ['Boog of panelen met naam en leeftijd', 'Ballonslingers in jouw kleuren', 'Spiegel- of LED-fotomoment', 'Champagne- en cocktailwand', 'Photobooth met eigen startscherm'] },
  { id: 'baby', n: 'Baby & babyshower', en: 'Baby', img: 'teddy-balloons', thumbs: ['arch-winnie', 'balloons-yellow-blue', 'garland-peach'],
    s: 'Zachte kleuren, een teddy in een luchtballon en bogen vol ballonnen om je kleintje te vieren.',
    inc: ['Teddy-luchtballon met mand en strik', 'Boog met thema, zoals Winnie the Pooh', 'Ballonnen in pastel of jouw kleuren', 'Zuilen, bloemen en kaarsen', 'Dessert- en hapjestafel'] },
  { id: 'love', n: 'Love & feest', en: 'Love', img: 'table-setting', thumbs: ['flowers-candles', 'butterfly-wall', 'catering-stand'],
    s: 'Gedekte tafels met gouden onderborden, kaarsen en bloemen. Voor verlovingen, jubilea en elk diner dat bijzonder moet voelen.',
    inc: ['Tafelstyling met gouden onderborden', 'Hoge kaarsen en bloemen in glas', 'Bloemenwand, bijvoorbeeld met vlinders', 'Welkomstbord of spiegel', 'Boutique catering op witte zuilen'] },
];
// Verhuur en diensten zoals ze in het werk te zien zijn. price: null tot Cana.Moments de prijzen aanlevert.
const CATS = [['decor', 'Decor & backdrops'], ['borden', 'Borden & spiegels'], ['booth', 'Photobooth'], ['tafel', 'Tafel & sfeer'], ['catering', 'Boutique catering']];
const RENT = [
  { id: 'boog', cat: 'decor', n: 'Boogbackdrop (enkel of 3D-gelaagd)', img: 'arch-peach-wide', price: null, unit: 'per event', s: 'Ivoorwitte bogen, ook in drie lagen, met plateau. Basis voor bijna elke setting.' },
  { id: 'bloemenzuil', cat: 'decor', n: 'Bloemenzuil of -boog', img: 'arch-flowers-pink', price: null, unit: 'per event', s: 'Zijden bloemen in roze, blauw, wit of lila, langs de boog of als losse zuil.' },
  { id: 'ballonnen', cat: 'decor', n: 'Ballonslinger organic', img: 'balloons-peach', price: null, unit: 'per slinger', s: 'Organische slingers in jouw kleuren, met parelmoer, chroom of extra bloemen.' },
  { id: 'teddy', cat: 'decor', n: 'Teddy-luchtballon', img: 'teddy-balloons', price: null, unit: 'per event', s: 'Teddybeer in een rieten mand onder een wolk ballonnen.' },
  { id: 'bloemenwand', cat: 'decor', n: 'Bloemen- of vlinderwand', img: 'butterfly-wall', price: null, unit: 'per event', s: 'Volle wand van zijden bloemen, ook met vlinders, als fotomoment.' },
  { id: 'welkom', cat: 'borden', n: 'Welkomstbord in boogvorm', img: 'arch-floral-baptism', price: null, unit: 'incl. naam en datum', s: 'Boogbord of spiegel met "Welcome" en jullie namen, de datum en de gelegenheid.' },
  { id: 'spiegel', cat: 'borden', n: 'LED-spiegel met tekst', img: 'mirror-wall', price: null, unit: 'per event', s: 'Grote spiegel met verlichte rand en persoonlijke tekst.' },
  { id: 'seating', cat: 'borden', n: 'Seating chart / tafelindeling', img: 'table-outdoor', price: null, unit: 'per bord', s: 'Bord op ezel met de tafelindeling in dezelfde stijl als je welkomstbord.' },
  { id: 'paneel', cat: 'borden', n: 'Panelen met naam of leeftijd', img: 'hello-30', price: null, unit: 'per set', s: 'Witte panelen met belettering, zoals "Hello 30" of een naam in script.' },
  { id: 'photobooth', cat: 'booth', n: 'CANA photobooth', img: 'booth-white', price: null, unit: 'per avond', s: 'Photobooth met ringlight, eigen startscherm en direct geprinte strips met jouw ontwerp.' },
  { id: 'onderborden', cat: 'tafel', n: 'Gouden onderborden', img: 'table-setting', price: null, unit: 'per stuk', s: 'Goudkleurige onderborden voor een gedekte tafel.' },
  { id: 'kaarsen', cat: 'tafel', n: 'Kandelaars, kaarsen en glazen vazen', img: 'flowers-candles', price: null, unit: 'per tafel', s: 'Hoge glazen cilinders, (led)kaarsen en bloemen.' },
  { id: 'zuilen', cat: 'tafel', n: 'Witte zuilen en sokkels', img: 'baptism-gown', price: null, unit: 'per set', s: 'Ronde en vierkante zuilen voor bloemen, kaarsen, taart of hapjes.' },
  { id: 'drankwand', cat: 'tafel', n: 'Champagne- en cocktailwand', img: 'champagne-wall', price: null, unit: 'per event', s: 'Wand met planken vol glazen: champagne, mocktails en blue lagoons.' },
  { id: 'desserts', cat: 'catering', n: 'Dessertcups en zoete tafel', img: 'dessert-cups', price: null, unit: 'per persoon', s: 'Tiramisu, chocolademousse met aardbei, cheesecake en fruit op witte zuilen.' },
  { id: 'hapjes', cat: 'catering', n: 'Hapjes en mini-burgers', img: 'canapes', price: null, unit: 'per persoon', s: 'Mini-burgers, wraps, canapés en hartige bites.' },
  { id: 'fruit', cat: 'catering', n: 'Fruitpresentatie', img: 'catering-fruit', price: null, unit: 'per persoon', s: 'Vers fruit en fruitspiesjes als blikvanger.' },
];
const COLORS = [['wit', 'Wit & ivoor', '#f4efe6'], ['roze', 'Roze', '#eeb9c4'], ['blauw', 'Lichtblauw', '#a9c8e6'], ['peach', 'Peach', '#f1c3a1'], ['lila', 'Lila', '#c9b6dd'], ['zwart', 'Zwart & goud', '#1a1a1a']];
const GALLERY = ['arch-blue-floral', 'hello-30', 'catering-cm', 'arch-winnie', 'champagne-wall', 'baptism-church', 'flowers-lilac', 'dessert-table', 'arch-peach-cross', 'balloons-black', 'garland-peach', 'candles-wraps'];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const price = (p) => (p == null ? '<span class="price price--tbd">prijs volgt</span>' : `<span class="price">€${p}</span>`);
const ig = `https://www.instagram.com/${site.instagram}/`;
const wa = `https://wa.me/${site.wa}`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  wa: S(`<path d="M4 20l1.2-4A8 8 0 1 1 8 18.8Z" ${st}/><path d="M9 9.5c.3 2 2 3.8 4.4 4.6l1.2-1.2 1.9.9c-.2 1.1-1 1.7-2 1.7C11 15.5 8.4 13 8.4 10.5c0-1 .6-1.8 1.7-2l.9 1.9Z" fill="currentColor"/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  plus: S(`<path d="M12 5v14M5 12h14" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
  list: S(`<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" ${st}/>`),
};
const wordmark = (cls = '') => `<span class="wm ${cls}"><span class="wm__c">CANA</span><span class="wm__m">Moments</span></span>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0d0d0e">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top">${wordmark()}</a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#gelegenheden">Gelegenheden</a><a href="#photobooth">Photobooth</a><a href="#verhuur">Verhuur & prijzen</a><a href="#werk">Werk</a></nav>
    <a class="btn btn--light btn--sm" href="#datum">${I.cal}<span>Check je datum</span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" data-hero aria-labelledby="hero-h">
  <div class="hero__stage" aria-hidden="true">
    <div class="arches" data-arches>${[0, 1, 2, 3, 4].map((i) => `<span class="arch" style="--i:${i}"></span>`).join('')}<figure class="arch__img"><img src="${img('arch-blue-floral')}" alt="" width="640" height="723"></figure></div>
    <figure class="float f1" data-depth="90"><img src="${img('arch-floral-baptism')}" alt="" width="640" height="723"></figure>
    <figure class="float f2" data-depth="140"><img src="${img('dessert-cups')}" alt="" width="640" height="723"></figure>
    <figure class="float f3" data-depth="60"><img src="${img('booth-party')}" alt="" width="720" height="935"></figure>
    <div class="sparks">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--s:${2 + (i % 3)}px;--t:${9 + (i * 7) % 11}s;--dl:-${(i * 13) % 17}s"></i>`).join('')}</div>
  </div>
  <div class="wrap hero__copy">
    <h1 class="hero__h" id="hero-h"><span class="hero__logo" data-emboss>${Array.from({ length: 10 }, (_, i) => `<span class="emb" style="--z:${i}" aria-hidden="true">CANA</span>`).join('')}<span class="emb emb--top">CANA</span></span><span class="hero__m">Moments</span></h1>
    <p class="hero__tag">From water to wine, from moments to memories</p>
    <p class="hero__lead">Decor, photobooth en boutique catering voor dopen, verjaardagen, babyshowers en elk moment dat je wilt onthouden. Kijk direct of je datum vrij is en vraag meteen aan.</p>
    <div class="hero__cta"><a class="btn btn--light" href="#datum">${I.cal}<span>Is mijn datum vrij?</span></a><a class="btn btn--ghost" href="#gelegenheden"><span>Bekijk de styling</span>${I.arrow}</a></div>
  </div>
  <ul class="hero__chips wrap" aria-label="Diensten"><li>Decor</li><li>Photobooth</li><li>Baptisms</li><li>Birthdays & more</li><li>Boutique catering</li></ul>
</section>`;

const occasions = `<section class="section oc" id="gelegenheden" aria-labelledby="oc-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Styling per gelegenheid</p><h2 class="title" id="oc-h">Elk moment, <em>zijn eigen sfeer.</em></h2>
    <p class="lead">Kies je gelegenheid en zie wat Cana.Moments daarvoor neerzet, van de boog tot de dessertcups.</p></div>
    <div class="tabs" role="tablist" aria-label="Gelegenheid">${OCC.map((o, i) => `<button role="tab" type="button" id="tab-${o.id}" aria-controls="pane-${o.id}" aria-selected="${i ? 'false' : 'true'}" data-otab="${o.id}"><span>${o.en}</span>${o.n}</button>`).join('')}</div>
    ${OCC.map((o, i) => `<div class="pane" id="pane-${o.id}" role="tabpanel" aria-labelledby="tab-${o.id}" data-pane="${o.id}"${i ? ' data-off' : ''}>
      <div class="pane__vis">
        <div class="stack" data-tilt>${[0, 1, 2].map((k) => `<span class="stack__a" style="--k:${k}"></span>`).join('')}<figure class="stack__img"><img src="${img(o.img)}" alt="${o.n}-styling door Cana.Moments" width="640" height="723" loading="lazy"></figure></div>
        <ul class="thumbs">${o.thumbs.map((t) => `<li><img src="${img(t)}" alt="" width="640" height="723" loading="lazy"></li>`).join('')}</ul>
      </div>
      <div class="pane__copy">
        <p class="pane__en">${o.en}</p><h3>${o.n}</h3><p class="lead">${o.s}</p>
        <p class="grp">Vaak gekozen</p>
        <ul class="incl">${o.inc.map((x) => `<li>${I.check}<span>${x}</span></li>`).join('')}</ul>
        <a class="btn btn--dark" href="#datum" data-occ="${o.id}">${I.cal}<span>Check je datum voor een ${o.n.toLowerCase()}</span></a>
      </div>
    </div>`).join('')}
  </div>
</section>`;

const booth = `<section class="section pb" id="photobooth" aria-labelledby="pb-h">
  <div class="wrap pb__grid">
    <div class="pb__stage" data-booth-stage>
      <div class="booth" data-booth aria-hidden="true">
        <div class="booth__body">
          <span class="booth__side"></span><span class="booth__top"></span>
          <div class="booth__front"><span class="booth__ring"></span><div class="booth__screen"><p class="booth__name" data-b-name>Julina's</p><p class="booth__occ" data-b-occ>18th birthday</p><p class="booth__tap">Tik om te starten</p></div></div>
        </div>
        <span class="booth__pole"></span><span class="booth__foot"></span>
      </div>
      <div class="strip" data-strip aria-hidden="true"><span></span><span></span><span></span><p data-s-name>Julina's</p><small>CANA moments</small></div>
    </div>
    <div class="pb__copy">
      <p class="eyebrow eyebrow--l">Photobooth</p><h2 class="title title--l" id="pb-h">Your moments <em>deserve more.</em></h2>
      <p class="lead lead--l">De CANA photobooth met ringlight en een verlichte rand in jouw kleur. Gasten maken hun foto's en krijgen direct een strip mee, met een ontwerp dat bij jullie feest past.</p>
      <form class="pb__try" data-booth-form>
        <p class="grp grp--l">Probeer je eigen startscherm</p>
        <div class="row"><label class="field field--d"><span>Naam</span><input name="bname" value="Julina's" maxlength="22"></label><label class="field field--d"><span>Gelegenheid</span><input name="bocc" value="18th birthday" maxlength="26"></label></div>
        <fieldset class="field field--d"><legend>Kleur van de rand</legend><div class="leds">${[['#c06bff', 'Lila'], ['#7ab8ff', 'Blauw'], ['#ffffff', 'Wit'], ['#ff7fb0', 'Roze'], ['#e7c27d', 'Goud']].map(([c, n], i) => `<label class="led" style="--led:${c}"><input type="radio" name="led" value="${c}"${i ? '' : ' checked'}><span><i></i>${n}</span></label>`).join('')}</div></fieldset>
      </form>
      <ul class="pb__list"><li>${I.check}Eigen startscherm met naam en gelegenheid</li><li>${I.check}Direct geprinte strips met jullie ontwerp</li><li>${I.check}Verlichte rand in de kleur van je feest</li></ul>
      <button type="button" class="btn btn--light" data-add="photobooth">${I.plus}<span>Zet de photobooth op mijn aanvraag</span></button>
    </div>
  </div>
</section>`;

const rent = `<section class="section rt" id="verhuur" aria-labelledby="rt-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Verhuur & prijzen</p><h2 class="title" id="rt-h">Alles wat je huurt, <em>op een rij.</em></h2>
    <p class="lead">Decor, welkomstborden, seating charts, de photobooth en boutique catering, met prijs per stuk of per event. Zet wat je wilt op je aanvraag en je ziet direct je overzicht.</p></div>
    <div class="tabs tabs--sm" role="tablist" aria-label="Soort verhuur"><button role="tab" type="button" aria-selected="true" data-rtab="all">Alles</button>${CATS.map(([v, n]) => `<button role="tab" type="button" aria-selected="false" data-rtab="${v}">${n}</button>`).join('')}</div>
    <div class="rts">${RENT.map((r, i) => `<article class="rti reveal" data-cat="${r.cat}" style="--d:${i % 3}">
      <figure><img src="${img(r.img)}" alt="${esc(r.n)}" width="640" height="723" loading="lazy"></figure>
      <div class="rti__b"><div class="rti__top"><h3>${r.n}</h3>${price(r.price)}</div><p>${r.s}</p><p class="rti__u">${r.unit}</p>
      <button type="button" class="add" data-add="${r.id}" aria-pressed="false">${I.plus}<span>Op mijn aanvraag</span></button></div>
    </article>`).join('')}</div>
  </div>
</section>`;

const work = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow eyebrow--l">Werk</p><h2 class="title title--l" id="wk-h">Moments <em>to memories.</em></h2></div>
    <ul class="wks">${GALLERY.map((g, i) => `<li class="reveal" style="--d:${i % 4}"><figure data-tilt><img src="${img(g)}" alt="Styling door Cana.Moments" width="640" height="723" loading="lazy"></figure></li>`).join('')}</ul>
    <p class="center"><a class="btn btn--ghost" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op @${site.instagram}</span></a></p>
  </div>
</section>`;

const date = `<section class="section dt" id="datum" aria-labelledby="dt-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Datum & aanvraag</p><h2 class="title" id="dt-h">Is je datum vrij? <em>Kijk het direct.</em></h2>
    <p class="lead">Kies je datum in de kalender en je ziet meteen of hij vrij is. Vraag daarna in één keer aan, zonder eerst te DM'en. Je datum staat dan 48 uur voor je in optie.</p></div>
    <div class="dt__grid">
      <div class="dt__cal">
        <div class="cal" data-cal>
          <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
          <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => `<span>${x}</span>`).join('')}</div>
          <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een datum"><p class="fine">De kalender laadt met JavaScript. Vul hieronder je datum in.</p></div>
          <ul class="cal__lg" aria-hidden="true"><li><i class="lg lg--free"></i>Vrij</li><li><i class="lg lg--opt"></i>In optie</li><li><i class="lg lg--full"></i>Volgeboekt</li></ul>
        </div>
        <div class="status" data-status aria-live="polite"><p class="status__k">Jouw datum</p><p class="status__d" data-st-date>Nog geen datum gekozen</p><p class="status__t" data-st-text>Kies een dag in de kalender.</p></div>
        <p class="cal__ex">Concept: de beschikbaarheid is een voorbeeld. Aanvragen in deze demo blijven alleen in jouw browser.</p>
      </div>
      <form class="rq" data-request novalidate>
        <fieldset class="field"><legend>Gelegenheid</legend><div class="chips">${OCC.map((o, i) => `<label class="chip"><input type="radio" name="occ" value="${o.id}" required${i ? '' : ' checked'}><span>${o.n}</span></label>`).join('')}<label class="chip"><input type="radio" name="occ" value="anders"><span>Iets anders</span></label></div></fieldset>
        <div class="row"><label class="field"><span>Datum</span><input name="date" type="date" required data-date-input></label><label class="field"><span>Aantal gasten</span><input name="guests" type="number" min="1" max="1000" inputmode="numeric" placeholder="bijv. 80"></label></div>
        <div class="row"><label class="field"><span>Plaats</span><input name="place" autocomplete="address-level2" required placeholder="bijv. Enschede"></label><label class="field"><span>Locatie <small>(zaal, kerk, thuis)</small></span><input name="venue" placeholder="bijv. kerk + feestzaal"></label></div>
        <fieldset class="field"><legend>Wat wil je huren? <small>(tik aan of uit)</small></legend><div class="chips" data-wish>${RENT.map((r) => `<label class="chip chip--sm"><input type="checkbox" name="items" value="${r.id}"><span>${r.n}</span></label>`).join('')}</div></fieldset>
        <fieldset class="field"><legend>Kleurwens</legend><div class="sws">${COLORS.map(([v, n, c], i) => `<label class="sw" style="--sw:${c}"><input type="radio" name="color" value="${v}"${i ? '' : ' checked'}><span><i></i>${n}</span></label>`).join('')}</div></fieldset>
        <label class="field"><span>Namen of tekst voor borden <small>(optioneel)</small></span><input name="text" placeholder="bijv. Welcome to the christening of ..."></label>
        <div class="row"><label class="field"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="field"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
        <label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label>
        <p class="error" data-error role="alert"></p>
        <button class="btn btn--dark btn--wide" type="submit">${I.spark}<span>Vraag direct aan</span></button>
        <p class="fine">Je aanvraag staat direct in de agenda van Cana.Moments. Je krijgt een voorstel met prijs op maat, en je datum blijft 48 uur in optie.</p>
      </form>
      <div class="done" data-done hidden tabindex="-1" aria-live="polite">
        <div class="done__seal" aria-hidden="true">${I.check}</div>
        <p class="eyebrow">Aanvraag ontvangen</p>
        <h3 class="done__h">Dank je, <span data-d-name></span>.</h3>
        <p class="done__ref">Aanvraagnummer <b data-d-ref></b></p>
        <dl class="sum" data-d-sum></dl>
        <p class="fine">Je datum staat tot <b data-d-until></b> in optie. Cana.Moments stuurt je een voorstel met prijzen.</p>
        <div class="done__act"><button type="button" class="btn btn--line" data-again><span>Nieuwe aanvraag</span></button></div>
      </div>
    </div>
    <details class="backstage reveal" data-backstage><summary>${I.spark}<span>Kijkje achter de schermen: zo komt een aanvraag binnen bij Cana.Moments</span></summary>
      <div class="backstage__in"><p class="fine">In de live-versie zie je hier elke aanvraag met datum, gelegenheid, locatie, gekozen verhuur en kleurwens. Met één klik zet je de datum vast of stuur je je voorstel.</p><ul class="inbox" data-inbox><li class="inbox__empty">Nog geen aanvragen in deze demo. Doe er hierboven een.</li></ul></div>
    </details>
  </div>
</section>`;

const wishbar = `<a class="wish" href="#datum" data-wishbar hidden><span class="wish__n" data-wish-n>0</span><span>Op je aanvraag</span>${I.arrow}</a>`;
const footer = `<footer class="foot"><div class="wrap foot__in"><img src="${img('logo')}" alt="Cana.Moments logo" width="120" height="120">
  <p class="foot__tag">From water to wine, from moments to memories</p>
  <p class="foot__s">Decor · Photobooth · Baptisms · Birthdays & more · Nederland</p>
  <nav aria-label="Footer"><a href="#gelegenheden">Gelegenheden</a><a href="#verhuur">Verhuur & prijzen</a><a href="#datum">Datum checken</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a><a href="${wa}" target="_blank" rel="noopener">${I.wa}WhatsApp</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Cana.Moments · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { occ: Object.fromEntries([...OCC.map((o) => [o.id, o.n]), ['anders', 'Iets anders']]), items: Object.fromEntries(RENT.map((r) => [r.id, { n: r.n, p: r.price, unit: r.unit }])), colors: Object.fromEntries(COLORS.map(([v, n]) => [v, n])), full: site.full, option: site.option };
const index = `${head('Cana.Moments · Decor, photobooth & boutique catering', 'Cana.Moments: styling voor dopen, verjaardagen, babyshowers en feesten. Verhuur van bogen, ballonnen, welkomstborden, seating charts en photobooth. Check direct of je datum vrij is.')}
<body>
${nav}
<main id="main">
${hero}
${occasions}
${booth}
${rent}
${work}
${date}
</main>
${footer}
${wishbar}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="cana-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · Cana.Moments', 'Deze pagina bestaat niet.')}<body class="lost-b"><main class="lost">${wordmark('wm--lg')}<h1 class="title title--l">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--light" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
