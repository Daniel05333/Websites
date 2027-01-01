// Bouwt ./public voor Athena Nails Arnhem. Gebruik: npm run build
// Bron: Instagram @athenanails.arnhem (bio, grid, highlights "Prices/Prijzen", "Policy", "Clients", "Gels"), zie bron/.
// Prijzen en booking policy staan letterlijk zoals in de stories. Geen gezichten: alleen handen, nagels, instrumenten en producten.
import { cp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';

const site = { name: 'Athena Nails', instagram: 'athenanails.arnhem', address: 'Rijnkade 34, Arnhem' };
// Salonized-link uit de bio ("house-of-nofa.salonized.c…", ingekort door Instagram). Eén plek om hem aan te passen.
const SALONIZED = 'https://house-of-nofa.salonized.com';
const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.address}`)}`;

// CURRENT RATES (letterlijk, highlight Prices/Prijzen)
const BASE = [
  { id: 'nude', g: 'Hard gel (BIAB)', n: 'Nude', p: 45 },
  { id: 'color', g: 'Hard gel (BIAB)', n: 'Color', p: 55 },
  { id: 'french', g: 'Hard gel (BIAB)', n: 'French or babyboomer', p: 55 },
  { id: 'l1', g: 'Hard gel (BIAB) with art', n: 'Level 1 (subtle)', p: 50, art: true },
  { id: 'l2', g: 'Hard gel (BIAB) with art', n: 'Level 2 (basic)', p: 55, art: true },
  { id: 'l3', g: 'Hard gel (BIAB) with art', n: 'Level 3 (detailed)', p: 65, art: true },
  { id: 'l4', g: 'Hard gel (BIAB) with art', n: 'Level 4 (luxury)', p: 70, art: true },
  { id: 'rem', g: 'Extra', n: 'Standalone hard gel removal', p: 20, solo: true },
  { id: 'fresh', g: 'Extra', n: 'Fresh manicure', p: 20, solo: true },
  { id: 'remfresh', g: 'Extra', n: 'Standalone hard gel removal + fresh manicure', p: 35, solo: true },
];
const ADDONS = [
  { id: 'ext', n: 'Nail extensions', p: 15 },
  { id: 'foreign', n: 'Foreign hard gel removal', p: 15 },
  { id: 'chrome', n: 'Chrome', p: 5 },
];
const CHARM = 2; // Charms/crystals/pearls € +2 P/N
const NOTE_ART = 'Please send your inspiration photos ahead of time so I can provide an exact quote.';
const NOTE_ADD = 'Add-on rate only applies to foreign removals. Removal of my own work is complimentary when booking your follow up hard gel service.';
const NOTE_SOLO = 'Standalone rate applies to removals of both foreign and my own work when not booking a follow up hard gel service';
const POLICY_EN = 'Appointments can be cancelled or rescheduled up to 24 hours in advance. For late cancellations or no-shows, a 50% fee applies, and if an invoice remains unpaid, I will need to block future bookings. Thank you so much for your understanding and for valuing my time!';
const POLICY_NL = 'Afspraken kun je tot 24 uur van tevoren kosteloos verzetten of annuleren. Bij een latere annulering of no-show reken ik 50% van het tarief, en als een factuur open blijft staan, moet ik toekomstige boekingen helaas blokkeren. Heel erg bedankt voor je begrip en het meedenken!';
// Galerij: voorbeelden uit haar feed, ingedeeld per stijl
const GALLERY = [
  ['nude-almond', 'nude', 'Lange amandelvormige nagels in melkachtig nude'], ['choc', 'color', 'Glanzende chocoladebruine nagels'],
  ['french-almond', 'french', 'Amandelvormige french met een dunne witte rand'], ['gems', 'art', 'Korte nude nagels met gouden lijntjes en gekleurde steentjes'],
  ['red-cat', 'color', 'Rode cat-eye nagels met een zilveren ring'], ['milky', 'nude', 'Korte melkwitte nagels'],
  ['pearl-french', 'french', 'Vierkante nagels met lichtblauwe french en parels'], ['tortoise', 'art', 'Korte nagels met schildpadprint'],
  ['burgundy', 'color', 'Lange bordeauxrode amandelnagels'], ['natural', 'nude', 'Korte natuurlijke nagels met een zachte nude'],
  ['mix-art', 'art', 'Nagels met marmer, zilver, schildpad en stipjes'], ['purple', 'color', 'Lange paarse amandelnagels'],
  ['square-wine', 'color', 'Korte vierkante nagels in wijnrood'], ['nude-long', 'nude', 'Lange nude amandelnagels'],
];
const STYLES = [['all', 'Alles'], ['nude', 'Nude'], ['color', 'Color'], ['french', 'French'], ['art', 'Art']];

const SZ = JSON.parse(await readFile('assets/img/sizes.json', 'utf8'));
const wh = (n) => `width="${SZ[n][0]}" height="${SZ[n][1]}"`;
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const dm = `https://ig.me/m/${site.instagram}`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  pin: S(`<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" ${st}/><circle cx="12" cy="9.5" r="2.5" ${st}/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  shield: S(`<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6Z" ${st}/><path d="m9 12 2 2 4-4" ${st}/>`),
  globe: S(`<circle cx="12" cy="12" r="8.5" ${st}/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5Z" ${st}/>`),
  spark: S(`<path d="M12 3c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5C9.9 8.9 11.4 7.4 12 3Z" ${st}/>`),
  glove: S(`<path d="M7 21v-7L5 10.5a1.5 1.5 0 0 1 2.6-1.5L9 11V4.5a1.5 1.5 0 0 1 3 0V10V3.5a1.5 1.5 0 0 1 3 0V10V5a1.5 1.5 0 0 1 3 0v9c0 3.5-2 7-5 7Z" ${st}/>`),
  drop: S(`<path d="M12 3.5S6 10 6 14a6 6 0 0 0 12 0c0-4-6-10.5-6-10.5Z" ${st}/>`),
  photo: S(`<rect x="3" y="5" width="18" height="14" rx="2" ${st}/><circle cx="9" cy="10" r="1.8" ${st}/><path d="m21 16-5-5-9 8" ${st}/>`),
  doc: S(`<path d="M7 3h7l4 4v14H7Z" ${st}/><path d="M14 3v4h4M10 12h5M10 16h5" ${st}/>`),
  ext: S(`<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" ${st}/>`),
  lock: S(`<rect x="5" y="11" width="14" height="9" rx="2" ${st}/><path d="M8 11V8a4 4 0 0 1 8 0v3" ${st}/>`),
};
const eur = (p) => `€${p}`;

// 3D Griekse zuil: 18 gecanneleerde panelen vormen een cilinder
const column = (cls = '') => `<span class="col ${cls}" aria-hidden="true"><span class="col__cap"></span><span class="col__spin">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span><span class="col__base"></span></span>`;
const medal = `<span class="medal" aria-hidden="true"><span class="medal__f"><svg viewBox="0 0 120 120"><defs><path id="ring" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0"/></defs><text><textPath href="#ring">ATHENA · NAILS · ARNHEM · </textPath></text></svg><b>A</b></span><span class="medal__b"><small>Sterile</small>instruments</span></span>`;
const tips = ['t1', 't2', 't3'].map((t) => `<span class="tip3 ${t}" aria-hidden="true"></span>`).join('');
const laurel = (cls = '') => { const cx = 100, cy = 24, R = 76; let leaves = '';
  for (let k = 0; k < 10; k++) { const a = 100 + k * 10.5; for (const side of [1, -1]) { const ang = side === 1 ? a : 180 - a; const rad = (ang * Math.PI) / 180;
    for (const o of [-1, 1]) { const r = R + o * 7, x = cx + r * Math.cos(rad), y = cy + r * Math.sin(rad); const rot = ang + 90 + (side === 1 ? 1 : -1) * (o * 28 + 180);
      leaves += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="8.5" ry="3.4" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; } } }
  return `<svg class="laurel ${cls}" viewBox="0 0 200 106" aria-hidden="true"><path d="M${(cx + R * Math.cos(100 * Math.PI / 180)).toFixed(1)} ${(cy + R * Math.sin(100 * Math.PI / 180)).toFixed(1)} A${R} ${R} 0 0 1 ${(cx + R * Math.cos(195 * Math.PI / 180)).toFixed(1)} ${(cy + R * Math.sin(195 * Math.PI / 180)).toFixed(1)}M${(cx + R * Math.cos(80 * Math.PI / 180)).toFixed(1)} ${(cy + R * Math.sin(80 * Math.PI / 180)).toFixed(1)} A${R} ${R} 0 0 0 ${(cx + R * Math.cos(-15 * Math.PI / 180)).toFixed(1)} ${(cy + R * Math.sin(-15 * Math.PI / 180)).toFixed(1)}" fill="none" stroke="currentColor" stroke-width="1.4"/>${leaves}</svg>`; };

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f6f3ee">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="preload" href="/assets/fonts/cinzel.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top"><img src="${img('avatar')}" alt="" width="44" height="44"><span>Athena<small>Nails · Arnhem</small></span></a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#behandelingen">Behandelingen</a><a href="#prijzen">Prijzen</a><a href="#hygiene">Hygiëne</a><a href="#policy">Policy</a></nav>
    <a class="btn btn--gold btn--sm" href="#boeken">${I.cal}<span>Plan <span class="hide-xs">je afspraak</span></span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">${I.pin}Luxury Nail Studio · ${site.address}</p>
      <h1 class="hero__h" id="hero-h"><span class="hero__brand">Athena</span><span class="hero__sub">Nails</span></h1>
      ${laurel('laurel--hero')}
      <p class="hero__tag">Russische manicure &amp; hard gel <i>(BIAB)</i>, met steriele instrumenten.</p>
      <p class="hero__lead">Bekijk de behandelingen met uitleg en prijzen, zie hoe er gewerkt wordt en plan direct in de agenda, hier op de site.</p>
      <div class="hero__cta"><a class="btn btn--gold" href="#boeken">${I.cal}<span>Plan je afspraak</span></a><a class="btn btn--line" href="#prijzen"><span>Current rates</span>${I.arrow}</a></div>
      <ul class="facts"><li>${I.shield}Sterile instruments</li><li>${I.globe}Nederlands · English · Română</li><li>${I.spark}January bookings open</li></ul>
    </div>
    <div class="stage" aria-hidden="true">
      <div class="stage__tilt" data-tilt>
        ${column('col--l')}${column('col--r')}
        <div class="arch"><img src="${img('nude-almond')}" alt="" ${wh('nude-almond')}><span class="arch__light"></span></div>
        <span class="pediment"></span>
        ${medal}
        ${tips}
      </div>
    </div>
  </div>
  <div class="frieze" aria-hidden="true"><div class="frieze__t">${Array.from({ length: 2 }, () => ['Russische manicure', 'Hard gel (BIAB)', 'French', 'Babyboomer', 'Chrome', 'Nail art', 'Sterile instruments'].map((w) => `<span>${w}</span><i>✦</i>`).join('')).join('')}</div></div>
</section>`;

const bRow = (b) => `<li><span>${b.n}</span><b>${eur(b.p)}</b></li>`;
const treatments = `<section class="section treat" id="behandelingen" aria-labelledby="tr-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Behandelingen</p><h2 class="title" id="tr-h">Twee specialiteiten, <i>één zorgvuldige basis</i></h2>
      <p class="lead">Elke set begint met dezelfde zorgvuldige voorbereiding. Lees wat er gebeurt en wat het kost.</p></div>
    <div class="duo">
      <article class="spec reveal" id="russisch" data-tilt>
        <p class="spec__n">I</p>
        <h3>Russische manicure</h3><p class="spec__sub">de basis onder elke set</p>
        <p>Bij een Russische manicure worden de nagelriemen en het dode huidje eromheen droog verzorgd, met een e-file en fijne bitjes. Dat gaat heel precies, tot vlak langs de nagelriem.</p>
        <p>Het resultaat: een strakke, schone rand. De gel sluit mooi aan en je set groeit netter uit. Er wordt gewerkt met gesteriliseerde bitjes.</p>
        <ul class="spec__l"><li>${I.check}Droog, zonder weken in water</li><li>${I.check}Strakke nagelriem, nette uitgroei</li><li>${I.check}Alleen je nagels verzorgd? Kies een <b>fresh manicure</b> (${eur(20)})</li></ul>
      </article>
      <article class="spec spec--gold reveal" style="--i:1" id="hardgel" data-tilt>
        <p class="spec__n">II</p>
        <h3>Hard gel (BIAB)</h3><p class="spec__sub">sterk, glanzend en op je eigen nagels</p>
        <p>BIAB (builder in a bottle) is een hard gel die in laagjes op je eigen nagels wordt opgebouwd. Hij versterkt en beschermt de nagel, zodat je die kan laten groeien zonder dat hij breekt.</p>
        <p>Kies nude, een kleur, een french of babyboomer (een zachte overloop van wit naar nude), of ga voor nail art in vier levels.</p>
        <ul class="spec__p">${BASE.filter((b) => !b.art && !b.solo).map(bRow).join('')}</ul>
      </article>
    </div>
    <div class="levels reveal">
      <div class="levels__head"><h3>Hard gel (BIAB) <i>with art</i></h3><p>${NOTE_ART}</p></div>
      <ol class="levels__l">${BASE.filter((b) => b.art).map((b, i) => `<li style="--i:${i}" data-tilt><span class="lv" style="--n:${i + 1}">${'<i></i>'.repeat(4)}</span><b>${b.n.replace(/ \(.*\)/, '')}</b><small>${b.n.match(/\((.*)\)/)[1]}</small><em>${eur(b.p)}</em></li>`).join('')}</ol>
    </div>
    <div class="gal-h reveal"><h3>Uit de studio</h3>
      <div class="filters js-only" role="group" aria-label="Filter op stijl">${STYLES.map(([k, l], i) => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${!i}">${l}</button>`).join('')}</div></div>
    <ul class="gal" data-gal>${GALLERY.map(([n, s, a], i) => `<li class="gal__i" data-style="${s}" style="--i:${i % 4}"><figure><img src="${img(n)}" alt="${a}" ${wh(n)} loading="lazy"><figcaption>${STYLES.find((x) => x[0] === s)[1]}</figcaption></figure></li>`).join('')}</ul>
    <p class="more-ig"><a class="btn btn--line" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op @${site.instagram}</span></a></p>
  </div>
</section>`;

const rates = `<section class="section rates" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap rates__grid">
    <div class="reveal">
      <p class="eyebrow">Prijzen</p><h2 class="title" id="pr-h">Current <i>rates</i></h2>
      <p class="lead">De prijslijst zoals in haar highlight “Prices/Prijzen”. Twijfel je over een level? Stuur vooraf je inspiratiefoto’s, dan krijg je een exacte prijs.</p>
      <a class="btn btn--gold" href="#boeken">${I.cal}<span>Bereken &amp; plan</span></a>
    </div>
    <article class="rate reveal" style="--i:1" data-tilt aria-labelledby="rt-h">
      <h3 id="rt-h">Current rates</h3>
      <h4>Hard gel (BIAB)</h4><ul>${BASE.filter((b) => b.g === 'Hard gel (BIAB)').map(bRow).join('')}</ul>
      <h4>Hard gel (BIAB) with art *</h4><ul>${BASE.filter((b) => b.art).map(bRow).join('')}</ul>
      <p class="rate__note">* ${NOTE_ART}</p>
      <h4>Add-on’s</h4><ul>${ADDONS.map((a) => `<li><span>${a.n}${a.id === 'foreign' ? ' *' : ''}</span><b>€ +${a.p}</b></li>`).join('')}<li><span>Charms/crystals/pearls</span><b>€ +${CHARM} P/N</b></li></ul>
      <p class="rate__note">* ${NOTE_ADD}</p>
      <h4>Extra</h4><ul>${BASE.filter((b) => b.solo).map((b) => `<li><span>${b.n.replace(/removal/g, 'removal *')}</span><b>${eur(b.p)}</b></li>`).join('')}</ul>
      <p class="rate__note">* ${NOTE_SOLO}</p>
      <p class="rate__sig">athenanails.arnhem</p>
    </article>
  </div>
</section>`;

const WAY = [
  ['Inspiratie vooraf', 'Nail art in gedachten? Stuur je inspiratiefoto’s van tevoren, dan weet je precies wat het kost.', 'photo'],
  ['Handschoenen & steriele bitjes', 'Er wordt gewerkt met handschoenen en met gesteriliseerde instrumenten.', 'glove'],
  ['Russische manicure', 'Nagelriemen en dode huidjes worden droog en precies verzorgd met de e-file.', 'spark'],
  ['Hard gel in laagjes', 'De BIAB wordt op je eigen nagels opgebouwd voor sterkte en een mooie vorm.', 'drop'],
  ['Kleur, art & topcoat', 'Nude, kleur, french of art, afgewerkt met een glanzende topcoat.', 'spark'],
  ['Volgende afspraak', 'Kom je terug voor een nieuwe hard gel set? Dan haalt ze haar eigen werk gratis eraf.', 'cal'],
];
const hygiene = `<section class="section hyg" id="hygiene" aria-labelledby="hy-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow eyebrow--light">Hygiëne &amp; werkwijze</p><h2 class="title title--light" id="hy-h">Sterile instruments, <i>altijd</i></h2>
      <p class="lead lead--light">Netjes werken begint bij schone instrumenten. Zo ziet een afspraak eruit, van voorbereiding tot topcoat.</p></div>
    <div class="hyg__grid">
      <figure class="hyg__img hyg__img--a reveal" data-tilt><img src="${img('sterile')}" alt="Hand in een groene handschoen houdt e-file-bitjes boven een mandje onder de kraan" ${wh('sterile')} loading="lazy"><figcaption>Sterilisation process</figcaption></figure>
      <figure class="hyg__img hyg__img--b reveal" style="--i:1" data-tilt><img src="${img('timelapse')}" alt="Time-lapse van een afspraak om 10:30 en 11:00, gewerkt met groene handschoenen" ${wh('timelapse')} loading="lazy"><figcaption>Een afspraak in time-lapse</figcaption></figure>
      <ol class="way">${WAY.map(([h, t, ic], i) => `<li class="reveal" style="--i:${i}"><span class="way__n">${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</span><div><h3>${I[ic]}${h}</h3><p>${t}</p></div></li>`).join('')}</ol>
    </div>
    <div class="gels reveal">
      <div class="gels__txt"><h3>Professionele gels</h3><p>Ze werkt met professionele merken, zoals de Milky Top no-wipe topcoats en karat-gels van Gelaxyo en The Universe by ONE.</p></div>
      <ul class="gels__img">${[['gels-milky', 'Drie flesjes Milky Top no-wipe topcoat tussen steentjes en ringen'], ['gels-jar', 'Pot roze glittergel met een spatel'], ['gels-one', 'Twee potten roze gel van The Universe by ONE']].map(([n, a], i) => `<li style="--i:${i}"><img src="${img(n)}" alt="${a}" ${wh(n)} loading="lazy"></li>`).join('')}</ul>
    </div>
  </div>
</section>`;

const results = `<section class="section res" id="resultaten" aria-labelledby="re-h">
  <div class="wrap res__grid">
    <div class="reveal"><p class="eyebrow">Clients</p><h2 class="title" id="re-h">Before <i>&amp; after</i></h2>
      <p class="lead">Van korte, ongelijke nagels met losse nagelriemen naar een sterke, glanzende hard gel set op eigen lengte. Schuif om het verschil te zien.</p>
      <p class="fine">Uit de highlight “Clients”. Alleen handen, geen gezichten.</p></div>
    <figure class="cmp reveal" data-cmp>
      <img class="cmp__a" src="${img('after')}" alt="Na: korte, glanzende melkwitte hard gel nagels" ${wh('after')} loading="lazy">
      <div class="cmp__b"><img src="${img('before')}" alt="Voor: korte natuurlijke nagels met losse nagelriemen, op een groene handschoen" ${wh('before')} loading="lazy"></div>
      <span class="cmp__line" aria-hidden="true"><span>${I.arrowL}${I.arrow}</span></span>
      <span class="cmp__tag cmp__tag--b">Before</span><span class="cmp__tag cmp__tag--a">After</span>
      <input class="cmp__in js-only" type="range" min="0" max="100" value="50" aria-label="Schuif tussen voor en na" data-cmp-in>
    </figure>
  </div>
</section>`;

const policy = `<section class="section pol" id="policy" aria-labelledby="po-h">
  <div class="wrap pol__grid">
    <div class="clip reveal" data-tilt>
      <span class="clip__clamp" aria-hidden="true"></span>
      <h2 class="clip__h" id="po-h">booking policy</h2>
      <div class="clip__lang js-only" role="tablist" aria-label="Taal"><button type="button" role="tab" id="tab-nl" aria-controls="pol-nl" aria-selected="true">NL</button><button type="button" role="tab" id="tab-en" aria-controls="pol-en" aria-selected="false" tabindex="-1">EN</button></div>
      <p class="clip__t" id="pol-nl" role="tabpanel" aria-labelledby="tab-nl" lang="nl">${POLICY_NL}</p>
      <p class="clip__t" id="pol-en" role="tabpanel" aria-labelledby="tab-en" lang="en" data-hide>${POLICY_EN}</p>
      <p class="clip__sig">@${site.instagram}</p>
    </div>
    <div class="reveal" style="--i:1">
      <p class="eyebrow">Policy</p><p class="title">Helder <i>vooraf</i></p>
      <ul class="rules"><li><b>24 uur</b><span>Tot 24 uur van tevoren kosteloos verzetten of annuleren</span></li><li><b>50%</b><span>Bij een latere annulering of no-show</span></li><li><b>Open factuur</b><span>Dan worden toekomstige boekingen geblokkeerd</span></li></ul>
    </div>
  </div>
</section>`;

const book = `<section class="section book" id="boeken" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">${I.cal}January bookings open</p><h2 class="title" id="bk-h">Plan direct, <i>hier op de site</i></h2>
      <p class="lead">Stel je set samen en zie meteen wat hij kost. Kies daarna een moment in de agenda, gewoon op deze pagina.</p></div>
    <div class="book__grid">
      <form class="calc" data-calc aria-labelledby="calc-h">
        <h3 class="calc__h" id="calc-h"><span class="step-n">1</span>Stel je set samen</h3>
        ${['Hard gel (BIAB)', 'Hard gel (BIAB) with art', 'Extra'].map((g) => `<fieldset class="grp"><legend>${g === 'Extra' ? 'Zonder nieuwe set' : g}</legend><div class="opts">${BASE.filter((b) => b.g === g).map((b, i) => `<label class="opt"><input type="radio" name="base" value="${b.id}"${b.id === 'nude' ? ' checked' : ''}><span><b>${b.n}</b><em>${eur(b.p)}</em></span></label>`).join('')}</div></fieldset>`).join('')}
        <fieldset class="grp" data-addons><legend>Add-on’s</legend><div class="opts">${ADDONS.map((a) => `<label class="opt"><input type="checkbox" name="add" value="${a.id}"><span><b>${a.n}</b><em>+${eur(a.p)}</em></span></label>`).join('')}
          <label class="opt opt--num"><span><b>Charms/crystals/pearls</b><small>€ +${CHARM} per nagel</small></span><input type="number" name="charms" min="0" max="10" value="0" inputmode="numeric" aria-label="Aantal nagels met charms, crystals of pearls"></label></div>
          <p class="fine">Draag je nu hard gel van Athena Nails? Die haalt ze gratis eraf als je een nieuwe hard gel set boekt.</p></fieldset>
      </form>
      <aside class="side" aria-label="Jouw set">
        <div class="ticket" data-tilt>
          <p class="ticket__top">Athena Nails<small>Jouw set</small></p>
          <ul class="ticket__l" data-t-list></ul>
          <p class="ticket__tot"><span>Totaal</span><b data-total>€45</b></p>
          <p class="ticket__note" data-t-note hidden></p>
        </div>
        <p class="fine">Prijzen uit “Current rates”. Bij nail art krijg je de exacte prijs na je inspiratiefoto’s.</p>
      </aside>
    </div>
    <div class="agenda reveal" id="agenda">
      <h3 class="calc__h"><span class="step-n">2</span>Kies je moment in de agenda</h3>
      <p class="agenda__tip" data-a-tip>Kies in de agenda: <b data-a-pick>Hard gel (BIAB), Nude</b>.</p>
      <div class="agenda__frame" data-agenda>
        <div class="agenda__gate">
          ${laurel('laurel--gate')}
          <p class="agenda__brand">Athena<small>Online agenda</small></p>
          <p>De agenda van Athena Nails draait op Salonized. Je afspraak staat meteen vast en je krijgt een bevestiging van Salonized.</p>
          <button type="button" class="btn btn--gold js-only" data-open-agenda>${I.cal}<span>Open de agenda hier</span></button>
          <a class="btn btn--line" href="${SALONIZED}" target="_blank" rel="noopener" data-agenda-link>${I.ext}<span>Of open hem in een nieuw tabblad</span></a>
          <p class="fine">${I.lock}De agenda laadt pas als je erop klikt: geen externe cookies zolang je alleen kijkt.</p>
        </div>
      </div>
      <p class="fine center">Annuleren of verzetten kan tot 24 uur van tevoren. Vragen over nail art? <a href="${dm}">Stuur een DM</a> met je inspiratiefoto’s.</p>
    </div>
  </div>
</section>`;

const visit = `<section class="section visit" id="contact" aria-labelledby="vi-h">
  <div class="wrap visit__in reveal">
    ${laurel('laurel--visit')}
    <h2 class="title" id="vi-h">Tot ziens in <i>Arnhem</i></h2>
    <p class="visit__addr">${I.pin}<a href="${maps}" target="_blank" rel="noopener">${site.address}</a></p>
    <ul class="visit__l"><li>${I.globe}Nederlands · English · Română</li><li>${I.shield}Sterile instruments</li><li>${I.ig}<a href="${ig}" target="_blank" rel="noopener">@${site.instagram}</a></li></ul>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">
  <p class="foot__brand">Athena<small>Nails · Arnhem</small></p>
  <nav aria-label="Voettekst"><a href="#boeken">${I.cal}Plan je afspraak</a><a href="#prijzen">${I.doc}Current rates</a><a href="#policy">${I.doc}Booking policy</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Athena Nails · Luxury Nail Studio · ${site.address} · Concept · Geen cookies of trackers tot je de agenda opent.</p></div></footer>`;

const data = { salonized: SALONIZED, charm: CHARM, base: Object.fromEntries(BASE.map((b) => [b.id, { n: b.n, g: b.g, p: b.p, art: !!b.art, solo: !!b.solo }])), add: Object.fromEntries(ADDONS.map((a) => [a.id, { n: a.n, p: a.p }])), noteArt: NOTE_ART };
const index = `${head('Athena Nails · Luxury Nail Studio Arnhem · Russische manicure & BIAB', 'Athena Nails, Rijnkade 34 Arnhem: Russische manicure en hard gel (BIAB) met uitleg, prijzen, steriele instrumenten en direct online plannen.')}
<body>
${nav}
<main id="main">
${hero}
${treatments}
${rates}
${hygiene}
${results}
${policy}
${book}
${visit}
</main>
${footer}
<script type="application/json" id="at-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · Athena Nails', 'Deze pagina bestaat niet.')}<body><main class="lost"><p class="foot__brand">Athena<small>Nails · Arnhem</small></p><h1 class="title">Deze pagina <i>bestaat niet</i></h1><a class="btn btn--gold" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
