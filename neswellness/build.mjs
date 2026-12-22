// Bouwt ./public voor Nes Wellness. Gebruik: npm run build
// Bron: Instagram @neswellness1 (bio, grid, highlights "treatments" en "pricelist"), zie bron/.
// Prijzen en behandelteksten staan letterlijk zoals in de highlights.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = { instagram: 'neswellness1', place: 'Enschede-Zuid' };
// VOORBEELD: openingstijden en de duur van niet-massages staan niet in de bron.
const HOURS = { 1: ['13:00', '21:00'], 2: ['09:00', '21:00'], 3: ['09:00', '17:00'], 4: ['09:00', '21:00'], 5: ['09:00', '17:00'], 6: ['09:00', '15:00'] }; // 0 = zondag

// cat: m = massage, b = beauty, h = harsen, c = combideal. parts = waaruit een combi bestaat.
const ITEMS = [
  { id: 'm-ont60', cat: 'm', n: 'Ontspanning massage 60 min', z: 'gehele lichaam', p: 70, m: 60 },
  { id: 'm-ont30', cat: 'm', n: 'Ontspanning massage 30 min', z: 'achterkant benen, rug, schouders & nek', p: 40, m: 30 },
  { id: 'm-anti30', cat: 'm', n: 'Anti stress massage 30 min', z: 'rug, schouders, nek & decolleté', p: 45, m: 30 },
  { id: 'm-strong60', cat: 'm', n: 'Strongflow massage 60 min', z: 'stevig gehele lichaam', p: 75, m: 60 },
  { id: 'm-strong30', cat: 'm', n: 'Strongflow massage 30 min', z: 'stevig gehele achterlichaam', p: 45, m: 30 },
  { id: 'h-brow', cat: 'h', n: 'Wenkbrauwen', p: 10, m: 15 },
  { id: 'h-lip', cat: 'h', n: 'Bovenlip', p: 7.5, m: 10 },
  { id: 'h-kin', cat: 'h', n: 'Kin', p: 7.5, m: 10 },
  { id: 'h-kinlip', cat: 'h', n: 'Kin + bovenlip', p: 10, m: 15, parts: ['h-kin', 'h-lip'] },
  { id: 'h-wang', cat: 'h', n: 'Wangen', p: 7.5, m: 10 },
  { id: 'h-hals', cat: 'h', n: 'Hals', p: 7.5, m: 10 },
  { id: 'h-oksel', cat: 'h', n: 'Oksels', p: 10, m: 15 },
  { id: 'h-armen', cat: 'h', n: 'Gehele armen', p: 15, m: 25 },
  { id: 'h-boven', cat: 'h', n: 'Bovenbenen', p: 18, m: 25 },
  { id: 'h-onder', cat: 'h', n: 'Onderbenen', p: 15, m: 25 },
  { id: 'h-benen', cat: 'h', n: 'Gehele benen', p: 30, m: 45, parts: ['h-boven', 'h-onder'] },
  { id: 'b-tbrow', cat: 'b', n: 'Wenkbrauwen verven', p: 12.5, m: 15 },
  { id: 'b-tlash', cat: 'b', n: 'Wimpers verven', p: 10, m: 15 },
  { id: 'b-tboth', cat: 'b', n: 'Wenkbrauwen + wimpers verven', p: 20, m: 25, parts: ['b-tbrow', 'b-tlash'] },
  { id: 'b-epil', cat: 'b', n: 'Epileren', p: 10, m: 15 },
  { id: 'b-lift', cat: 'b', n: 'Lashlift', p: 35, m: 60 },
  { id: 'b-lifttint', cat: 'b', n: 'Lashlift incl. verven', p: 40, m: 70, parts: ['b-lift', 'b-tlash'] },
  { id: 'b-lam', cat: 'b', n: 'Brow lamination', p: 35, m: 45 },
  { id: 'b-lamtint', cat: 'b', n: 'Brow lamination + verven', p: 40, m: 55, parts: ['b-lam', 'b-tbrow'] },
  { id: 'c-browperf', cat: 'c', n: 'Brow Perfection', d: 'Brow lamination + verven + epileren', p: 45, m: 65, parts: ['b-lamtint', 'b-epil'], icon: 'lotus' },
  { id: 'c-deluxe', cat: 'c', n: 'Lash & Brow Deluxe', d: 'Lashlift incl. verven + brow lamination + verven + epileren', p: 80, m: 130, parts: ['b-lifttint', 'b-lamtint', 'b-epil'], icon: 'lash' },
  { id: 'c-legs', cat: 'c', n: 'Smooth Legs', d: 'Gehele benen harsen + oksels', p: 37.5, m: 55, parts: ['h-benen', 'h-oksel'], icon: 'leg' },
  { id: 'c-arms', cat: 'c', n: 'Smooth Arms', d: 'Gehele armen harsen + oksels', p: 22.5, m: 35, parts: ['h-armen', 'h-oksel'], icon: 'arm' },
  { id: 'c-total', cat: 'c', n: 'Total Smooth', d: 'Gehele armen + benen + oksels', p: 50, m: 80, parts: ['h-armen', 'h-benen', 'h-oksel'], icon: 'body' },
];
const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
const atoms = (id) => (byId[id].parts ? byId[id].parts.flatMap(atoms) : [id]);
const loose = (id) => byId[id].parts.reduce((a, x) => a + byId[x].p, 0); // losse prijs volgens haar eigen prijslijst

// letterlijk uit de highlight "treatments"
const MASSAGE_TXT = {
  'm-ont60': ['Gun jezelf een moment van rust en ontspanning. Tijdens deze massage gebruik ik zachte, vloeiende technieken op het gehele lichaam die helpen om spierspanning te verminderen en zowel lichaam als geest tot rust te brengen.', 'De massage stimuleert de doorbloeding, helpt opgebouwde spanning los te laten en zorgt voor een diep gevoel van ontspanning.', 'Na afloop ervaar je een ontspannen lichaam, een rustig hoofd en een hernieuwd gevoel van balans en welzijn.'],
  'm-ont30': ['Tijdens deze massage worden de achterkant van de benen, rug, schouders en nek behandeld met afwisselende massagetechnieken.', 'De behandeling helpt om vastzittende spieren te versoepelen, de doorbloeding te stimuleren en opgebouwde spanning te verminderen.', 'Na afloop voelen de behandelde spieren soepeler aan en ervaar je meer ruimte, ontspanning en verlichting in het lichaam.'],
  'm-anti30': ['Een stevigere massage gericht op het verminderen van opgebouwde spanning in het lichaam. De behandeling begint met een korte bindweefselmassage, gevolgd door een intensievere massage van de rug, nek, schouders en het decolleté.', 'De massage stimuleert de doorbloeding, helpt spieren te versoepelen en zorgt voor een diepere ontspanning en een lichter gevoel.'],
  'm-strong60': ['Een krachtige massage waarbij het hele lichaam uitgebreid wordt behandeld. Met stevige, doelgerichte technieken worden dieperliggende spierspanningen aangepakt en de doorbloeding gestimuleerd.', 'De combinatie van stevige massagetechnieken zorgt voor een intensieve behandeling waarbij het lichaam weer ruimte krijgt om te ontspannen en te herstellen.'],
  'm-strong30': ['Een stevige, gerichte massage van de achterkant van het lichaam, met aandacht voor de rug, nek, schouders en achterkant van de benen.', 'Door krachtige massagetechnieken worden spieren intensief behandeld, waardoor spanning wordt verminderd en het lichaam soepeler aanvoelt.'],
};
const MASSAGE_META = { 'm-ont60': { t: 'Ontspanningsmassage 60 minuten', f: 1, zones: ['hoofd', 'armen', 'rug', 'benen', 'romp'] }, 'm-ont30': { t: 'Ontspanningsmassage 30 minuten', f: 1, zones: ['nek', 'rug', 'benen'] }, 'm-anti30': { t: 'Anti-stress massage 30 minuten', f: 2, zones: ['nek', 'rug', 'romp'] }, 'm-strong60': { t: 'Strongflow massage 60 minuten', f: 3, zones: ['hoofd', 'armen', 'rug', 'benen', 'romp'] }, 'm-strong30': { t: 'Strongflow massage 30 minuten', f: 3, zones: ['nek', 'rug', 'benen'] } };
const BEAUTY_TXT = [
  { h: 'Lashlift', sub: 'blijft 4 tot 6 weken zitten', t: 'Geeft je natuurlijke wimpers een mooie krul en lift, waardoor ze langer en voller lijken. Voor een open en frisse oogopslag.', img: 'lift-eyes', ids: ['b-lift', 'b-lifttint'] },
  { h: 'Browlamination', sub: 'blijft 4 tot 6 weken zitten', t: 'Geeft je wenkbrauwen een gelifte en vollere uitstraling. De haartjes worden in model gebracht voor een strakke, verzorgde en natuurlijke look.', img: 'brows', ids: ['b-lam', 'b-lamtint'] },
  { h: 'Wenkbrauwen verven', t: 'Geeft je wenkbrauwen meer kleur en definitie, waardoor ze voller en sprekender ogen.', ids: ['b-tbrow', 'b-tboth'] },
  { h: 'Wimpers verven', t: 'Geeft je natuurlijke wimpers een intensere kleur, waardoor je ogen meer spreken en je minder make-up nodig hebt.', ids: ['b-tlash', 'b-tboth'] },
];
const WAX_TXT = ['Geniet van een gladde en verzorgde huid met een professionele harsbehandeling. Door ongewenste haartjes vanaf de wortel te verwijderen, blijft de huid langer glad en zacht.', 'Na de behandeling voelt je huid verzorgd, glad en zijdezacht aan.'];

const img = (n) => `/assets/img/${n}.webp`;
const eur = (p) => `€${p.toFixed(2).replace('.', ',')}`;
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
  heart: S('<path fill="currentColor" d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/>'),
  lotus: S(`<path d="M12 5c2 2.2 2.6 5 2.6 7.5S13.4 17 12 18c-1.4-1-2.6-3-2.6-5.5S10 7.2 12 5Z" ${st}/><path d="M9.6 9.3C7.5 8.6 5.3 8.8 3.5 9.6c.3 4.4 3.6 8 8.5 8.4M14.4 9.3c2.1-.7 4.3-.5 6.1.3-.3 4.4-3.6 8-8.5 8.4" ${st}/><path d="M3 19.5h18" ${st}/>`),
  lash: S(`<path d="M3 11c5 5 13 5 18 0" ${st}/><path d="M6 13.5 4.5 16M9 14.8l-.8 2.7M12 15.2v2.8M15 14.8l.8 2.7M18 13.5l1.5 2.5" ${st}/>`),
  leg: S(`<path d="M10 2.5c-.5 5-1.5 9.5-1 13 .3 2 0 4-1.5 6h5c.5-2 .4-3.5 1-5.5 1-3.5 1.5-8.5 1.5-13.5" ${st}/>`),
  arm: S(`<path d="M3 14c3-1 6-1.5 9-3.5 2.5-1.7 5-3.6 8.5-4M4 18c3.5-.5 7-1.5 10-3.5 2.2-1.5 4.5-2.8 7-3" ${st}/>`),
  body: S(`<circle cx="12" cy="4.5" r="2" ${st}/><path d="M9 8.5c-1 3-1 5.5-.5 8.5l1 4.5M15 8.5c1 3 1 5.5.5 8.5l-1 4.5M9 8.5h6M9.2 12.5c-1.6.5-3 1.5-4 3M14.8 12.5c1.6.5 3 1.5 4 3" ${st}/>`),
  hands: S(`<path d="M4 16c2-1 3.5-3 4.5-5.5.6-1.4 1.8-2 2.8-1.2.8.7.6 1.8-.1 3L9.5 15M20 16c-2-1-3.5-3-4.5-5.5-.6-1.4-1.8-2-2.8-1.2" ${st}/><path d="M3 19c3 .5 6 .5 9-1 3 1.5 6 1.5 9 1" ${st}/>`),
  wa: S(`<path d="M4 20l1.2-3.7A8 8 0 1 1 8 19Z" ${st}/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8c-1-.4-1.9-1.3-2.3-2.3l.8-1-1-2Z" ${st}/>`),
};
const petals = (n, ring) => Array.from({ length: n }, (_, i) => `<i class="pet pet--${ring}" style="--a:${(360 / n) * i + (ring === 2 ? 180 / n : 0)}deg;--i:${i}"></i>`).join('');
const lotus = (cls = '') => `<span class="lotus ${cls}" aria-hidden="true">${petals(8, 1)}${petals(8, 2)}${petals(5, 3)}<i class="lotus__core"></i></span>`;
const coin = (n = 10) => `<span class="coin" aria-hidden="true"><span class="coin__spin">${Array.from({ length: n }, (_, i) => `<span class="coin__l" style="--z:${i};--n:${n}"></span>`).join('')}<img class="coin__f" src="${img('logo')}" alt="" width="600" height="600"><span class="coin__b">${lotus('lotus--flat')}<b>Time to Shine</b></span></span></span>`;
const intensity = (f) => `<span class="int" aria-label="Intensiteit ${['', 'zacht', 'stevig', 'krachtig'][f]}">${[1, 2, 3].map((i) => `<i class="${i <= f ? 'on' : ''}"></i>`).join('')}<small>${['', 'zacht', 'stevig', 'krachtig'][f]}</small></span>`;
const ZONES = { hoofd: '<circle cx="50" cy="15" r="9"/>', nek: '<rect x="44" y="24" width="12" height="8" rx="3"/>', romp: '<path d="M33 33h34l-4 40H37Z"/>', rug: '<path d="M35 34h30l-3 36H38Z"/>', armen: '<path d="M31 35 20 72l6 2 11-34ZM69 35l11 37-6 2-11-34Z"/>', benen: '<path d="M38 74h11l-1 56h-9ZM51 74h11l-2 56h-9Z"/>' };
const bodymap = (zones) => `<svg class="bmap" viewBox="0 0 100 134" aria-hidden="true"><g class="bmap__base">${Object.values(ZONES).join('')}</g><g class="bmap__on">${zones.map((z) => ZONES[z]).join('')}</g></svg>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0b0908">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top"><img src="${img('logo')}" alt="" width="46" height="46"><span>Nes Wellness</span></a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#massages">Massages</a><a href="#beauty">Lash &amp; brow</a><a href="#harsen">Harsen</a><a href="#prijslijst">Prijslijst</a></nav>
    <a class="btn btn--gold btn--sm" href="#boeken">${I.cal}<span>Boek <span class="hide-xs">je afspraak</span></span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="marble" aria-hidden="true"></div><div class="dust" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">${I.lotus}Beauty &amp; Massage · Enschede</p>
      <h1 class="hero__h" id="hero-h"><span class="hero__w">Nes Wellness</span><span class="script hero__s">Beauty &amp; Wellness for Women</span></h1>
      <p class="hero__lead">Massages, lashlift, browlift, harsen en verven, met zachte handen en aandacht voor jou. Kies je behandeling, zie meteen de prijs en boek direct je afspraak, zonder eerst te appen.</p>
      <div class="hero__cta"><a class="btn btn--gold" href="#boeken">${I.cal}<span>Boek je afspraak</span></a><a class="btn btn--line" href="#prijslijst"><span>Bekijk de prijslijst</span>${I.arrow}</a></div>
      <ul class="facts"><li>${I.pin}${site.place}</li><li>${I.hands}Massage | Lashlift | Browlift</li><li>${I.spark}Time to Shine</li></ul>
    </div>
    <div class="stage" aria-hidden="true">
      <div class="stage__tilt" data-tilt>
        <div class="halo"></div>
        ${coin(12)}
        ${lotus('lotus--hero')}
        <p class="tagcard tagcard--a"><span>Time to</span><b class="script">Relax, Recharge</b><span>and</span><b class="script">Restore.</b></p>
      </div>
      <span class="candle"><i class="candle__flame"></i></span>
    </div>
  </div>
  <div class="ribbon" aria-hidden="true"><div class="ribbon__t">${Array.from({ length: 2 }, () => ['Massage', 'Lashlift', 'Browlift', 'Harsen', 'Waxen', 'Verven', 'Combideals', 'Time to Shine'].map((w) => `<span>${w}</span>${I.lotus}`).join('')).join('')}</div></div>
</section>`;

const book1 = (id, label = 'Boek dit') => `<button type="button" class="btn btn--gold btn--sm" data-pick="${id}">${I.cal}<span>${label}</span></button>`;
const story = (inner, cls = '') => `<div class="story ${cls}"><div class="story__in">${inner}</div></div>`;
const massages = `<section class="section massages" id="massages" aria-labelledby="ms-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">${I.hands}Massages</p><h2 class="title" id="ms-h">Gun jezelf <span class="script">een moment van rust</span></h2>
      <p class="lead">Vijf massages, van zacht en ontspannend tot stevig en krachtig. Kies wat je lichaam nodig heeft: hieronder zie je per massage wat er behandeld wordt en hoe stevig hij is.</p></div>
    <div class="mtabs" role="tablist" aria-label="Kies een massage" data-mtabs>${ITEMS.filter((i) => i.cat === 'm').map((m, i) => `<button type="button" role="tab" class="mtab" id="mt-${m.id}" aria-controls="mp-${m.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-mtab="${m.id}"><b>${m.n.replace(/ \d+ min$/, '')}</b><span>${m.m} min · ${eur(m.p)}</span></button>`).join('')}</div>
    <div class="mpanels">${ITEMS.filter((i) => i.cat === 'm').map((m, i) => `
      <article class="mpanel" role="tabpanel" id="mp-${m.id}" aria-labelledby="mt-${m.id}" data-mpanel="${m.id}"${i ? ' data-off' : ''}>
        ${story(`<h3 class="story__h">${MASSAGE_META[m.id].t}</h3>${MASSAGE_TXT[m.id].map((t) => `<p>${t}</p>`).join('')}<span class="story__hands">${I.hands}</span>`, 'reveal')}
        <aside class="mfacts reveal" style="--i:1" data-tilt>
          <div class="ring" style="--p:${m.m / 60}"><b>${m.m}</b><span>minuten</span></div>
          ${bodymap(MASSAGE_META[m.id].zones)}
          <dl><div><dt>Wat</dt><dd>${m.z[0].toUpperCase() + m.z.slice(1)}</dd></div><div><dt>Hoe stevig</dt><dd>${intensity(MASSAGE_META[m.id].f)}</dd></div><div><dt>Prijs</dt><dd class="mfacts__p">${eur(m.p)}</dd></div></dl>
          ${book1(m.id)}
        </aside>
      </article>`).join('')}
    </div>
  </div>
</section>`;

const beauty = `<section class="section beauty" id="beauty" aria-labelledby="bt-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">${I.lash}Lash &amp; brow</p><h2 class="title" id="bt-h">Lashlift, browlift <span class="script">en verven</span></h2>
      <p class="lead">Een lashlift en browlamination blijven 4 tot 6 weken zitten. Combineer ze met verven of epileren, of kies een combideal.</p></div>
    <div class="bgrid">${BEAUTY_TXT.map((b, i) => `
      <article class="bcard reveal${b.img ? ' bcard--img' : ''}" style="--i:${i}" data-tilt>
        ${b.img ? `<figure class="bcard__img"><img src="${img(b.img)}" alt="${b.h}: resultaat" width="620" height="${b.img === 'brows' ? 703 : 323}" loading="lazy"></figure>` : `<span class="bcard__ico">${i === 2 ? I.spark : I.lash}</span>`}
        <div class="bcard__body"><h3>${b.h}</h3>${b.sub ? `<p class="bcard__sub">${b.sub}</p>` : ''}<p>${b.t}</p>
          <ul class="mini">${b.ids.map((id) => `<li><span>${byId[id].n}</span><b>${eur(byId[id].p)}</b>${book1(id, 'Boek')}</li>`).join('')}</ul></div>
      </article>`).join('')}
    </div>
  </div>
</section>`;

const WAX = ITEMS.filter((i) => i.cat === 'h');
const waxing = `<section class="section waxing" id="harsen" aria-labelledby="hs-h">
  <div class="wrap waxing__grid">
    <div class="reveal">
      <p class="eyebrow">${I.leg}Harsen &amp; waxen</p><h2 class="title" id="hs-h">Glad <span class="script">en zijdezacht</span></h2>
      ${story(`<h3 class="story__h">Harsen</h3>${WAX_TXT.map((t) => `<p>${t}</p>`).join('')}`, 'story--sm')}
    </div>
    <div class="wax reveal" style="--i:1">
      <figure class="wax__img" data-tilt><img src="${img('legs')}" alt="Gladde benen na het harsen" width="620" height="737" loading="lazy"></figure>
      <div class="wax__pick">
        <p class="wax__l">Tik de zones aan die je wilt laten harsen:</p>
        <div class="zones" data-zones>${WAX.map((w) => `<button type="button" class="zone" aria-pressed="false" data-zone="${w.id}"><span>${w.n}</span><b>${eur(w.p)}</b></button>`).join('')}</div>
        <p class="wax__sum" data-wax-sum aria-live="polite">Nog niets gekozen.</p>
        <button type="button" class="btn btn--gold" data-wax-book disabled>${I.cal}<span>Boek deze zones</span></button>
      </div>
    </div>
  </div>
</section>`;

const row = (it) => `<li><button type="button" class="pl__row" data-pick="${it.id}"><span class="pl__n">${it.n.toUpperCase()}${it.z ? ` <small>(${it.z.toUpperCase()})</small>` : ''}</span><i class="pl__dots"></i><b>${eur(it.p)}</b></button></li>`;
const head3 = (t) => `<h3 class="pl__h"><span class="pl__orn">${I.lotus}</span>${t}<span class="pl__orn">${I.lotus}</span></h3>`;
const DEALS = ITEMS.filter((i) => i.cat === 'c');
const prices = `<section class="section prices" id="prijslijst" aria-labelledby="pl-h">
  <div class="wrap">
    <div class="paper reveal" data-tilt>
      <img class="paper__logo" src="${img('logo')}" alt="" width="600" height="600" loading="lazy">
      <p class="paper__name">Nes Wellness</p>
      <h2 class="paper__h" id="pl-h">Prijslijst</h2>
      <p class="paper__hint">Tik op een behandeling om hem meteen te boeken.</p>
      ${head3('Massages')}<ul class="pl">${ITEMS.filter((i) => i.cat === 'm').map(row).join('')}</ul>
      <div class="pl__cols">
        <div>${head3('Harsen')}<ul class="pl">${WAX.map(row).join('')}</ul></div>
        <div>${head3('Beauty')}<ul class="pl">${ITEMS.filter((i) => i.cat === 'b' && /verven$|Epileren/.test(i.n) && !/Lashlift|lamination/.test(i.n)).map(row).join('')}</ul><p class="pl__sep">${I.lotus}</p><ul class="pl">${ITEMS.filter((i) => i.cat === 'b' && /Lashlift|lamination/.test(i.n)).map(row).join('')}</ul></div>
      </div>
      <div class="deals">
        <h3 class="deals__h">${I.heart}Combideals${I.heart}</h3>
        <ul class="deals__l">${DEALS.map((d) => `<li><button type="button" class="deal" data-pick="${d.id}"><span class="deal__ico">${I[d.icon]}</span><b class="deal__n">${d.n}</b><span class="deal__d">${d.d}</span><b class="deal__p">${eur(d.p)}</b><small class="deal__save">los ${eur(loose(d.id))}: je bespaart ${eur(loose(d.id) - d.p)}</small></button></li>`).join('')}</ul>
        <p class="deals__fine">Combi's niet in te wisselen met andere acties.</p>
      </div>
      <p class="paper__sign script">healing hands, happy heart ${I.heart}</p>
    </div>
  </div>
</section>`;

const CATS = [['m', 'Massage'], ['b', 'Lash & brow'], ['h', 'Harsen'], ['c', 'Combideals']];
const book = `<section class="section book" id="boeken" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">${I.cal}Afspraak</p><h2 class="title" id="bk-h">Boek direct <span class="script">zonder te appen</span></h2>
      <p class="lead">Stel je behandeling samen, zie meteen prijs en duur en kies een vrij moment. Je afspraak staat direct vast. Kies je losse behandelingen die samen een combideal vormen? Dan zie je meteen hoeveel je bespaart.</p></div>
    <p class="nojs-only fine">Online boeken werkt met JavaScript. Je kunt ook een <a href="${dm}">DM sturen op Instagram</a>.</p>
    <div class="book__grid" data-bookwrap>
      <form class="bform" id="bf" novalidate data-book>
        <fieldset class="field"><legend><span class="step">1</span>Behandelingen</legend>
          <div class="ctabs" role="group" aria-label="Soort behandeling">${CATS.map(([c, n], i) => `<button type="button" class="ctab" data-cat="${c}" aria-pressed="${i === 0}">${n}<span class="ctab__n" data-cat-n="${c}"></span></button>`).join('')}</div>
          ${CATS.map(([c], i) => `<div class="opts" data-catpanel="${c}"${i ? ' hidden' : ''}>${ITEMS.filter((it) => it.cat === c).map((it) => `<label class="opt"><input type="checkbox" name="t" value="${it.id}"><span><b>${it.n}</b><small>${it.d || it.z || ''}${it.d || it.z ? ' · ' : ''}± ${it.m} min</small><em>${eur(it.p)}</em></span></label>`).join('')}</div>`).join('')}
          <div class="tip" data-tip hidden><span class="tip__ico">${I.spark}</span><p data-tip-t></p><button type="button" class="btn btn--gold btn--sm" data-tip-go>Wissel</button></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">2</span>Dag en tijd</legend>
          <div class="days" data-days role="radiogroup" aria-label="Kies een dag"></div>
          <div class="days__nav"><button type="button" class="round" data-wk="-1" aria-label="Vorige week">${I.arrowL}</button><span data-wk-l aria-live="polite"></span><button type="button" class="round" data-wk="1" aria-label="Volgende week">${I.arrow}</button></div>
          <div class="slots" data-slots role="radiogroup" aria-label="Kies een tijd"></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">3</span>Jouw gegevens</legend>
          <div class="row"><label class="sub"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="sub"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
          <div class="row"><label class="sub"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label><label class="sub"><span>Opmerking <small>(optioneel)</small></span><input name="note" placeholder="bijv. gevoelige huid, of een blessure"></label></div>
        </fieldset>
      </form>
      <aside class="side" aria-label="Je afspraak">
        <div class="appt" data-tilt>
          <div class="appt__top"><img src="${img('logo')}" alt="" width="56" height="56"><span>Afspraak</span></div>
          <ul class="appt__list" data-a-list><li class="appt__empty">Kies een behandeling</li></ul>
          <div class="appt__when"><div><span>Datum</span><b data-a-date>–</b></div><div><span>Tijd</span><b data-a-time>–</b></div><div><span>Duur</span><b data-a-dur>–</b></div></div>
          <p class="appt__tot"><span>Totaal</span><b data-total>€0,00</b></p>
          <p class="appt__save" data-a-save></p>
          <p class="appt__place">${I.pin}${site.place}</p>
        </div>
        <p class="err" data-error role="alert"></p>
        <button class="btn btn--gold btn--full" type="submit" form="bf" data-send>${I.check}<span>Bevestig mijn afspraak</span></button>
        <p class="fine">Je betaalt bij Nes Wellness. Plannen kan ook later nog: verplaatsen of annuleren doe je vanuit je bevestiging.</p>
      </aside>
    </div>
    <div class="done" data-done hidden tabindex="-1">
      <div class="done__seal">${lotus('lotus--flat')}</div><p class="eyebrow">Afspraak bevestigd</p>
      <h3 class="title done__h">Tot dan, <span class="script" data-d-name></span></h3><p>Afspraaknummer <b data-d-ref></b></p>
      <dl class="done__sum" data-d-sum></dl>
      <p class="fine">Je krijgt een bevestiging per e-mail met het adres in ${site.place}, en de dag ervoor een herinnering.</p>
      <div class="done__btns"><button type="button" class="btn btn--gold" data-ics>${I.cal}<span>Zet in mijn agenda</span></button><button type="button" class="btn btn--line" data-move><span>Verplaatsen</span></button><button type="button" class="btn btn--line" data-cancel><span>Annuleren</span></button><button type="button" class="btn btn--line" data-again><span>Nog een afspraak</span></button></div>
    </div>
    <details class="backstage reveal" data-backstage><summary>${I.spark}<span>Kijkje achter de schermen: zo ziet Nes Wellness de agenda</span></summary>
      <div class="backstage__in"><p class="fine">In de live-versie zie je hier elke afspraak met behandelingen, duur, prijs en contactgegevens, in plaats van losse WhatsApp-berichten.</p><ul class="inbox" data-inbox><li class="inbox__empty">Nog geen afspraken in deze demo. Boek hierboven een afspraak.</li></ul></div>
    </details>
  </div>
</section>`;

const quotes = `<section class="quotes" aria-label="Uitspraken"><div class="wrap quotes__in">
  <figure class="q reveal"><img src="${img('relax')}" alt="Kaars, gouden bladeren en de tekst Time to Relax, Recharge and Restore" width="620" height="833" loading="lazy"></figure>
  <blockquote class="qt reveal" style="--i:1"><p class="script">Taking care of yourself is productive</p></blockquote>
</div></section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${coin(6).replace('class="coin"', 'class="coin coin--sm"')}
  <p class="foot__tag script">healing hands, happy heart</p>
  <nav aria-label="Contact"><a href="#boeken">${I.cal}Boek je afspraak</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a><a href="#prijslijst">${I.lotus}Prijslijst</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Nes Wellness · Beauty &amp; Massage · ${site.place} · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { hours: HOURS, place: site.place, items: Object.fromEntries(ITEMS.map((i) => [i.id, { n: i.n, p: i.p, m: i.m, cat: i.cat, atoms: atoms(i.id), parts: i.parts || null }])) };
const index = `${head('Nes Wellness · Massage, lashlift, browlift en harsen in Enschede', 'Nes Wellness, beauty & massage in Enschede-Zuid. Ontspannings-, anti-stress- en strongflow massages, lashlift, browlamination, verven en harsen, met combideals. Bekijk de prijslijst en boek direct online.')}
<body>
${nav}
<main id="main">
${hero}
${massages}
${beauty}
${waxing}
${quotes}
${prices}
${book}
</main>
${footer}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="ns-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · Nes Wellness', 'Deze pagina bestaat niet.')}<body><main class="lost"><img src="${img('logo')}" alt="Nes Wellness logo" width="200" height="200"><h1 class="title">Deze pagina <span class="script">bestaat niet</span></h1><a class="btn btn--gold" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
