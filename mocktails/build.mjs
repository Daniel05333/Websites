// Bouwt ./public voor Mocktails & treats. Gebruik: npm run build
// Bron: Instagram @mocktails.treats (profiel, grid, highlights VERHUUR en Prijzenlijsten), zie bron/.
// CONCEPT: bezette data zijn een voorbeeld. Tafels en verhuur: prijs op maat (staat niet in de highlights).
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'Mocktails & treats', instagram: 'mocktails.treats', email: 'mocktailstreats@outlook.com',
  // Leeg = de aanvraag wordt gekopieerd en Instagram opent. De wa.me-link in de bio is afgekapt op de screenshot.
  whatsapp: '',
  // VOORBEELD: al geboekte data
  busy: ['2026-12-19', '2026-12-26', '2027-01-09', '2027-01-16', '2027-01-30', '2027-02-13', '2027-02-14', '2027-02-27', '2027-03-06', '2027-03-20'],
};
// Highlight "Prijzenlijsten" (8 oktober): vanaf-prijzen
const CUPCAKES = [[12, 30], [24, 55], [36, 80], [48, 100], [60, 120], [72, 140]];
const CUP_FILL = 0.5;
const CAKES = [[2, 35], [3, 45], [4, 52.5], [6, 70]];
const CAKE_PAPER = 20, CAKE_JAM = 3;
const OFFER = [
  ['mocktail', 'Mocktailtafel', 'Mocktails in jouw kleuren, opgemaakt op een tafel of mocktail wall. Van passievrucht tot bordeaux met verse frambozen.', 'm-wall', 'Op maat'],
  ['sweets', 'Sweets tafel', 'Tiramisu, cheesecakes, donuts, cupcakes en meer, gestyled op witte verhogers met bloemen en kaarsen.', 'g-white-table', 'Op maat'],
  ['cakes', 'Cakes & cupcakes', 'Taarten van 2 tot 6 lagen en cupcakes per 12, met je eigen thema en toppers.', 'b-bow-cake', 'Vanaf €30'],
  ['verhuur', 'Verhuur', 'Buffet verhogers, witte sokkels, backdrop en bloemstandaards. Ook mooi voor je bedankjes.', 'v-risers', 'Op aanvraag'],
];
const RENT = [
  ['risers', 'Buffet verhogers', 'Geribbelde ronde verhogers in verschillende hoogtes. “Vanaf NU ook deze buffet verhogers voor verhuur!”'],
  ['plinths', 'Witte sokkels', 'Strakke witte sokkels om je sweets en mocktails op hoogte te zetten.'],
  ['backdrop', 'Backdrop met wit gordijn', 'Een wit gordijn als achtergrond voor je tafel of fotomoment.'],
  ['flowers', 'Bloemstandaards & vazen', 'Hoge standaards en vazen met witte rozen.'],
];
const OCC = [
  ['henna', 'Bruiloft & henna', 'Bordeaux, rozen en kaarslicht.', ['h-drinks', 'h-set', 'h-henna', 'h-rose-cake', 'h-glasses', 'h-donuts', 'h-cake-cut', 'h-cake-roses']],
  ['bday', 'Verjaardag', 'Strikken, zwart-wit en tiramisu towers.', ['b-bow-cake', 'b-black-table', 'b-heart-cake', 'b-birthday', 'b-grape-cake', 'b-torch', 'm-red-tower']],
  ['baby', 'Geboorte & babyshower', 'Wit, zacht en vol bloemen.', ['g-white-table', 'g-teddy', 'g-margarita', 'g-white-2', 'g-cups', 'g-lemon', 'g-donuts', 'g-cheesecake']],
  ['umrah', 'Umrah & feestdagen', 'Cupcakes met toppers en frisse mocktails.', ['u-cupcakes', 'u-green', 'u-cotton', 'u-cupcakes-2', 'u-mojito', 'u-coconut', 'u-box']],
  ['bar', 'Mocktail bar', 'De mocktail wall en verse mocktails.', ['m-wall-2', 'm-colors', 'm-passion', 'm-topper', 'm-bartender', 'm-wall', 'g-candle']],
];
const LABEL = {
  'h-drinks': 'Bordeaux mocktails met rozen', 'h-set': 'Bordeaux sweets tafel', 'h-henna': 'Mocktails op een henna night', 'h-rose-cake': 'Taart met rode rozen', 'h-glasses': 'Bordeaux mocktails', 'h-donuts': 'Donuts en mocktails', 'h-cake-cut': 'Taart met rozen', 'h-cake-roses': 'Rozentaart met kaarsjes',
  'b-bow-cake': 'Taart met zwarte strikken', 'b-black-table': 'Zwart-wit sweets tafel', 'b-heart-cake': 'Hartjes-taart', 'b-birthday': 'Verjaardagstaart', 'b-grape-cake': 'Taart met druiven', 'b-torch': 'Tiramisu, de laatste touch', 'm-red-tower': 'Tiramisu tower',
  'g-white-table': 'Witte mocktail- en sweets tafel', 'g-teddy': 'Cupcakes met teddybeer', 'g-margarita': 'Witte mocktails', 'g-white-2': 'Witte tafel met verhogers', 'g-cups': 'Desserts met gipskruid', 'g-lemon': 'Lemon cupcakes', 'g-donuts': 'Donuts en roze mocktails', 'g-cheesecake': 'Mini cheesecakes',
  'u-cupcakes': 'Umrah Mubarak cupcakes', 'u-green': 'Groene mocktails en cheesecakes', 'u-cotton': 'Mocktail met suikerspin', 'u-cupcakes-2': 'Cupcakes met toppers', 'u-mojito': 'Blauwe mojito’s', 'u-coconut': 'Kokos cheesecakes', 'u-box': 'Cupcakes in een doos',
  'm-wall-2': 'Mocktail wall', 'm-colors': 'Kleurrijke mocktails', 'm-passion': 'Passievrucht mocktails', 'm-topper': 'Mocktails met eigen topper', 'm-bartender': 'Mocktail bar', 'm-wall': 'Mocktail wall', 'g-candle': 'Kaarsjes aan',
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const eur = (n) => `€${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')}`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`), close: S(`<path d="M6 6l12 12M18 6 6 18" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  mail: S(`<rect x="3" y="5" width="18" height="14" rx="2" ${st}/><path d="m3.5 6.5 8.5 7 8.5-7" ${st}/>`),
  wa: S('<path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/>'),
  spark: S('<path d="M12 3c.5 4.2 2.8 6.5 7 7-4.2.5-6.5 2.8-7 7-.5-4.2-2.8-6.5-7-7 4.2-.5 6.5-2.8 7-7Z" fill="currentColor"/>'),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  plus: S(`<path d="M12 5v14M5 12h14" ${st}/>`), check: S(`<path d="m5 12.5 4.2 4L19 7" ${st}/>`),
  heart: S(`<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" ${st}/>`),
};
// her logo, redrawn as vector: coupe glass with a sprig, in a gold-brown serif
const glass = '<svg class="mark" viewBox="0 0 40 44" aria-hidden="true"><circle cx="20" cy="19" r="17" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10 12h20l-10 11Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M12.6 14.4h14.8l-7.4 8.2Z" fill="currentColor" opacity=".9"/><path d="M20 23v9M15 32h10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M20 12c-1-4 1-7 4-8M20 9c-2-1-4-1-5 0 1 1 3 2 5 0ZM22 7c1-2 3-2 4-2-1 2-2 3-4 2Z" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>';
const logo = (cls = '') => `<span class="logo ${cls}">${glass}<span class="logo__t">Mocktails<span>&amp; treats</span></span></span>`;
const bow = '<svg class="bow" viewBox="0 0 120 50" aria-hidden="true"><path d="M60 22c-10-14-34-22-44-14-8 7 4 18 22 16 9-1 17-1 22-2Zm0 0c10-14 34-22 44-14 8 7-4 18-22 16-9-1-17-1-22-2Z" fill="currentColor"/><path d="M57 24 42 48M63 24l15 24" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><ellipse cx="60" cy="23" rx="6" ry="5" fill="currentColor"/></svg>';

const head = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Mocktails &amp; treats · Mocktail- en sweets tafels</title>
<meta name="description" content="Mocktails &amp; treats: mocktail- en sweets tafels voor al uw gelegenheden, cakes en cupcakes, en verhuur van buffet verhogers en backdrop. Vraag direct je tafel aan voor jouw datum.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#5c0f1d">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top" aria-label="Mocktails &amp; treats, naar boven">${logo()}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#aanbod">Aanbod</a><a href="#prijzen">Prijzen</a><a href="#verhuur">Verhuur</a><a href="#setups">Setups</a></nav>
  <a class="btn btn--wine btn--sm nav__cta" href="#aanvraag"><span>Vraag je tafel aan</span></a>
</header>`;

const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="coupe" data-coupe aria-hidden="true"></canvas>
    <div class="hero__copy">
      <p class="eyebrow">${I.spark}Mocktail- &amp; sweets tafels</p>
      <h1 class="hero__title"><span class="sr-only">Mocktails &amp; treats: </span><span class="ln"><span>Voor al uw</span></span> <span class="ln"><span><em>gelegenheden.</em></span></span></h1>
      <p class="hero__lead">Mocktails en sweets, prachtig opgemaakt in bordeaux, wit en goud. Van henna night tot geboortefeest, met cakes, cupcakes en verhuur erbij.</p>
      <div class="hero__actions"><a class="btn btn--wine magnetic" href="#aanvraag">${I.cal}<span>Check je datum</span></a><a class="btn btn--line magnetic" href="#prijzen"><span>Bekijk prijzen</span></a></div>
    </div>
    <p class="hero__toast" data-cheers aria-hidden="true"><span class="script">Proost!</span></p>
    <p class="hero__hint" aria-hidden="true">Scroll</p>
  </div>
</section>`;

const marquee = `<div class="marquee" aria-hidden="true"><div class="marquee__in">${Array(2).fill(['Bruiloft', 'Henna night', 'Verjaardag', 'Geboortefeest', 'Babyshower', 'Umrah', 'Bedankjes', 'Mocktail bar'].map((t) => `<span>${t}</span>${I.spark}`).join('')).join('')}</div></div>`;

const offer = `<section class="section of" id="aanbod" aria-labelledby="of-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Aanbod</p><h2 class="title" id="of-h">Alles voor <em>jouw tafel.</em></h2></div>
      <p class="lead">Kies wat je nodig hebt en zet het meteen in je aanvraag. Combineren mag natuurlijk: mocktails, sweets, een taart en de verhuur erbij.</p></div>
    <ul class="offer">${OFFER.map(([id, n, t, im, p], i) => `<li class="reveal" style="--d:${i * 0.06}s"><article class="card tilt">
      <figure class="card__img"><img src="${img(im)}" alt="${esc(n)} van Mocktails &amp; treats" loading="lazy"><span class="card__p">${p}</span></figure>
      <div class="card__body"><h3>${n}</h3><p>${t}</p>
      <button class="add" type="button" data-add="${id}" aria-pressed="false">${I.plus}<span>Zet in aanvraag</span></button></div></article></li>`).join('')}</ul>
  </div>
</section>`;

const prices = `<section class="section pr" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Prijzenlijsten</p><h2 class="title" id="pr-h">Cakes &amp; cupcakes, <em>met prijzen.</em></h2></div>
      <p class="lead">Stel je bestelling samen en zie direct de vanaf-prijs. Je keuze gaat mee in je aanvraag.</p></div>
    <div class="lists">
      <article class="plist reveal" aria-labelledby="cup-h">${bow}
        <h3 class="plist__h" id="cup-h"><span class="script">Cupcakes</span><span>Prijzen lijst</span></h3>
        <div class="ptable" role="radiogroup" aria-label="Aantal cupcakes"><p class="ptable__hd" aria-hidden="true"><span>Aantal</span><span>Basisprijs</span><span>Per cupcake</span></p>
          ${CUPCAKES.map(([n, p], i) => `<label class="prow"><input type="radio" name="cups" value="${n}"${i ? '' : ' checked'}><span><b>${n} cupcakes</b><span>${eur(p)}</span><span>${(p / n).toFixed(2).replace('.', ',')}</span></span></label>`).join('')}
        </div>
        <label class="opt"><input type="checkbox" name="cupfill"><span>Speciale vulling <b>+€0,50 per cupcake</b></span></label>
        <div class="boxes" data-boxes aria-hidden="true"></div>
        <p class="plist__sum"><span>Jouw cupcakes</span><b data-cup-sum>€30</b></p>
        <button class="btn btn--wine btn--full" type="button" data-take="cups">${I.plus}<span>Zet in aanvraag</span></button>
      </article>
      <article class="plist reveal" style="--d:.08s" aria-labelledby="cake-h">${bow}
        <h3 class="plist__h" id="cake-h"><span class="script">Taarten</span><span>Prijzen lijst</span></h3>
        <div class="cake3d" aria-hidden="true"><svg viewBox="0 0 220 210" data-cake></svg></div>
        <div class="ptable ptable--2" role="radiogroup" aria-label="Aantal lagen"><p class="ptable__hd" aria-hidden="true"><span>Basisprijzen</span><span></span></p>
          ${CAKES.map(([n, p], i) => `<label class="prow"><input type="radio" name="layers" value="${n}"${i === 1 ? ' checked' : ''}><span><b>${n} lagen</b><span>${eur(p)}</span></span></label>`).join('')}
        </div>
        <label class="opt"><input type="checkbox" name="paper"><span>Eetbaar papier deco <b>+€20</b></span></label>
        <label class="opt"><input type="checkbox" name="jam"><span>Fruit marmelade vulling <b>+€3 tussen elke laag</b></span></label>
        <p class="plist__sum"><span>Jouw taart</span><b data-cake-sum>€45</b></p>
        <button class="btn btn--wine btn--full" type="button" data-take="cake">${I.plus}<span>Zet in aanvraag</span></button>
      </article>
    </div>
    <p class="pr__ps"><b>PS:</b> de prijzen zijn vanaf-prijzen ♡ De uiteindelijke prijs is afhankelijk van het gekozen design, de decoratie en eventuele extra's. Mocktail- en sweets tafels en verhuur zijn op maat: je krijgt een prijs bij je aanvraag.</p>
  </div>
</section>`;

const rent = `<section class="section rt" id="verhuur" aria-labelledby="rt-h">
  <div class="wrap rt__grid">
    <div class="rt__pics"><figure class="rt__a reveal"><img src="${img('v-risers')}" alt="Witte backdrop met buffet verhogers en witte rozen" loading="lazy"></figure>
      <figure class="rt__b reveal"><img src="${img('v-backdrop')}" alt="Backdrop met bloemstandaards en verhogers" loading="lazy"></figure></div>
    <div><p class="eyebrow">Verhuur</p><h2 class="title" id="rt-h">Zelf opbouwen, <em>onze styling.</em></h2>
      <p class="lead">Huur de verhogers, sokkels en backdrop die je op onze tafels ziet. Wist je dat onze buffetverhogers ook voor bedankjes gebruikt kunnen worden?</p>
      <ul class="rent">${RENT.map(([id, n, t]) => `<li><label class="ritem"><input type="checkbox" name="rent" value="${id}" data-rent><span><b>${n}</b><small>${t}</small></span><i aria-hidden="true">${I.check}</i></label></li>`).join('')}</ul>
      <p class="fine">Verhuurprijzen op aanvraag. Aangevinkte items gaan mee in je aanvraag.</p></div>
  </div>
</section>`;

const setups = `<section class="section su" id="setups" aria-labelledby="su-h" data-su data-occ="henna">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Setups per gelegenheid</p><h2 class="title" id="su-h">Kies je moment, <em>zie de tafel.</em></h2></div>
      <div><p class="lead" data-occ-txt>${OCC[0][2]}</p>
      <div class="tabs" role="group" aria-label="Kies een gelegenheid">${OCC.map(([id, n], i) => `<button class="chip" type="button" data-occ-btn="${id}" aria-pressed="${!i}">${n}</button>`).join('')}</div></div></div>
    <div class="flow" data-flow>
      <ul class="flow__cards" data-cards>${OCC.flatMap(([id, , , ims]) => ims.map((n) => `<li data-cat="${id}"><button class="shot" type="button" data-zoom="${img(n)}" data-label="${esc(LABEL[n])}"><img src="${img(n)}" alt="${esc(LABEL[n])}" loading="lazy"><span>${esc(LABEL[n])}</span></button></li>`)).join('')}</ul>
      <div class="flow__nav"><button class="round" type="button" data-prev aria-label="Vorige setup">${I.arrowL}</button><p class="flow__count" data-count aria-live="polite"></p><button class="round" type="button" data-next aria-label="Volgende setup">${I.arrow}</button></div>
    </div>
    <p class="su__more"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Meer op Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;

const req = `<section class="section rq" id="aanvraag" aria-labelledby="rq-h">
  <div class="wrap rq__grid">
    <div class="rq__side">
      <p class="eyebrow">Aanvraag</p><h2 class="title" id="rq-h">Is jouw datum <em>nog vrij?</em></h2>
      <p class="lead">Kies je datum, vertel wat je wilt en verstuur je aanvraag in één keer. Geen heen-en-weer in de DM's.</p>
      <div class="cal" data-cal>
        <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
        <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => `<span>${x}</span>`).join('')}</div>
        <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een datum"></div>
        <ul class="cal__lg" aria-hidden="true"><li><i class="lg lg--free"></i>Vrij</li><li><i class="lg lg--busy"></i>Al geboekt</li><li><i class="lg lg--pick"></i>Jouw datum</li></ul>
        <p class="cal__status" data-cal-status aria-live="polite">Nog geen datum gekozen.</p>
        <p class="cal__ex">Voorbeeldagenda: geboekte data zijn een voorbeeld tot hij gekoppeld is aan de echte agenda.</p>
      </div>
    </div>
    <form class="form" data-form="aanvraag" data-wa="${site.whatsapp}" data-ig="${site.instagram}" data-mail="${site.email}" novalidate>
      <div class="field"><span class="field__lbl">Datum</span><p class="picked" data-picked>Kies een datum in de kalender.</p><input type="hidden" name="date"></div>
      <div class="field-row">
        <label class="field"><span class="field__lbl">Gelegenheid</span><select name="occ"><option value="">Kies…</option>${['Bruiloft', 'Henna night', 'Verjaardag', 'Geboortefeest', 'Babyshower', 'Umrah', 'Zakelijk event', 'Anders'].map((o) => `<option>${o}</option>`).join('')}</select></label>
        <label class="field"><span class="field__lbl">Aantal gasten</span><input name="guests" inputmode="numeric" placeholder="Bijv. 120"></label>
      </div>
      <fieldset class="field"><legend>Wat wil je?</legend><div class="wants">${OFFER.filter(([id]) => id !== 'verhuur').map(([id, n]) => `<label><input type="checkbox" name="want" value="${id}"><span>${n}</span></label>`).join('')}<label><input type="checkbox" name="want" value="verhuur"><span>Verhuur</span></label></div></fieldset>
      <div class="lines" data-lines aria-live="polite"></div>
      <label class="field"><span class="field__lbl">Locatie of plaats</span><input name="place" placeholder="Bijv. feestzaal of plaatsnaam"></label>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <label class="field"><span class="field__lbl">Kleuren, thema of wensen <small>(optioneel)</small></span><input name="notes" placeholder="Bijv. bordeaux met goud, rozen en kaarsen"></label>
      <div class="sum"><div><span>Jouw aanvraag</span><p data-s-what>Nog niets gekozen</p><p data-s-when>Nog geen datum</p></div><b data-s-total></b></div>
      <div class="preview"><span>Je bericht</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <div class="send"><button class="btn btn--wine" type="submit" name="via" value="mail" data-via="mail">${I.mail}<span>Verstuur per e-mail</span></button><button class="btn btn--line" type="submit" name="via" value="ig" data-via="ig">${site.whatsapp ? I.wa : I.ig}<span>${site.whatsapp ? 'Via WhatsApp' : 'Via Instagram'}</span></button></div>
      <p class="fine">E-mail opent met je aanvraag al ingevuld naar ${site.email}. Via Instagram wordt je aanvraag gekopieerd: plakken en versturen. Je datum staat vast zodra Mocktails &amp; treats bevestigt.</p>
    </form>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo('logo--lg')}
  <p>Mocktail- en sweets tafels voor al uw gelegenheden ✨</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="mailto:${site.email}">${site.email}</a><a href="#prijzen">Prijzen</a><a href="#aanvraag">Aanvraag</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Mocktails &amp; treats · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = {
  cups: Object.fromEntries(CUPCAKES), cupFill: CUP_FILL, cakes: Object.fromEntries(CAKES), paper: CAKE_PAPER, jam: CAKE_JAM,
  offer: Object.fromEntries(OFFER.map(([id, n]) => [id, n])), rent: Object.fromEntries(RENT.map(([id, n]) => [id, n])),
  occ: Object.fromEntries(OCC.map(([id, n, t]) => [id, { n, t }])), busy: site.busy,
};
const index = `${head}
<body>
${nav}
<main id="main">
${hero}
${marquee}
${offer}
${prices}
${rent}
${setups}
${req}
</main>
${footer}
<a class="dock" data-dock href="#aanvraag">${I.cal}<span>Check je datum</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="mt-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head}<body><main class="lost">${logo('logo--lg')}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--wine" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
