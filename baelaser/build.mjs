// Bouwt ./public voor BaeLaser (laserclinic, Enschede). Gebruik: npm run build
// Bron: Instagram @baelaser (profiel, grid met prijsposts, highlights INFORMATIE, BaeLaser en CLIËNT REVIEW), zie bron/.
// CONCEPT: openingstijden en bezette tijden zijn een voorbeeld. De voor/na-schuif is een illustratie.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'BaeLaser', instagram: 'baelaser', phone: '+31 6 38714353', whatsapp: '31638714353', facebook: 'https://www.facebook.com/search/top?q=BaeLaser',
  area: "Enschede · 't Zwering",
  closed: [0], slots: ['10:00', '11:00', '13:00', '14:00', '15:30', '16:30', '18:00', '19:00'],
  full: ['2026-12-19', '2026-12-22', '2027-01-08'],
};
// Prijsposts (vastgepind) en bio
const FULL = { n: 'Full body', sessions: 6, price: 749, note: 'Hele lichaam, excl. gezicht' };
const MIX = { 3: 75, 4: 95, 5: 110, 6: 120 };
const ZONES = [['oksels', 'Oksels'], ['armen', 'Armen'], ['buik', 'Buik'], ['bovenrug', 'Bovenrug'], ['onderrug', 'Onderrug'], ['bikinilijn', 'Bikinilijn'], ['schaamstreek', 'Schaamstreek'], ['bovenbenen', 'Bovenbenen'], ['onderbenen', 'Onderbenen']];
const FACE = [['wenkbrauwen', 'Tussen de wenkbrauwen', 20], ['bovenlip', 'Bovenlip', 20], ['kin', 'Kin', 20], ['wangen', 'Wangen', 25], ['bakkebaarden', 'Bakkebaarden', 25], ['gezicht', 'Hele gezicht', 80]];
const OKSELS = { was: 35, now: 24.99, until: '2026-12-31' };
// Post "na 2/3/4/5 behandelingen" + review "na 6 behandelingen uitbehandeld"
const STEPS = [
  [1, 'De eerste behandeling', 'Je maakt kennis, Babet stemt de laser af op jouw huid en haar. Na ±14 dagen vallen de eerste haartjes vanzelf uit.'],
  [2, 'Na 2 behandelingen', 'Er kunnen kleine kale plekjes zichtbaar worden.'],
  [3, 'Na 3 behandelingen', 'Het verschil wordt voor de meesten duidelijk zichtbaar.'],
  [4, 'Na 4 behandelingen', 'Aanzienlijk minder haargroei en onregelmatige kale zones.'],
  [5, 'Na 5 behandelingen', 'De haargroei is bij veel mensen sterk verminderd.'],
  [6, 'Na 6 behandelingen', '“Inmiddels ben ik klaar met de behandelingen en erg tevreden met het resultaat.” Helemaal uitbehandeld en haar vrij.'],
];
const PRE = ['Vermijd zon & zonnebank 4–6 weken vooraf. Gebruik SPF30 bij zon.', 'Niet waxen of bleken 6 weken vooraf, scheren mag!', 'Scheer 1–2 dagen van tevoren, kleine stoppels moeten zichtbaar blijven.', 'Geen make-up, lotions of deodorant op de dag zelf.', 'Draag losse kleding (bij bikinilijn: lichtgekleurde string).', 'Geen alcohol 24–48 uur vooraf.'];
const POST = [['48 uur vermijden', ['Zwemmen, sauna & warme baden', 'Intensief sporten', 'Alcohol', 'Douchen mag: lauw water + milde zeep']],
  ['Huid & kleding', ['Niet scrubben', '24 uur geen deodorant bij okselbehandeling', '24 uur geen make-up bij gezichtsbehandeling', '2 dagen losse kleding dragen']],
  ['Belangrijk', ['Niet krabben of plukken', 'Haartjes vallen vanzelf uit (±14 dagen)', 'Roodheid/bultjes = normaal en verdwijnt binnen 24 uur']],
  ['Haar & verzorging', ['Scheren mag', 'Waxen/epileren niet toegestaan', 'Drink voldoende water']]];
const REVIEWS = [
  ['Ik kwam begin dit jaar voor het eerst bij Baelaser. Ik wilde mijn oksels (om medische redenen) laten laseren. Vanaf afspraak nr 1 kreeg ik door haar kennis het gevoel dat ik aan het juiste adres was. Een comfortabele stoel in een gezellige, maar professionele ruimte zorgden ervoor dat ik mij ontspannen voelde. Babet is vriendelijk en rustig waardoor een afspraak nooit gehaast voelde. Inmiddels ben ik klaar met de behandelingen en erg tevreden met het resultaat. Dankjewel!!', 'Oksels · 6 behandelingen'],
  ['Een mooie en sfeervolle praktijk waar ik me direct welkom voelde. De uitleg was helder en de interactie prettig. Babet is professioneel, maar blijft tegelijkertijd heel laagdrempelig en warm!', 'Cliënt review'],
  ['Een mooie salon, ik voelde me gelijk op me gemak, babet is een professionele en gezellige meid, zeker een aanrader 💗', 'Cliënt review'],
  ['Ik ben al geweest bij Baelaser, vond het spannend maar dat was onnodig. Pijnloos en goed. Aanrader dus!', 'Cliënt review'],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const eur = (n) => `€${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')}`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`), close: S(`<path d="M6 6l12 12M18 6 6 18" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  fb: S('<path fill="currentColor" d="M13.5 21v-7.5H16l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4A21 21 0 0 0 14.3 4C12 4 10.5 5.4 10.5 7.9v2.6H8v3h2.5V21h3Z"/>'),
  wa: S('<path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/>'),
  phone: S('<path fill="currentColor" d="M6.6 2.6 9 2l2 4.7-1.8 1.5a11 11 0 0 0 6.6 6.6l1.5-1.8L22 15l-.6 2.4A3 3 0 0 1 18.5 20 16.5 16.5 0 0 1 4 5.5a3 3 0 0 1 2.6-2.9Z"/>'),
  pin: S('<path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2Z"/>'),
  spark: S('<path d="M12 3c.5 4.2 2.8 6.5 7 7-4.2.5-6.5 2.8-7 7-.5-4.2-2.8-6.5-7-7 4.2-.5 6.5-2.8 7-7Z" fill="currentColor"/>'),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4L19 7" ${st}/>`), heart: S(`<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" ${st}/>`),
  sun: S(`<circle cx="12" cy="12" r="4" ${st}/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" ${st}/>`),
  snow: S(`<path d="M12 2.5v19M4 7l16 10M4 17 20 7M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" ${st}/>`),
  bolt: S(`<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6l1-8Z" ${st}/>`), leaf: S(`<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Zm0 0 7-7" ${st}/>`),
};
const logo = (cls = '') => `<span class="logo ${cls}"><span class="logo__b">BaeLaser</span> <span class="logo__s">Laser clinic</span></span>`;

// body figure for mix & match: base shapes + zone shapes (front and back)
const base = (x) => `<g class="fig__base"><circle cx="${x + 60}" cy="22" r="13"/><rect x="${x + 54}" y="33" width="12" height="9" rx="3"/><rect x="${x + 38}" y="40" width="44" height="80" rx="15"/><rect x="${x + 21}" y="44" width="13" height="80" rx="6.5" transform="rotate(6 ${x + 27} 44)"/><rect x="${x + 86}" y="44" width="13" height="80" rx="6.5" transform="rotate(-6 ${x + 92} 44)"/><rect x="${x + 40}" y="114" width="19" height="132" rx="9"/><rect x="${x + 61}" y="114" width="19" height="132" rx="9"/></g>`;
const legs = (x) => `<path data-z="bovenbenen" d="M${x + 41} 124h17v54h-17z M${x + 62} 124h17v54h-17z"/><path data-z="onderbenen" d="M${x + 41} 182h17v60h-17z M${x + 62} 182h17v60h-17z"/>`;
const figure = `<svg class="fig" viewBox="0 0 250 252" aria-hidden="true" data-fig>
  ${base(0)}${base(130)}
  <g class="fig__z">
    <ellipse data-z="oksels" cx="40" cy="52" rx="4" ry="7"/><ellipse data-z="oksels" cx="80" cy="52" rx="4" ry="7"/>
    <rect data-z="armen" x="22" y="62" width="11" height="58" rx="5.5" transform="rotate(6 27 44)"/><rect data-z="armen" x="87" y="62" width="11" height="58" rx="5.5" transform="rotate(-6 92 44)"/>
    <rect data-z="buik" x="44" y="70" width="32" height="34" rx="8"/>
    <path data-z="bikinilijn" d="M43 106 60 121 77 106 77 111 60 126 43 111Z"/>
    <path data-z="schaamstreek" d="M53 108h14l-7 10Z"/>
    ${legs(0)}
    <rect data-z="bovenrug" x="170" y="44" width="40" height="36" rx="10"/><rect data-z="onderrug" x="170" y="83" width="40" height="28" rx="8"/>
    <rect data-z="armen" x="152" y="62" width="11" height="58" rx="5.5" transform="rotate(6 157 44)"/><rect data-z="armen" x="217" y="62" width="11" height="58" rx="5.5" transform="rotate(-6 222 44)"/>
    ${legs(130)}
  </g>
  <text x="60" y="251">voor</text><text x="190" y="251">achter</text>
</svg>`;

const head = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>BaeLaser · Laserontharing in Enschede · Full body 6 behandelingen €749</title>
<meta name="description" content="BaeLaser laser clinic in Enschede: laserontharing met de High Power Diode Laser 4-Wave Pro. Full body 6 behandelingen €749, Mix &amp; Match vanaf €75 en gezichtszones vanaf €20. Boek direct je afspraak.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#1b2350">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo()}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#prijzen">Prijzen</a><a href="#laser">Diode laser</a><a href="#resultaat">Voor/na</a><a href="#reviews">Reviews</a></nav>
  <a class="btn btn--navy btn--sm nav__cta" href="#boeken"><span>Boek je afspraak</span></a>
</header>`;

const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="laser" data-laser aria-hidden="true"></canvas>
    <div class="hero__copy">
      <p class="eyebrow">${I.spark}Laserontharing · Enschede</p>
      <h1 class="hero__title"><span class="sr-only">BaeLaser: </span><span class="ln"><span>Zeg vaarwel</span></span> <span class="ln"><span>tegen <em>scheren.</em></span></span></h1>
      <p class="hero__lead">Hallo zijdezachte, gladde huid. Zonder harsen, ingegroeide haartjes of irritatie. Met de High Power Diode Laser 4-Wave Pro, in een rustige, stijlvolle praktijk.</p>
      <div class="hero__actions"><a class="btn btn--navy magnetic" href="#boeken">${I.cal}<span>Boek je afspraak</span></a><a class="btn btn--line magnetic" href="#prijzen"><span>Bekijk prijzen</span></a></div>
      <p class="hero__deal"><b>Full body</b> 6 behandelingen <span>€749</span></p>
    </div>
    <div class="session" data-session-box aria-hidden="true"><p class="session__n">Behandeling <b data-session-n>1</b> / 6</p><p class="session__t" data-session-t>${STEPS[0][2]}</p><i class="session__bar"><i data-session-bar></i></i></div>
    <p class="hero__ill" aria-hidden="true">Illustratie</p>
  </div>
</section>`;

const usp = `<ul class="usp" aria-label="Waarom BaeLaser">${[[I.leaf, 'Zacht voor de huid'], [I.bolt, 'Sneller resultaat'], [I.check, 'Langdurig resultaat'], [I.heart, 'Zelfvertrouwen op elk moment']].map(([i, t]) => `<li>${i}<span>${t}</span></li>`).join('')}</ul>`;

const prices = `<section class="section pr" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Pakketten &amp; prijzen</p><h2 class="title" id="pr-h">Kies je pakket, <em>zie je prijs.</em></h2></div>
      <p class="lead">Full body, je eigen Mix &amp; Match of losse zones in het gezicht. Alle prijzen zoals Babet ze deelt, en je keuze gaat direct mee in je afspraak.</p></div>
    <div class="tabs" role="tablist" aria-label="Pakketten">${[['full', 'Full body'], ['mix', 'Mix &amp; Match'], ['face', 'Gezicht'], ['oksels', 'Oksels actie']].map(([id, t], i) => `<button class="tab" role="tab" type="button" id="tab-${id}" aria-controls="pane-${id}" aria-selected="${!i}" data-tab="${id}">${t}</button>`).join('')}</div>
    <div class="panes">
      <article class="pane pane--full" role="tabpanel" id="pane-full" aria-labelledby="tab-full">
        <div class="pane__big"><p class="eyebrow">Actie · 6 behandelingen</p><p class="big"><span>€</span>749</p><p class="pane__per">Per behandeling ${eur(Math.round(FULL.price / FULL.sessions * 100) / 100)}</p></div>
        <div><h3 class="pane__h">Full body laserontharing</h3><p>${FULL.note}. Zeg vaarwel tegen scheren, harsen en irritatie: kies voor een zachte, gladde huid, het hele jaar door.</p>
          <ul class="ticks">${['6 behandelingen, hele lichaam', 'Excl. gezicht (los te boeken vanaf €20)', 'Betalen in 2 keer mogelijk bij grotere bedragen'].map((t) => `<li>${I.check}${t}</li>`).join('')}</ul>
          <button class="btn btn--navy" type="button" data-book="full">${I.cal}<span>Boek full body</span></button></div>
      </article>
      <article class="pane pane--mix" role="tabpanel" id="pane-mix" aria-labelledby="tab-mix">
        <div class="mix">
          <div class="mix__fig">${figure}</div>
          <div><h3 class="pane__h">Mix &amp; Match Laser Actie</h3><p>Stel zelf je zones samen: hoe meer zones je kiest, hoe meer voordeel je krijgt.</p>
            <fieldset class="zones"><legend class="sr-only">Kies je zones</legend>${ZONES.map(([id, n]) => `<label><input type="checkbox" name="zone" value="${id}"><span>${n}</span></label>`).join('')}</fieldset>
            <ul class="tiers" aria-label="Prijzen per behandeling">${Object.entries(MIX).map(([n, p]) => `<li data-tier="${n}"><b>${n} zones</b><span>${eur(p)}</span></li>`).join('')}</ul>
            <p class="mix__sum" aria-live="polite"><span data-mix-n>0 zones</span><b data-mix-p>Kies minimaal 3 zones</b></p>
            <p class="mix__hint" data-mix-hint></p>
            <p class="fine">Prijzen zijn per behandeling. Bovenbeen/onderbeen, bovenrug/onderrug en bikinilijn/schaamstreek gelden als 2 aparte zones.</p>
            <button class="btn btn--navy" type="button" data-book="mix">${I.cal}<span>Boek mijn Mix &amp; Match</span></button></div>
        </div>
      </article>
      <article class="pane pane--face" role="tabpanel" id="pane-face" aria-labelledby="tab-face">
        <div><h3 class="pane__h">Prijslijst gezicht per behandeling</h3><p>Voor vrouwen. Kies je zone en zie direct wat de 5+1 gratis pakketdeal je oplevert.</p>
          <div class="face" role="radiogroup" aria-label="Zone in het gezicht">${FACE.map(([id, n, p], i) => `<label><input type="radio" name="face" value="${id}"${i === 1 ? ' checked' : ''}><span><b>${n}</b><i>${eur(p)}</i></span></label>`).join('')}</div></div>
        <div class="deal"><p class="deal__h">5 + 1 gratis pakketdeal</p><p>Koop je een pakket? Dan krijg je één behandeling gratis.</p>
          <div class="deal__dots" data-deal-dots aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i${i === 5 ? ' class="free"' : ''}></i>`).join('')}</div>
          <p class="deal__calc"><span data-deal-was></span><b data-deal-now></b></p>
          <button class="btn btn--light" type="button" data-book="face">${I.cal}<span>Boek deze zone</span></button></div>
      </article>
      <article class="pane pane--ok" role="tabpanel" id="pane-oksels" aria-labelledby="tab-oksels">
        <figure class="pane__img"><img src="${img('laser-back')}" alt="Laserbehandeling met de diode laser" loading="lazy"></figure>
        <div><h3 class="pane__h">Oksels laserontharing</h3>
          <p class="was-now" data-oksels><s>${eur(OKSELS.was)}</s> <b>${eur(OKSELS.now)}</b> <span>per behandeling</span></p>
          <p data-oksels-note>Bij afname van 6 behandelingen. Actie geldig t/m 31 december 2026.</p>
          <button class="btn btn--navy" type="button" data-book="oksels">${I.cal}<span>Boek oksels</span></button></div>
      </article>
    </div>
    <div class="pay"><p class="pay__h">Betalen</p><p>Je betaalt niet meer per afspraak. <b>Kleinere bedragen</b> betaal je in één keer, <b>grotere bedragen</b> (zoals pakketten en meerdere behandelingen) mag je in 2 keer betalen.</p></div>
  </div>
</section>`;

const laser = `<section class="section lz" id="laser" aria-labelledby="lz-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow eyebrow--lt">Diode Ice</p><h2 class="title" id="lz-h">High Power Diode Laser <em>4-Wave Pro.</em></h2></div>
      <p class="lead">Hoogwaardige apparatuur in een rustige setting. Discreet, effectief en afgestemd op jouw huid: snel en vrijwel pijnloos.</p></div>
    <div class="lz__grid">
      <div class="xs" data-xs>
        <svg class="xs__svg" viewBox="0 0 420 300" aria-hidden="true">
          <defs><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3ff" stop-opacity=".95"/><stop offset="1" stop-color="#7fb7ff" stop-opacity="0"/></linearGradient></defs>
          <rect x="0" y="70" width="420" height="40" fill="#f1d5c4"/><rect x="0" y="110" width="420" height="90" fill="#eac3ae"/><rect x="0" y="200" width="420" height="100" fill="#f3dccb"/>
          <text x="12" y="94">opperhuid</text><text x="12" y="160">lederhuid</text><text x="12" y="250">onderhuid</text>
          ${[90, 170, 250, 330].map((x, i) => `<g class="xs__hair${i === 1 ? ' xs__hair--hit' : ''}" data-hair="${i}"><path d="M${x} 205c-6-20 4-40-2-62s3-60 0-90" /><ellipse cx="${x}" cy="208" rx="9" ry="13"/></g>`).join('')}
          <g class="xs__tip" data-tip><rect x="140" y="6" width="60" height="44" rx="10"/><rect x="150" y="46" width="40" height="12" rx="3" class="xs__ice"/></g>
          <path class="xs__beam" d="M152 58h36l18 150h-72Z" fill="url(#beam)"/>
        </svg>
        <ol class="xs__steps">${[['Koele kop op de huid', 'De “ice”-kop koelt je huid terwijl de laser zijn werk doet, zo blijft het comfortabel.'], ['Licht naar het haarzakje', 'Het licht gaat door de huid en wordt opgenomen door het pigment in het haartje.'], ['Haartje valt vanzelf uit', 'Het haarzakje wordt uitgeschakeld. Binnen ±14 dagen vallen de haartjes vanzelf uit.']].map(([h, t], i) => `<li><button type="button" class="xs__step" data-xs-step="${i}" aria-pressed="${!i}"><b>0${i + 1}</b><span>${h}</span></button><p>${t}</p></li>`).join('')}</ol>
      </div>
      <div class="lz__side">
        <figure class="lz__img"><img src="${img('laser-device')}" alt="De diode laser in gebruik bij BaeLaser" loading="lazy"></figure>
        <ul class="lz__facts">${[[I.snow, 'Diode Ice', 'Koelt tijdens de behandeling'], [I.bolt, '4-Wave Pro', 'Vier golflengtes in één laser'], [I.leaf, 'Vrijwel pijnloos', '“Vond het spannend maar dat was onnodig.”']].map(([i, b, t]) => `<li>${i}<span><b>${b}</b>${t}</span></li>`).join('')}</ul>
      </div>
    </div>
    <div class="care">
      <details class="care__d" open><summary><span>Voorzorg</span>Voorbereiding op je behandeling</summary><ul>${PRE.map((t) => `<li>${t}</li>`).join('')}</ul></details>
      <details class="care__d"><summary><span>Nazorg</span>Na je behandeling</summary><div class="care__cols">${POST.map(([h, l]) => `<div><p>${h}</p><ul>${l.map((t) => `<li>${t}</li>`).join('')}</ul></div>`).join('')}</div></details>
      <div class="care__sun">${I.sun}<p><b>Belangrijke reminder:</b> voor een veilige laserbehandeling mag de huid niet gebruind zijn. Houd 4–6 weken vóór je behandeling rekening met zon, zonnebank &amp; spray tan. Meld altijd gezondheidsveranderingen, medicijngebruik, huidproblemen, zwangerschap en zon/zonnebank/zelfbruiners.</p></div>
    </div>
  </div>
</section>`;

const result = `<section class="section rs" id="resultaat" aria-labelledby="rs-h">
  <div class="wrap rs__grid">
    <div>
      <p class="eyebrow">Voor / na</p><h2 class="title" id="rs-h">Zo gaat het, <em>behandeling na behandeling.</em></h2>
      <p class="lead">Sleep de schuif en kies een behandeling om te zien wat je kunt verwachten. Iedere huid is anders, het traject is gemiddeld 6 behandelingen.</p>
      <ol class="tl" data-tl>${STEPS.map(([n, h, t]) => `<li><button type="button" data-tl-n="${n}" aria-pressed="${n === 3}"><b>${n}</b><span>${h}</span></button><p>${t}</p></li>`).join('')}</ol>
    </div>
    <div class="ba reveal">
      <div class="ba__frame" data-ba style="--x:50%">
        <canvas class="ba__cv" data-ba-cv aria-hidden="true"></canvas>
        <span class="ba__lbl ba__lbl--l">Voor</span><span class="ba__lbl ba__lbl--r" data-ba-r>Na 3 behandelingen</span>
        <input class="ba__range" type="range" min="0" max="100" value="50" aria-label="Schuif tussen voor en na" data-ba-range>
        <i class="ba__handle" aria-hidden="true"></i>
      </div>
      <p class="fine ba__note">Illustratie op basis van Babets uitleg. Echte voor/na-foto's vind je in de highlight <a href="${ig}" target="_blank" rel="noopener">VOOR/NA op Instagram</a>.</p>
    </div>
  </div>
</section>`;

const salon = `<section class="section sl" id="salon" aria-labelledby="sl-h">
  <div class="wrap sl__grid">
    <div class="sl__pics"><figure class="sl__a reveal"><img src="${img('sign')}" alt="Het gouden BaeLaser Laser Clinic-bord op de deur" loading="lazy"></figure>
      <figure class="sl__b reveal"><img src="${img('salon-bed')}" alt="De behandelstoel met navy handdoeken en laserbril" loading="lazy"></figure>
      <figure class="sl__c reveal"><img src="${img('certificaat')}" alt="Certificaat opleiding Laserontharing van Babet" loading="lazy"></figure></div>
    <div><p class="eyebrow">Welkom bij BaeLaser</p><h2 class="title" id="sl-h">Persoonlijke aandacht, <em>perfecte zorg.</em></h2>
      <p class="lead">Welkom bij mijn laser clinic, waar persoonlijke aandacht en perfecte zorg samenkomen. Babet is gecertificeerd in laserontharing en neemt de tijd voor jou: in een gezellige maar professionele ruimte, zodat een afspraak nooit gehaast voelt.</p>
      <ul class="ticks">${['Gratis intake en proefbehandeling om kennis te maken', 'Opleiding Laserontharing met goed gevolg afgerond', 'Rustige, stijlvolle praktijk in Enschede, \'t Zwering'].map((t) => `<li>${I.check}${t}</li>`).join('')}</ul>
      <button class="btn btn--navy" type="button" data-book="intake">${I.cal}<span>Plan je gratis intake</span></button></div>
  </div>
</section>`;

const reviews = `<section class="section rv" id="reviews" aria-labelledby="rv-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Cliënt reviews</p><h2 class="title" id="rv-h">“Pijnloos en goed. <em>Aanrader dus!”</em></h2></div>
      <p class="lead">Uit de highlight CLIËNT REVIEW en de posts van BaeLaser, zonder namen.</p></div>
    <ul class="rvs">${REVIEWS.map(([q, w], i) => `<li class="rvc reveal${i ? '' : ' rvc--big'}" style="--d:${i * 0.08}s"><p class="rvc__h">Client Review</p><blockquote><p>${esc(q)}</p></blockquote><p class="rvc__w"><i aria-hidden="true"></i>${w}<i aria-hidden="true"></i></p></li>`).join('')}</ul>
  </div>
</section>`;

const book = `<section class="section bk" id="boeken" aria-labelledby="bk-h">
  <div class="wrap bk__grid">
    <div class="bk__side">
      <p class="eyebrow">Afspraak</p><h2 class="title" id="bk-h">Kies je dag, <em>kies je tijd.</em></h2>
      <p class="lead">Geen heen-en-weer in de DM's: kies je behandeling, een vrije dag en een tijd. Je aanvraag gaat in één bericht naar BaeLaser.</p>
      <div class="cal" data-cal>
        <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
        <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => `<span>${x}</span>`).join('')}</div>
        <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een dag"></div>
        <ul class="cal__lg" aria-hidden="true"><li><i class="lg lg--free"></i>Tijden vrij</li><li><i class="lg lg--full"></i>Volgeboekt</li><li><i class="lg lg--pick"></i>Jouw dag</li></ul>
        <p class="cal__status" data-cal-status aria-live="polite">Nog geen dag gekozen.</p>
        <p class="cal__ex">Voorbeeldagenda: openingstijden en bezette tijden zijn een voorbeeld tot hij gekoppeld is aan de echte agenda.</p>
      </div>
    </div>
    <form class="form" data-form="boek" data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <fieldset class="field"><legend>Behandeling</legend><div class="opts">${[['intake', 'Gratis intake', 'Kennismaken + proefbehandeling'], ['full', 'Full body', '6 behandelingen · €749'], ['mix', 'Mix & Match', '3–6 zones · vanaf €75'], ['face', 'Gezicht', 'Per zone · vanaf €20'], ['oksels', 'Oksels', '€24,99 bij 6 behandelingen']].map(([id, n, s], i) => `<label><input type="radio" name="treat" value="${id}"${i ? '' : ' checked'}><span><b>${esc(n)}</b><small>${s}</small></span></label>`).join('')}</div>
        <p class="pick-note" data-pick-note></p></fieldset>
      <div class="field"><span class="field__lbl">Dag</span><p class="picked" data-picked>Kies een dag in de kalender.</p><input type="hidden" name="date"></div>
      <fieldset class="field"><legend>Tijd</legend><div class="slots" data-slots><p class="fine">Kies eerst een dag.</p></div></fieldset>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <fieldset class="field"><legend>Even checken</legend>
        <label class="check"><input type="checkbox" name="tan"><span>Mijn huid is de afgelopen 4–6 weken gebruind (zon, zonnebank, spray tan)</span></label>
        <label class="check"><input type="checkbox" name="meld"><span>Ik heb iets te melden (gezondheid, medicijnen, huidproblemen of zwangerschap)</span></label>
        <p class="warn" data-warn role="status"></p></fieldset>
      <label class="field"><span class="field__lbl">Opmerking <small>(optioneel)</small></span><input name="notes" placeholder="Bijv. eerste keer laseren, vraag over een zone"></label>
      <div class="total"><div><span>Jouw afspraak</span><p data-t-what></p><p data-t-when>Nog geen dag</p></div><b data-t-sum></b></div>
      <div class="preview"><span>Je bericht</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <div class="send"><button class="btn btn--navy" type="submit" data-via="wa">${I.wa}<span>Verstuur via WhatsApp</span></button><button class="btn btn--line" type="submit" data-via="ig">${I.ig}<span>Liever via Instagram</span></button></div>
      <p class="fine">WhatsApp opent met je afspraak al ingevuld naar ${site.phone}. Via Instagram wordt je bericht gekopieerd: plakken en versturen. Je afspraak staat vast zodra BaeLaser bevestigt.</p>
    </form>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo('logo--lg')}
  <p>Laserontharing voor een gladde huid · ${site.area}</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">${I.ig}Instagram</a><a href="${site.facebook}" target="_blank" rel="noopener">${I.fb}Facebook</a><a href="tel:${site.phone.replace(/\s/g, '')}">${I.phone}${site.phone}</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} BaeLaser · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { mix: MIX, zones: Object.fromEntries(ZONES), face: Object.fromEntries(FACE.map(([id, n, p]) => [id, { n, p }])), full: FULL, oksels: OKSELS, steps: STEPS.map((s) => s[2]), closed: site.closed, slots: site.slots, fullDays: site.full };
const index = `${head}
<body>
${nav}
<main id="main">
${hero}
${usp}
${prices}
${laser}
${result}
${salon}
${reviews}
${book}
</main>
${footer}
<a class="dock" data-dock href="#boeken">${I.cal}<span>Boek je afspraak</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="bl-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head}<body><main class="lost">${logo('logo--lg')}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--navy" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
