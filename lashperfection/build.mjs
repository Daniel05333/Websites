// Bouwt ./public voor Lash Perfection (wimperextensions by Lea). Gebruik: npm run build
// Bron: Instagram @lashperfection.lf (bio, grid, highlights "Pricelist", "House rules" en "Aftercare"), zie bron/.
// Prijzen, huisregels en nazorg staan letterlijk zoals in de highlights.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = { instagram: 'lashperfection.lf', place: 'Rijssen' };
// VOORBEELD: openingstijden en behandelduur staan niet in de bron.
const HOURS = { 1: ['09:00', '17:00'], 2: ['09:00', '17:00'], 3: ['09:00', '17:00'], 4: ['09:00', '21:00'], 5: ['09:00', '17:00'], 6: ['09:00', '15:00'] }; // 0 = zondag
const LASH = [
  { id: 'obo-new', g: 'One by one', n: 'Nieuwe set', p: 35, m: 120 },
  { id: 'obo-2', g: 'One by one', n: 'Opvullen 2 weken', p: 25, m: 60 },
  { id: 'obo-3', g: 'One by one', n: 'Opvullen 3 weken', p: 30, m: 75 },
  { id: 'rv-new', g: 'Russian volume', n: 'Nieuwe set', p: 40, m: 150 },
  { id: 'rv-2', g: 'Russian volume', n: 'Opvullen 2 weken', p: 30, m: 75 },
  { id: 'rv-3', g: 'Russian volume', n: 'Opvullen 3 weken', p: 35, m: 90 },
  { id: 'lift', g: 'Lashlift', n: 'Lashlifting', p: 30, m: 60 },
  { id: 'lift-tint', g: 'Lashlift', n: 'Lashlift + tint', p: 35, m: 75 },
];
const BROW = [
  { id: 'brow-lam', n: 'Brow lamination', note: 'incl. shapen en verven', p: 40, m: 60 },
  { id: 'brow-tweeze', n: 'Wenkbrauwen shapen', note: 'pincet', p: 10, m: 15 },
  { id: 'brow-wax', n: 'Wenkbrauwen shapen', note: 'wax', p: 15, m: 15 },
  { id: 'brow-tint', n: 'Wenkbrauwen verven', p: 10, m: 15 },
];
const REMOVE = [
  { id: 'rm-other', n: 'Verwijderen: lashes van andere salon', s: 'Lashes van andere salon', p: 10, m: 20 },
  { id: 'rm-own', n: 'Verwijderen: lashes van mijn salon', s: 'Lashes van mijn salon', p: 5, m: 15 },
];
const RULES = [
  'Graag zonder oogmake-up, mascara en crème rondom de ogen naar je afspraak komen.',
  'Heb je wimperextensions van een andere styliste? Geef dit vooraf aan. Het verwijderen van de extensions brengt extra kosten met zich mee.',
  'Kun je niet naar je afspraak komen? Meld dit minimaal 24 uur van tevoren.',
  'Bij afmelden of verplaatsen minder dan 24 uur voor de afspraak wordt 50% van de behandeling in rekening gebracht. Bij niet komen opdagen wordt 100% van de behandeling in rekening gebracht.',
  'Ben je meer dan 15 minuten te laat? Dan kan je afspraak komen te vervallen. De kosten van de behandeling kunnen in rekening worden gebracht.',
  'Betaling vindt direct na de behandeling plaats en kan contant worden voldaan.',
];
const CARE = [
  ['24u', 'eerste 24 uur wimpers niet in aanraking laten komen met water', 'drop'],
  ['24u', 'eerste 24 uur niet onder de zonnebank', 'sun'],
  ['', 'wimpers niet schoonmaken met olies, gebruik olievrije make-up remover', 'bottle'],
  ['', 'wimpers dagelijks wassen met water', 'wash'],
  ['', 'niet aan je wimpers zitten', 'hand'],
];
// bijschriften zijn mijn lezing van de foto's
const GALLERY = [
  ['volume-3', 'Wimperextensions', 'ext'], ['lift-6', 'Lashlift', 'lift'], ['brow-lam', 'Brow lamination', 'brow'], ['volume-1', 'Wimperextensions', 'ext'],
  ['lift-brow-3', 'Lashlift en wenkbrauwen', 'lift brow'], ['volume-grey', 'Wimperextensions', 'ext'], ['lift-4', 'Lashlift', 'lift'], ['volume-5', 'Wimperextensions', 'ext'],
  ['lift-brow-4', 'Lashlift en wenkbrauwen', 'lift brow'], ['volume-8', 'Wimperextensions', 'ext'], ['lift-1', 'Lashlift', 'lift'], ['lift-brow-2', 'Lashlift en wenkbrauwen', 'lift brow'],
];

const img = (n, ext = 'webp') => `/assets/img/${n}.${ext}`;
const eur = (p) => `€${p},-`;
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
  home: S(`<path d="M4 11 12 4l8 7v9H4Z" ${st}/><path d="M10 20v-5h4v5" ${st}/>`),
  cert: S(`<rect x="4" y="3.5" width="16" height="12" rx="1.5" ${st}/><circle cx="12" cy="15.5" r="3" ${st}/><path d="m10 18-1 3 3-1 3 1-1-3M8 7.5h8M8 10.5h5" ${st}/>`),
  eye: S(`<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" ${st}/><circle cx="12" cy="12" r="2.8" ${st}/>`),
  drop: S(`<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z" ${st}/><path d="m4 4 16 16" ${st}/>`),
  sun: S(`<circle cx="12" cy="12" r="4" ${st}/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" ${st}/>`),
  bottle: S(`<path d="M9 3h6v3l2 3v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9l2-3Z" ${st}/><path d="M7 13h10" ${st}/>`),
  wash: S(`<path d="M7 9c0-3 2.5-5 5-5s5 2 5 5" ${st}/><path d="M8 14v2M12 13v3M16 14v2M10 18v2M14 18v2" ${st}/>`),
  hand: S(`<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V11m0-5.5a1.5 1.5 0 0 1 3 0V11m0-4a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-1.6-2.8a1.4 1.4 0 0 1 2.4-1.4L8 15" ${st}/><path d="m3 3 18 18" ${st}/>`),
  cash: S(`<rect x="2.5" y="6" width="19" height="12" rx="2" ${st}/><circle cx="12" cy="12" r="2.6" ${st}/>`),
  minus: S(`<path d="M5 12h14" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
  heart: S('<path fill="currentColor" d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/>'),
};
// een "fan": zoals een Russian volume-waaiertje, getekend met CSS
const fan = (n, cls = '') => `<span class="fan ${cls}" style="--n:${n}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>`;
const logoLayers = (n) => Array.from({ length: n }, (_, i) => `<img class="lp3d__l" src="${img('lp-ink', 'png')}" alt="" width="840" height="745" style="--z:${i}">`).join('');

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f4f1ec">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top"><img src="${img('logo')}" alt="" width="44" height="44"><span>Lash perfection</span></a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#prijzen">Prijzen</a><a href="#werk">Werk</a><a href="#huisregels">Huisregels</a><a href="#nazorg">Nazorg</a></nav>
    <a class="btn btn--ink btn--sm" href="#boeken">${I.cal}<span>Plan <span class="hide-xs">je afspraak</span></span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="silk" aria-hidden="true"></div>
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">Wimperextensions by Lea · ${site.place}</p>
      <h1 class="hero__h" id="hero-h"><span class="hero__w">Lash</span><span class="script hero__s">perfection</span><span class="sr"> · </span><span class="hero__sub">Lashextensions | Lashlift | Browlamination</span></h1>
      <p class="hero__lead">Wimperextensions one by one of Russian volume, een lashlift voor je eigen wimpers en brow lamination. Gecertificeerd en home based in ${site.place}. Kies je behandeling en plan direct je afspraak, zonder eerst te DM'en.</p>
      <div class="hero__cta"><a class="btn btn--ink" href="#boeken">${I.cal}<span>Plan je afspraak</span></a><a class="btn btn--line" href="#prijzen"><span>Bekijk de prijzen</span>${I.arrow}</a></div>
      <ul class="facts"><li>${I.pin}The Netherlands, ${site.place}</li><li>${I.cert}Gecertificeerd</li><li>${I.home}Home based</li></ul>
    </div>
    <div class="stage" aria-hidden="true">
      <div class="stage__tilt" data-tilt>
        <div class="card3d"><div class="card3d__in">
          <div class="lp3d">${logoLayers(7)}</div>
        </div></div>
        <figure class="pol pol--a"><img src="${img('volume-3')}" alt="" width="620" height="820"><figcaption>volume</figcaption></figure>
        <figure class="pol pol--b"><img src="${img('lift-6')}" alt="" width="620" height="820"><figcaption>lashlift</figcaption></figure>
        ${fan(7, 'fan--hero')}
      </div>
    </div>
  </div>
  <div class="ribbon" aria-hidden="true"><div class="ribbon__t">${Array.from({ length: 2 }, () => ['Lashextensions', 'One by one', 'Russian volume', 'Lashlift', 'Browlamination', 'Good lashes. good mood.', 'Rijssen'].map((w) => `<span>${w}</span>${I.spark}`).join('')).join('')}</div></div>
</section>`;

const row = (id, label, p, small = '') => `<li><button type="button" class="prow" data-pick="${id}"><span>${label}${small ? `<small>${small}</small>` : ''}</span><b>${eur(p)}</b><i class="prow__go">${I.cal}<span class="sr">Plan</span></i></button></li>`;
const prices = `<section class="section prices" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap">
    <div class="head head--c reveal"><h2 class="title" id="pr-h">Price <span class="script">list</span></h2>
      <p class="lead">Alle behandelingen en prijzen op een rij, zoals in mijn highlight. Tik op een behandeling en je plant hem meteen in de agenda.</p></div>
    <div class="pgrid">
      <article class="pcard pcard--wide reveal" data-tilt aria-labelledby="ext-h">
        <figure class="pcard__img"><img src="${img('volume-1')}" alt="Wimperextensions met volume" width="620" height="820" loading="lazy"></figure>
        <div class="pcard__body">
          <p class="eyebrow">Wimperextensions</p><h3 class="pcard__h" id="ext-h">One by one <span class="amp">of</span> Russian volume</h3>
          <div class="versus">
            <div class="vs"><span class="vs__eye">${fan(1, 'fan--one')}${fan(1, 'fan--one')}${fan(1, 'fan--one')}</span><p><b>One by one</b> Eén extension op elke natuurlijke wimper. Een natuurlijk, verzorgd resultaat: je eigen wimpers, maar langer en voller.</p></div>
            <div class="vs"><span class="vs__eye">${fan(5, 'fan--rv')}${fan(5, 'fan--rv')}${fan(5, 'fan--rv')}</span><p><b>Russian volume</b> Op elke wimper een handgemaakt waaiertje van meerdere superdunne extensions. Zachter en voller, met meer volume.</p></div>
          </div>
          <table class="ptable"><caption class="sr">Prijzen wimperextensions</caption>
            <thead><tr><th scope="col"><span class="sr">Behandeling</span></th><th scope="col">One by one</th><th scope="col">Russian volume</th></tr></thead>
            <tbody>${['Nieuwe set', 'Opvullen 2 weken', 'Opvullen 3 weken'].map((n, i) => `<tr><th scope="row">${n.toUpperCase()}</th>${[LASH[i], LASH[i + 3]].map((t) => `<td><button type="button" class="pbtn" data-pick="${t.id}" aria-label="${t.g}, ${n}, ${eur(t.p)}: plan deze behandeling">${eur(t.p)}</button></td>`).join('')}</tr>`).join('')}</tbody>
          </table>
          <p class="fine">Opvullen houdt je set mooi vol. Plan je opvulafspraak na 2 of 3 weken.</p>
          <h4 class="pcard__sub">Verwijderen</h4>
          <ul class="plist">${REMOVE.map((r) => `<li><span>${r.s.toUpperCase()}</span><b>${eur(r.p)}</b></li>`).join('')}</ul>
          <p class="fine">Heb je extensions van een andere styliste? Geef dit vooraf aan: dat kan gewoon bij het plannen.</p>
        </div>
      </article>
      <article class="pcard reveal" style="--i:1" data-tilt aria-labelledby="lift-h">
        <figure class="pcard__img"><img src="${img('lift-4')}" alt="Lashlift: eigen wimpers gekruld en opgetild" width="620" height="820" loading="lazy"></figure>
        <div class="pcard__body">
          <p class="eyebrow">Je eigen wimpers</p><h3 class="pcard__h" id="lift-h">Lashlift</h3>
          <p>Je eigen wimpers worden vanaf de basis opgetild en in een mooie krul gezet. Geen extensions, geen wimperkruller nodig: je ogen lijken groter en opener. Met tint krijgen je wimpers er ook nog een donkere kleur bij.</p>
          <ul class="plist plist--btn">${row('lift', 'LASHLIFTING', 30)}${row('lift-tint', 'LASHLIFT + TINT', 35)}</ul>
        </div>
      </article>
      <article class="pcard reveal" style="--i:2" data-tilt aria-labelledby="brow-h">
        <figure class="pcard__img"><img src="${img('lift-brow-3')}" alt="Verzorgde, gelamineerde wenkbrauwen" width="620" height="820" loading="lazy"></figure>
        <div class="pcard__body">
          <p class="eyebrow">Wenkbrauwen</p><h3 class="pcard__h" id="brow-h">Brow lamination</h3>
          <p>Je wenkbrauwharen worden in model gezet, zodat ze voller en strakker ogen. Bij brow lamination zijn shapen en verven inbegrepen. Liever alleen in model of een kleurtje? Dat kan ook los, en het combineert goed met een lash-behandeling.</p>
          <ul class="plist plist--btn">${BROW.map((b) => row(b.id, b.n.toLowerCase() + (b.note ? ` (${b.note})` : ''), b.p)).join('')}</ul>
        </div>
      </article>
    </div>
  </div>
</section>`;

const work = `<section class="section work" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="work__top">
      <div class="reveal"><p class="eyebrow eyebrow--l">My work</p><h2 class="title title--l" id="wk-h">Good lashes. <span class="script">good mood.</span></h2>
        <p class="lead lead--l">Van een natuurlijke lashlift tot een volle volume set. Een greep uit mijn werk; meer zie je op Instagram.</p>
        <div class="filters" role="group" aria-label="Filter het werk" data-filters><button type="button" class="chip" data-f="all" aria-pressed="true">Alles</button><button type="button" class="chip" data-f="ext" aria-pressed="false">Extensions</button><button type="button" class="chip" data-f="lift" aria-pressed="false">Lashlift</button><button type="button" class="chip" data-f="brow" aria-pressed="false">Brows</button></div></div>
      <figure class="room reveal" data-tilt><img src="${img('salon')}" alt="De behandelruimte van Lash Perfection, met behandelstoel en het LP-logo" width="620" height="820" loading="lazy"><figcaption><span class="script">home based</span> salon in ${site.place}</figcaption></figure>
    </div>
    <ul class="gal" data-gal>${GALLERY.map(([g, t, c], i) => `<li class="gal__i reveal" style="--i:${i % 4}" data-c="${c}"><figure><img src="${img(g)}" alt="${t}" width="620" height="820" loading="lazy"><figcaption>${t}</figcaption></figure></li>`).join('')}</ul>
    <blockquote class="quote reveal"><p>Full-Time Lash artist.<br>Part-Time therapist.</p><cite>Lashperfection</cite></blockquote>
    <p class="center"><a class="btn btn--light" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op Instagram</span></a></p>
  </div>
</section>`;

const rules = `<section class="section rules" id="huisregels" aria-labelledby="hr-h">
  <div class="wrap rules__grid">
    <div class="paper reveal" data-tilt>
      <h2 class="paper__h" id="hr-h">huisregels <span class="script">salon</span></h2>
      <ul class="rlist">${RULES.map((r, i) => `<li style="--i:${i}">${r}</li>`).join('')}</ul>
      <p class="paper__p">Door een afspraak te maken, ga je akkoord met bovenstaande huisregels.</p>
      <p class="paper__p">Bedankt voor jullie begrip en vertrouwen! <span class="heart">${I.heart}</span></p>
    </div>
    <div class="rules__side reveal" style="--i:1">
      <p class="eyebrow">In het kort</p>
      <dl class="sum"><div><dt>Afmelden of verplaatsen</dt><dd>tot 24 uur vooraf</dd></div><div><dt>Binnen 24 uur</dt><dd>50%</dd></div><div><dt>Niet komen opdagen</dt><dd>100%</dd></div><div><dt>Meer dan 15 min te laat</dt><dd>kan vervallen</dd></div><div><dt>Betalen</dt><dd>contant, na de behandeling</dd></div></dl>
      <p class="fine">Afmelden of verplaatsen doe je met één klik vanuit je bevestiging. Het systeem houdt zich aan deze regels.</p>
    </div>
  </div>
</section>`;

const care = `<section class="section care" id="nazorg" aria-labelledby="ac-h">
  <div class="wrap care__grid">
    <div class="dial reveal" aria-hidden="true"><div class="dial__tilt"><div class="dial__ring"></div><div class="dial__face"><b>24</b><span>uur</span></div>${fan(9, 'fan--dial')}</div></div>
    <div class="paper paper--care reveal" style="--i:1" data-tilt>
      <h2 class="paper__h" id="ac-h">after <span class="script">care</span></h2>
      <ul class="clist">${CARE.map(([b, t, ic], i) => `<li style="--i:${i}">${I[ic]}<span>${t}</span>${b ? `<em>${b}</em>` : ''}</li>`).join('')}</ul>
    </div>
    <aside class="before reveal" style="--i:2" aria-labelledby="bf-h">
      <h3 id="bf-h">${I.eye}Voor je afspraak</h3>
      <p>${RULES[0]}</p>
      <p>Heb je nog extensions van een andere styliste? Vink het aan bij het plannen, dan plan ik er tijd voor in.</p>
    </aside>
  </div>
</section>`;

const opt = (name, t, label, small) => `<label class="opt"><input type="${name === 'brow' ? 'checkbox' : 'radio'}" name="${name}" value="${t.id}"><span><b>${label}</b><small>${small}</small><em>${eur(t.p)}</em></span></label>`;
const mins = (m) => (m >= 60 ? `± ${String(m / 60).replace('.', ',')} uur` : `± ${m} min`);
const book = `<section class="section book" id="boeken" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Afspraak</p><h2 class="title" id="bk-h">Plan je afspraak <span class="script">direct online</span></h2>
      <p class="lead">Kies je behandeling, zie meteen prijs en duur en pak een vrij moment in de agenda. Je afspraak staat direct vast, zonder eerst te DM'en.</p></div>
    <p class="nojs-only fine">Online plannen werkt met JavaScript. Je kunt ook een <a href="${dm}">DM sturen op Instagram</a>.</p>
    <div class="book__grid" data-bookwrap>
      <form class="bform" id="bf" novalidate data-book>
        <fieldset class="field"><legend><span class="step">1</span>Wimpers</legend>
          ${['One by one', 'Russian volume', 'Lashlift'].map((g) => `<p class="grp">${g}</p><div class="opts">${LASH.filter((t) => t.g === g).map((t) => opt('lash', t, t.n, mins(t.m))).join('')}</div>`).join('')}
          <div class="opts opts--one"><label class="opt opt--none"><input type="radio" name="lash" value=""><span><b>Geen, alleen wenkbrauwen</b></span></label></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">2</span>Wenkbrauwen <small>(optioneel)</small></legend>
          <div class="opts">${BROW.map((t) => opt('brow', t, t.n, `${t.note ? `${t.note} · ` : ''}${mins(t.m)}`)).join('')}</div>
          <p class="fine" data-brow-hint>Brow lamination is inclusief shapen en verven.</p>
        </fieldset>
        <fieldset class="field" data-rm-field><legend><span class="step">3</span>Heb je nu extensions?</legend>
          <div class="opts opts--3"><label class="opt"><input type="radio" name="takeoff" value="" checked><span><b>Nee</b><small>niets te verwijderen</small></span></label>${REMOVE.map((r) => `<label class="opt"><input type="radio" name="takeoff" value="${r.id}"><span><b>Ja, ${r.id === 'rm-own' ? 'van Lash Perfection' : 'van een andere salon'}</b><small>verwijderen · ${mins(r.m)}</small><em>+${eur(r.p)}</em></span></label>`).join('')}</div>
          <p class="fine" data-rm-hint>Kies je opvullen? Dan blijft je eigen set gewoon zitten.</p>
        </fieldset>
        <fieldset class="field"><legend><span class="step">4</span>Dag en tijd</legend>
          <div class="days" data-days role="radiogroup" aria-label="Kies een dag"></div>
          <div class="days__nav"><button type="button" class="round" data-wk="-1" aria-label="Vorige week">${I.arrowL}</button><span data-wk-l aria-live="polite"></span><button type="button" class="round" data-wk="1" aria-label="Volgende week">${I.arrow}</button></div>
          <div class="slots" data-slots role="radiogroup" aria-label="Kies een tijd"></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">5</span>Jouw gegevens</legend>
          <div class="row"><label class="sub"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="sub"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
          <div class="row"><label class="sub"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label><label class="sub"><span>Wens <small>(optioneel)</small></span><input name="note" placeholder="bijv. natuurlijk, of juist vol"></label></div>
          <label class="chk chk--rules"><input type="checkbox" name="rules" required><span>Ik heb de <a href="#huisregels">huisregels</a> gelezen en ga akkoord.</span></label>
        </fieldset>
      </form>
      <aside class="side" aria-label="Je afspraak">
        <div class="appt" data-tilt>
          <div class="appt__top"><img src="${img('lp-white', 'png')}" alt="" width="64" height="57"><span>Afspraak</span></div>
          <p class="appt__t" data-a-treat>Kies een behandeling</p><p class="appt__x" data-a-extras></p>
          <div class="appt__when"><div><span>Datum</span><b data-a-date>–</b></div><div><span>Tijd</span><b data-a-time>–</b></div><div><span>Duur</span><b data-a-dur>–</b></div></div>
          <p class="appt__tot"><span>Totaal</span><b data-total>€0,-</b></p>
          <p class="appt__place">${I.cash}Contant, direct na de behandeling</p>
        </div>
        <p class="notice" data-notice role="status" hidden></p>
        <p class="err" data-error role="alert"></p>
        <button class="btn btn--ink btn--full" type="submit" form="bf" data-send>${I.check}<span>Bevestig mijn afspraak</span></button>
        <p class="fine">Home based in ${site.place}: het adres staat in je bevestiging. Afmelden of verplaatsen kan kosteloos tot 24 uur vooraf.</p>
      </aside>
    </div>
    <div class="done" data-done hidden tabindex="-1">
      <div class="done__seal">${I.check}</div><p class="eyebrow">Afspraak bevestigd</p>
      <h3 class="title done__h">Tot dan, <span class="script" data-d-name></span></h3><p>Afspraaknummer <b data-d-ref></b></p>
      <dl class="done__sum" data-d-sum></dl>
      <p class="done__tip">${I.eye}<span>Kom graag zonder oogmake-up, mascara en crème rondom de ogen.</span></p>
      <p class="fine">Je krijgt een bevestiging per e-mail met het adres in ${site.place}, en de dag ervoor een herinnering.</p>
      <div class="done__btns"><button type="button" class="btn btn--ink" data-ics>${I.cal}<span>Zet in mijn agenda</span></button><button type="button" class="btn btn--ink" data-refill hidden>${I.spark}<span>Plan meteen je opvulafspraak</span></button><button type="button" class="btn btn--line" data-move><span>Verplaatsen</span></button><button type="button" class="btn btn--line" data-cancel><span>Afmelden</span></button><button type="button" class="btn btn--line" data-again><span>Nog een afspraak</span></button></div>
    </div>
    <details class="backstage reveal" data-backstage><summary>${I.spark}<span>Kijkje achter de schermen: zo ziet Lea de agenda</span></summary>
      <div class="backstage__in"><p class="fine">In de live-versie ziet Lea hier elke afspraak: de behandeling, of er nog extensions af moeten (en van welke salon), en de contactgegevens.</p><ul class="inbox" data-inbox><li class="inbox__empty">Nog geen afspraken in deze demo. Plan hierboven een afspraak.</li></ul></div>
    </details>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in"><img src="${img('lp-white', 'png')}" alt="Lash perfection, wimperextensions by Lea" width="200" height="177">
  <p class="foot__tag">Lashextensions | Lashlift | Browlamination</p>
  <nav aria-label="Contact"><a href="#boeken">${I.cal}Plan je afspraak</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a><a href="#huisregels">${I.home}Huisregels</a><a href="#nazorg">${I.eye}Nazorg</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Lash perfection · Home based in ${site.place} · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const items = Object.fromEntries([
  ...LASH.map((t) => [t.id, { n: t.g === 'Lashlift' ? t.n : `${t.g} · ${t.n}`, p: t.p, m: t.m, k: t.g === 'Lashlift' ? 'lift' : t.id.endsWith('new') ? 'new' : 'refill' }]),
  ...BROW.map((t) => [t.id, { n: t.n + (t.note ? ` (${t.note})` : ''), p: t.p, m: t.m, k: 'brow' }]),
  ...REMOVE.map((t) => [t.id, { n: t.n, p: t.p, m: t.m, k: 'rm' }]),
]);
const data = { hours: HOURS, place: site.place, items };
const index = `${head('Lash perfection · Wimperextensions, lashlift en brow lamination in Rijssen', 'Lash perfection, wimperextensions by Lea: one by one, Russian volume, lashlift en brow lamination. Gecertificeerd en home based in Rijssen. Bekijk de prijzen, huisregels en nazorg en plan direct online je afspraak.')}
<body>
${nav}
<main id="main">
${hero}
${prices}
${work}
${rules}
${care}
${book}
</main>
${footer}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="lp-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · Lash perfection', 'Deze pagina bestaat niet.')}<body><main class="lost"><img src="${img('lp-ink', 'png')}" alt="Lash perfection logo" width="240" height="213"><h1 class="title">Deze pagina <span class="script">bestaat niet</span></h1><a class="btn btn--ink" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
