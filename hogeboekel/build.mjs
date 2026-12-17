// Bouwt ./public voor HogeBoekel Events. Gebruik: npm run build
// Bron: Instagram @hogeboekel (bio, grid, highlights Zaal I, Zaal II, Zaal III, Buitenlocatie), zie bron/.
// CONCEPT: capaciteit staat niet in de bron -> cap: null toont "capaciteit volgt". Vul getallen in (bijv. cap: { diner: 300, receptie: 450 }) en ze staan overal.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  instagram: 'hogeboekel', tel: '+31643439713', telNice: '+31 6 43 43 97 13', nyeTel: '+31629178217', nyeTelNice: '+31 6 29 17 82 17',
  address: 'Hogeboekelerweg 410, Enschede',
  // voorbeeld-bezetting per zaal (concept)
  full: { zaal1: ['2026-12-19', '2027-01-16', '2027-02-13'], zaal2: ['2026-12-20'], zaal3: ['2026-12-19', '2027-01-09'], buiten: [] },
  option: { zaal1: ['2027-01-09'], zaal2: ['2027-01-16'], zaal3: ['2026-12-26'], buiten: [] },
};
const HALLS = [
  { id: 'zaal1', n: 'Zaal I', t: 'De witte balzaal', img: 'zaal1-candles', imgs: ['zaal1-candles', 'zaal1-chandelier', 'bridal-led', 'zaal1-round', 'zaal1-navy', 'led-wave'],
    s: 'Witte gordijnen rondom, kristallen kroonluchters en verlichte, golvende wanden achter de bruidstafel. Licht, chic en groots.',
    feat: ['Kristallen kroonluchters', 'Bruidstafel voor een verlichte LED-wand', 'Ronde tafels met witte chiavari-stoelen', 'Dansvloer voor rookeffect en koude vonken'],
    best: 'Bruiloften, verlovingen, henna-avonden', cap: null },
  { id: 'zaal2', n: 'Zaal II', t: 'De lounge', img: 'zaal2-story', imgs: ['zaal2-story', 'zaal2-logo'],
    s: 'Een warme, intieme zaal met crèmekleurige stoelen, groen, sfeerlampen en grote ramen met uitzicht op het groen.',
    feat: ['Tafels met gouden onderborden', 'HB-logowand met planten', 'Ramen met uitzicht op het groen', 'Ideaal voor een diner aan lange tafels'],
    best: 'Diners, babyshowers, kleinere feesten', cap: null },
  { id: 'zaal3', n: 'Zaal III', t: 'De warme zaal', img: 'zaal3-story', imgs: ['zaal3-story', 'zaal3-hall', 'zaal3-flowers', 'zaal3-dark', 'zaal3-lounge'],
    s: 'Warme wanden met wandlampen, een donker plafond vol lichtpuntjes en houten chiavari-stoelen. Met een loungehoek voor het bruidspaar.',
    feat: ['Plafond met sterrenhemel van spots', 'Houten chiavari-stoelen', 'Loungehoek met fluwelen bank en drapering', 'Bloemstukken van witte hortensia\'s'],
    best: 'Bruiloften, jubilea, grote feesten', cap: null },
  { id: 'buiten', n: 'Buitenlocatie', t: 'Ceremonie in het groen', img: 'buiten-arches', imgs: ['buiten-arches', 'buiten-trees'],
    s: 'Zeg ja onder de eiken: een tuin met bloemenbogen, witte stoelen en uitzicht over de velden. Daarna loop je zo naar binnen voor het feest.',
    feat: ['Bloemenbogen voor het ja-woord', 'Witte chiavari-stoelen in het gras', 'Statafel voor de trouwambtenaar', 'Direct door naar een van de zalen'],
    best: 'Trouwceremonies, buitenrecepties', cap: null },
];
const EXTRAS = [
  { img: 'bridal-drape', n: 'Bruidstafel & backdrops', s: 'Drapering, bloemenslingers en verlichte wanden achter jullie tafel.' },
  { img: 'stand-red', n: 'Bloemstukken', s: 'Gouden standaards met witte of rode rozen, hortensia\'s in zwarte vazen.' },
  { img: 'cocktailbar', n: 'Cocktailbar', s: 'De HogeBoekel Cocktailbar met neon, cocktails en mocktails.' },
  { img: 'fruit-platter', n: 'Fruit & desserts', s: 'Fruitpresentaties, dessertcups en een gedekte zoete tafel.' },
  { img: 'henna-neon', n: 'Henna Night', s: 'Neon, drapering en sfeer voor een henna-avond.' },
  { img: 'bar', n: 'Bar', s: 'Een eigen bar met tap, verlicht en strak in het zwart.' },
];
const NYE = { date: '2026-12-31', time: '20:30', start: '2026-12-31T20:30:00', price: 65,
  menu: ['Meze', 'Çiğköfte', 'Hoofdgerecht', 'Fruitschaal'], drinks: 'Onbeperkt koffie, thee en frisdrank', alcohol: 'Alcohol meenemen is toegestaan',
  acts: [['Sabri Dereli', 'Live band'], ['Amaran', 'Live act'], ['DJ Burak Volkan', 'Dj-set']] };
const TYPES = [['bruiloft', 'Bruiloft'], ['verloving', 'Verloving'], ['henna', 'Henna-avond'], ['feest', 'Verjaardag of feest'], ['zakelijk', 'Zakelijk event'], ['anders', 'Iets anders']];
const SLOTS = ['10:00', '13:00', '16:00', '19:00'];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address)}`;
const cap = (c) => (c == null ? '<span class="tbd">capaciteit volgt</span>' : `<b>${c.diner}</b> diner · <b>${c.receptie}</b> receptie`);
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  tel: S(`<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" ${st}/>`),
  pin: S(`<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" ${st}/><circle cx="12" cy="9.5" r="2.5" ${st}/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  eye: S(`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" ${st}/><circle cx="12" cy="12" r="3" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  users: S(`<circle cx="9" cy="8" r="3.2" ${st}/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5M16 4.8a3.2 3.2 0 0 1 0 6.4M18 14.7c1.6.7 2.7 2.4 3 5.3" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
  ticket: S(`<path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 1 0-4V6H3Z" transform="translate(0 -1)" ${st}/><path d="M14 6v12" stroke-dasharray="2 2" ${st}/>`),
  minus: S(`<path d="M5 12h14" ${st}/>`), plus: S(`<path d="M12 5v14M5 12h14" ${st}/>`),
};
const mono = (cls = '') => `<span class="mono ${cls}"><span class="mono__hb">HB</span><span class="mono__n">Hogeboekel</span><span class="mono__e">Events</span></span>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0b0b0c">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top">${mono('mono--sm')}</a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#zalen">Zalen</a><a href="#events">Events</a><a href="#extras">Mogelijkheden</a><a href="#datum">Beschikbaarheid</a></nav>
    <a class="btn btn--gold btn--sm" href="#datum">${I.cal}<span>Check je datum</span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" data-hero aria-labelledby="hero-h">
  <div class="sparks" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--s:${2 + (i % 3)}px;--t:${9 + (i * 7) % 11}s;--dl:-${(i * 13) % 17}s"></i>`).join('')}</div>
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">HogeBoekel Events · Enschede</p>
      <h1 class="hero__h" id="hero-h"><span class="hb3d" data-emboss aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<span class="emb" style="--z:${i}">HB</span>`).join('')}<span class="emb emb--top">HB</span></span><span class="hero__n">Hogeboekel <small>Events</small></span><span class="sr">HogeBoekel Events in Enschede</span></h1>
      <p class="hero__tag">Bruiloften · Feesten · Events</p>
      <p class="hero__lead">Drie verschillende zalen en een buitenlocatie aan de Hogeboekelerweg. Bekijk elke zaal, reserveer voor ons volgende event en zie direct of jullie datum vrij is.</p>
      <div class="hero__cta"><a class="btn btn--gold" href="#datum">${I.cal}<span>Is onze datum vrij?</span></a><a class="btn btn--ghost" href="#zalen"><span>Bekijk de zalen</span>${I.arrow}</a></div>
    </div>
    <div class="carousel" data-carousel>
      <div class="carousel__tilt" data-ctilt><div class="carousel__ring" data-ring>${HALLS.map((h, i) => `<a class="card3d" href="#zalen" data-go="${h.id}" style="--i:${i}"><img src="${img(h.img)}" alt="" width="640" height="750"><span class="card3d__l"><b>${h.n}</b>${h.t}</span></a>`).join('')}</div></div>
      <span class="carousel__floor" aria-hidden="true"></span>
    </div>
  </div>
  <a class="nye-bar wrap" href="#events" data-nye-bar><span class="nye-bar__k">${I.spark}New Years Party 2027</span><span class="nye-bar__c" data-countdown-mini>31.12.26 · 20:30</span><span class="nye-bar__go">Reserveer online ${I.arrow}</span></a>
</section>`;

const halls = `<section class="section zl" id="zalen" aria-labelledby="zl-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow eyebrow--d">3 zalen + buitenlocatie</p><h2 class="title" id="zl-h">Kies de ruimte <em>die bij jullie past.</em></h2>
    <p class="lead">Elke zaal heeft een eigen sfeer. Blader door de foto's, zie de capaciteit en vraag direct een bezichtiging aan.</p></div>
    <div class="tabs" role="tablist" aria-label="Zaal">${HALLS.map((h, i) => `<button role="tab" type="button" id="tab-${h.id}" aria-controls="pane-${h.id}" aria-selected="${i ? 'false' : 'true'}" data-htab="${h.id}">${h.n}</button>`).join('')}</div>
    ${HALLS.map((h, i) => `<div class="pane" id="pane-${h.id}" role="tabpanel" aria-labelledby="tab-${h.id}" data-pane="${h.id}"${i ? ' data-off' : ''}>
      <div class="pane__vis">
        <div class="frame" data-tilt><span class="frame__b" aria-hidden="true"></span><figure class="frame__img"><img src="${img(h.img)}" alt="${h.n}, ${h.t.toLowerCase()}, bij HogeBoekel Events" width="640" height="750" loading="lazy" data-main></figure><span class="frame__tag">${h.n}</span></div>
        <ul class="thumbs" aria-label="Foto's ${h.n}">${h.imgs.map((t, k) => `<li><button type="button" class="thumb" data-thumb="${t}" aria-pressed="${k ? 'false' : 'true'}"><img src="${img(t)}" alt="Foto ${k + 1} van ${h.n}" width="640" height="750" loading="lazy"></button></li>`).join('')}</ul>
      </div>
      <div class="pane__copy">
        <p class="pane__k">${h.n}</p><h3>${h.t}</h3><p class="lead">${h.s}</p>
        <dl class="spec"><div><dt>${I.users}Capaciteit</dt><dd data-cap>${cap(h.cap)}</dd></div><div><dt>${I.spark}Ideaal voor</dt><dd>${h.best}</dd></div></dl>
        <ul class="incl">${h.feat.map((x) => `<li>${I.check}<span>${esc(x)}</span></li>`).join('')}</ul>
        <div class="pane__cta"><a class="btn btn--dark" href="#datum" data-hall="${h.id}" data-mode="date">${I.cal}<span>Check datum voor ${h.n}</span></a><a class="btn btn--line" href="#datum" data-hall="${h.id}" data-mode="visit">${I.eye}<span>Plan een bezichtiging</span></a></div>
      </div>
    </div>`).join('')}
    <div class="cmp reveal" role="region" aria-label="Zalen naast elkaar" tabindex="0"><table><caption class="sr">Zalen naast elkaar</caption><thead><tr><th scope="col">Ruimte</th><th scope="col">Sfeer</th><th scope="col">Capaciteit</th><th scope="col">Ideaal voor</th></tr></thead><tbody>${HALLS.map((h) => `<tr><th scope="row">${h.n}</th><td>${h.t}</td><td>${cap(h.cap)}</td><td>${h.best}</td></tr>`).join('')}</tbody></table></div>
  </div>
</section>`;

const events = `<section class="section ev" id="events" aria-labelledby="ev-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Events</p><h2 class="title title--l" id="ev-h">HogeBoekel presents <em>New Years Party 2027.</em></h2>
    <p class="lead lead--l">Reserveren is verplicht. Dat kan nu direct hier: kies het aantal personen en je plek staat vast, zonder eerst te bellen of te DM'en.</p></div>
    <div class="ev__grid">
      <div class="ticket-stage" data-ticket-stage>
        <article class="ticket" data-ticket aria-label="New Years Party 2027">
          <div class="ticket__main">
            <p class="ticket__k">HogeBoekel presents</p>
            <p class="ticket__y" aria-hidden="true">2027</p>
            <p class="ticket__n">New Years Party</p>
            <p class="ticket__d"><span>31.12.26</span><span>${NYE.time}</span></p>
            <ul class="ticket__acts">${NYE.acts.map(([a, r]) => `<li><b>${a}</b><small>${r}</small></li>`).join('')}</ul>
          </div>
          <div class="ticket__stub"><p class="ticket__p">€${NYE.price}<small>p.p.</small></p><p class="ticket__addr">Hogeboekelerweg 410 · Enschede</p></div>
        </article>
        <div class="count" data-countdown aria-live="off"><div><b data-cd="d">–</b><span>dagen</span></div><div><b data-cd="h">–</b><span>uur</span></div><div><b data-cd="m">–</b><span>min</span></div><div><b data-cd="s">–</b><span>sec</span></div></div>
      </div>
      <div class="ev__copy">
        <dl class="ev__info">
          <div><dt>Wanneer</dt><dd>Donderdag 31 december 2026, ${NYE.time}</dd></div>
          <div><dt>Menu</dt><dd>${NYE.menu.join(' · ')}</dd></div>
          <div><dt>Drinken</dt><dd>${NYE.drinks}. ${NYE.alcohol}.</dd></div>
          <div><dt>Line-up</dt><dd>Sabri Dereli met live band, Amaran en DJ Burak Volkan</dd></div>
          <div><dt>Prijs</dt><dd>€${NYE.price},- per persoon</dd></div>
        </dl>
        <form class="res" data-res novalidate>
          <p class="grp">Reserveer online</p>
          <div class="qty"><span class="qty__l" id="qty-l">Aantal personen</span><div class="qty__c" role="group" aria-labelledby="qty-l"><button type="button" class="round round--d" data-qty="-1" aria-label="Eén persoon minder">${I.minus}</button><output data-qty-out aria-live="polite">2</output><button type="button" class="round round--d" data-qty="1" aria-label="Eén persoon meer">${I.plus}</button></div><input type="hidden" name="people" value="2"><p class="qty__t">Totaal <b data-total>€130,-</b></p></div>
          <div class="row"><label class="field field--d"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="field field--d"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
          <label class="field field--d"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label>
          <label class="field field--d"><span>Samen aan tafel met <small>(optioneel)</small></span><input name="note" placeholder="bijv. familie Yilmaz, 2 tafels naast elkaar"></label>
          <p class="error error--d" data-res-error role="alert"></p>
          <button class="btn btn--gold btn--wide" type="submit">${I.ticket}<span>Reserveer mijn plekken</span></button>
          <p class="fine fine--d">Liever bellen? Reserveringen New Years: <a href="tel:${site.nyeTel}">${site.nyeTelNice}</a></p>
        </form>
        <div class="res-done" data-res-done hidden tabindex="-1">
          <div class="seal" aria-hidden="true">${I.check}</div>
          <p class="grp">Reservering vastgelegd</p>
          <h3 class="res-done__h">Tot 31 december, <span data-r-name></span>!</h3>
          <p class="res-done__ref">Reserveringsnummer <b data-r-ref></b></p>
          <dl class="sum sum--d" data-r-sum></dl>
          <div class="res-done__act"><button type="button" class="btn btn--gold" data-r-ics>${I.cal}<span>Zet in mijn agenda</span></button><button type="button" class="btn btn--ghost" data-r-again><span>Nog een reservering</span></button></div>
        </div>
      </div>
    </div>
  </div>
</section>`;

const extras = `<section class="section ex" id="extras" aria-labelledby="ex-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow eyebrow--d">Mogelijkheden</p><h2 class="title" id="ex-h">Alles onder één dak, <em>tot de laatste dans.</em></h2>
    <p class="lead">Van de bruidstafel tot de cocktailbar: dit kun je bij HogeBoekel laten verzorgen.</p></div>
    <ul class="exs">${EXTRAS.map((e, i) => `<li class="exi reveal" style="--d:${i % 3}"><figure data-tilt><img src="${img(e.img)}" alt="${e.n} bij HogeBoekel Events" width="640" height="750" loading="lazy"></figure><h3>${e.n}</h3><p>${e.s}</p></li>`).join('')}</ul>
  </div>
</section>`;

const date = `<section class="section dt" id="datum" aria-labelledby="dt-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow eyebrow--d">Beschikbaarheid & bezichtiging</p><h2 class="title" id="dt-h">Is jullie datum vrij? <em>Zie het direct.</em></h2>
    <p class="lead">Kies een zaal en een datum, en je ziet meteen wat er vrij is. Vraag daarna direct de datum of een bezichtiging aan, zonder eerst te DM'en.</p></div>
    <div class="dt__grid">
      <div class="dt__cal">
        <div class="hallpick" role="radiogroup" aria-label="Zaal voor de kalender">${HALLS.map((h, i) => `<label class="hp"><input type="radio" name="calhall" value="${h.id}"${i ? '' : ' checked'}><span>${h.n}</span></label>`).join('')}</div>
        <div class="cal" data-cal>
          <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
          <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => `<span>${x}</span>`).join('')}</div>
          <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een datum"><p class="fine">De kalender laadt met JavaScript. Vul hiernaast je datum in.</p></div>
          <ul class="cal__lg" aria-hidden="true"><li><i class="lg lg--free"></i>Vrij</li><li><i class="lg lg--opt"></i>In optie</li><li><i class="lg lg--full"></i>Bezet</li></ul>
        </div>
        <div class="status" data-status aria-live="polite"><p class="status__k">Jullie datum</p><p class="status__d" data-st-date>Nog geen datum gekozen</p><p class="status__t" data-st-text>Kies een dag in de kalender.</p><ul class="status__halls" data-st-halls></ul></div>
        <p class="cal__ex">Concept: de beschikbaarheid is een voorbeeld. Aanvragen in deze demo blijven alleen in jouw browser.</p>
      </div>
      <form class="rq" data-request novalidate>
        <div class="mode" role="radiogroup" aria-label="Wat wil je aanvragen?"><label class="md"><input type="radio" name="mode" value="date" checked><span>${I.cal}Datum aanvragen</span></label><label class="md"><input type="radio" name="mode" value="visit"><span>${I.eye}Bezichtiging plannen</span></label></div>
        <fieldset class="field"><legend>Zaal</legend><div class="chips">${HALLS.map((h, i) => `<label class="chip"><input type="radio" name="hall" value="${h.id}"${i ? '' : ' checked'}><span>${h.n}</span></label>`).join('')}<label class="chip"><input type="radio" name="hall" value="advies"><span>Weet ik nog niet</span></label></div></fieldset>
        <fieldset class="field"><legend>Soort event</legend><div class="chips">${TYPES.map(([v, n], i) => `<label class="chip chip--sm"><input type="radio" name="type" value="${v}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('')}</div></fieldset>
        <div class="row"><label class="field"><span>Datum van het event</span><input name="date" type="date" data-date-input></label><label class="field"><span>Aantal gasten</span><input name="guests" type="number" min="1" max="2000" inputmode="numeric" placeholder="bijv. 250"></label></div>
        <div class="visit" data-visit hidden>
          <div class="row"><label class="field"><span>Bezichtigen op</span><input name="vdate" type="date" data-vdate></label>
          <fieldset class="field"><legend>Tijd</legend><div class="chips">${SLOTS.map((s, i) => `<label class="chip chip--sm"><input type="radio" name="slot" value="${s}"${i ? '' : ' checked'}><span>${s}</span></label>`).join('')}</div></fieldset></div>
          <p class="fine">Bezichtigen kan van maandag tot en met donderdag. In het weekend zijn de zalen bezet met feesten.</p>
        </div>
        <div class="row"><label class="field"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="field"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
        <label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="field"><span>Wensen <small>(optioneel)</small></span><input name="msg" placeholder="bijv. ceremonie buiten, daarna diner en feest"></label>
        <p class="error" data-error role="alert"></p>
        <button class="btn btn--dark btn--wide" type="submit">${I.spark}<span data-submit-l>Vraag de datum aan</span></button>
        <p class="fine">Jullie aanvraag staat direct in de agenda van HogeBoekel. Een datum blijft 48 uur in optie; een bezichtiging krijg je direct bevestigd.</p>
      </form>
      <div class="done" data-done hidden tabindex="-1" aria-live="polite">
        <div class="seal seal--l" aria-hidden="true">${I.check}</div>
        <p class="grp grp--c" data-d-k>Aanvraag ontvangen</p>
        <h3 class="done__h">Dank je, <span data-d-name></span>.</h3>
        <p class="done__ref">Nummer <b data-d-ref></b></p>
        <dl class="sum" data-d-sum></dl>
        <p class="fine" data-d-fine></p>
        <div class="done__act"><button type="button" class="btn btn--dark" data-d-ics hidden>${I.cal}<span>Bezichtiging in mijn agenda</span></button><button type="button" class="btn btn--line" data-again><span>Nieuwe aanvraag</span></button></div>
      </div>
    </div>
    <details class="backstage reveal" data-backstage><summary>${I.spark}<span>Kijkje achter de schermen: zo komen aanvragen en reserveringen binnen bij HogeBoekel</span></summary>
      <div class="backstage__in"><p class="fine">In de live-versie zie je hier elke datumaanvraag, bezichtiging en New Years-reservering. Met één klik zet je een datum vast of bevestig je een bezichtiging.</p><ul class="inbox" data-inbox><li class="inbox__empty">Nog niets binnen in deze demo. Doe hierboven een aanvraag of reservering.</li></ul></div>
    </details>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in"><img src="${img('logo')}" alt="HogeBoekel Events logo" width="130" height="130">
  <p class="foot__tag">Bruiloften · Feesten · Events</p>
  <p class="foot__s">3 verschillende zalen en een buitenlocatie</p>
  <nav aria-label="Contact"><a href="${maps}" target="_blank" rel="noopener">${I.pin}${site.address}</a><a href="tel:${site.tel}">${I.tel}${site.telNice}</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} HogeBoekel Events · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { halls: Object.fromEntries(HALLS.map((h) => [h.id, h.n])), types: Object.fromEntries(TYPES), full: site.full, option: site.option, nye: { start: NYE.start, price: NYE.price, title: 'New Years Party 2027 · HogeBoekel', place: site.address } };
const index = `${head('HogeBoekel Events · Zalen voor bruiloften en feesten in Enschede', 'HogeBoekel Events in Enschede: 3 zalen en een buitenlocatie voor bruiloften, feesten en events. Reserveer voor de New Years Party en check direct of je datum vrij is.')}
<body>
${nav}
<main id="main">
${hero}
${halls}
${events}
${extras}
${date}
</main>
${footer}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="hb-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · HogeBoekel Events', 'Deze pagina bestaat niet.')}<body class="lost-b"><main class="lost">${mono('mono--lg')}<h1 class="title title--l">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--gold" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
