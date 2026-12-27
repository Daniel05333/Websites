// Bouwt ./public voor ONTÉ Clinics. Gebruik: npm run build
// Bron: Instagram @onte.clinics (bio, grid, highlight "Prijslijst"), zie bron/.
// Behandelnamen, omschrijvingen en prijzen staan letterlijk zoals in de prijslijst.
import { cp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';

const site = {
  name: 'ONTÉ Clinics', instagram: 'onte.clinics', wa: '31687153019', phone: '+31 6 87153019',
  street: 'Editiestraat 31', unit: 'Unit 13', city: 'Almere',
};

// g: manicure | biab | pedicure. ly = lagen in de opbouw (afgeleid uit de omschrijving).
const T = [
  { id: 'rm', g: 'manicure', n: 'Russian Manicure', p: 40, t: 'Gedurende de behandeling worden de dode nagelriemen en nagelplaat schoongemaakt en worden de nagels gevijld in de vorm naar wens.', ly: ['clean'] },
  { id: 'biab', g: 'biab', n: 'BIAB Treatment', p: 60, t: 'Gedurende de behandeling wordt een Russian manicure uitgevoerd en wordt er een BIAB kleur naar keuze aangebracht.', ly: ['clean', 'biabc'] },
  { id: 'biabgel', g: 'biab', n: 'BIAB Treatment – Gel Colour', p: 70, t: 'Gedurende de behandeling wordt een Russian manicure uitgevoerd, wordt BIAB aangebracht voor extra stevigheid en wordt de behandeling afgewerkt met een gel kleur naar keuze.', ly: ['clean', 'biab', 'gel'] },
  { id: 'gel', g: 'manicure', n: 'Gel Colour Treatment', p: 50, t: 'Gedurende de behandeling wordt een Russian manicure uitgevoerd en wordt de behandeling afgewerkt met een gellak naar keuze.', ly: ['clean', 'gellak'] },
  { id: 'rp', g: 'pedicure', n: 'Russian Pedicure', p: 50, t: 'Gedurende de behandeling worden de teennagels grondig gereinigd, worden dode nagelriemen en eelt verwijderd en worden de nagels in de gewenste vorm gevijld of geknipt.', ly: ['cleanp'] },
  { id: 'pbiab', g: 'pedicure', n: 'Pedicure – BIAB Treatment', p: 70, t: 'Gedurende de behandeling wordt een Russian pedicure uitgevoerd en wordt er een BIAB kleur naar keuze aangebracht.', ly: ['cleanp', 'biabc'] },
];
const EXTRAS_TXT = "Extra's zoals minimal art, French line en nagelcorrecties zijn op aanvraag bij te boeken.";
const EXTRAS = [{ id: 'art', n: 'Minimal art' }, { id: 'french', n: 'French line' }, { id: 'corr', n: 'Nagelcorrectie' }];
// Lagen: tekst samengevat uit haar eigen omschrijvingen.
const LAYERS = {
  clean: ['Russian manicure', 'Nagelriemen en nagelplaat schoon, gevijld in de vorm naar wens'],
  cleanp: ['Russian pedicure', 'Teennagels gereinigd, nagelriemen en eelt weg, in vorm gevijld of geknipt'],
  biabc: ['BIAB', 'In een BIAB kleur naar keuze'],
  biab: ['BIAB', 'Voor extra stevigheid'],
  gel: ['Gel kleur', 'Afgewerkt met een gel kleur naar keuze'],
  gellak: ['Gellak', 'Afgewerkt met een gellak naar keuze'],
};
const GROUPS = [
  { g: 'manicure', h: 'Cosmetische manicure', sub: 'Russian manicure & gel colour', img: 'manicure', alt: 'Verzorgde, korte nagels in zachtroze', show: 'gel' },
  { g: 'biab', h: 'BIAB', sub: 'BIAB in kleur of met gel colour', img: 'biab', alt: 'Melkroze BIAB-nagels in amandelvorm', show: 'biabgel' },
  { g: 'pedicure', h: 'Pedicure', sub: 'Russian pedicure & BIAB', img: 'r20', alt: 'Pedicure met BIAB en French line', show: 'pbiab' },
];
const FILTERS = [['all', 'Alles'], ['naturel', 'Naturel & nude'], ['french', 'French'], ['glitter', 'Glitter'], ['kleur', 'Kleur'], ['art', 'Minimal art'], ['pedicure', 'Pedicure']];
const GALLERY = JSON.parse(await readFile('assets/img/gallery.json', 'utf8'));
const SZ = JSON.parse(await readFile('assets/img/sizes.json', 'utf8'));
const wh = (n) => `width="${SZ[n][0]}" height="${SZ[n][1]}"`;

const img = (n) => `/assets/img/${n}.webp`;
const eur = (p) => `€${p}`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const waBase = `https://wa.me/${site.wa}`;
const waHello = `${waBase}?text=${encodeURIComponent('Hoi ONTÉ Clinics! Ik wil graag een afspraak maken.')}`;
const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.street}, ${site.city}`)}`;
const S = (p, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  pin: S(`<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" ${st}/><circle cx="12" cy="9.5" r="2.5" ${st}/>`),
  phone: S(`<path d="M6.5 3.5h3l1.5 4-2 1.3a10 10 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z" ${st}/>`),
  wa: S(`<path d="M4 20l1.2-3.7A8 8 0 1 1 8 19Z" ${st}/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8c-1-.4-1.9-1.3-2.3-2.3l.8-1-1-2Z" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  x: S(`<path d="M6 6l12 12M18 6 6 18" ${st}/>`),
  copy: S(`<rect x="8" y="8" width="12" height="12" rx="2" ${st}/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
  nail: S(`<path d="M8 21V10a4 4 0 0 1 8 0v11" ${st}/><path d="M10 11.5a2 2 0 0 1 4 0V15h-4Z" ${st}/>`),
  foot: S(`<path d="M9 21c-2.5 0-3.5-2-3-4.5.4-2 1.6-3.4 1.7-5.6C7.9 8 8.7 6 10.5 6c2.3 0 2.6 2.8 2.3 5-.3 2.6.7 3.8.7 6S12 21 9 21Z" ${st}/><circle cx="14.6" cy="4.6" r="1.1" ${st}/><circle cx="17" cy="6.6" r=".9" ${st}/><circle cx="18.4" cy="9.2" r=".8" ${st}/>`),
  drop: S(`<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z" ${st}/>`),
};

const wordmark = (cls = '', n = 8) => `<span class="wm ${cls}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<span class="wm__l" style="--z:${i}">ONTÉ</span>`).join('')}</span>`;
const chips = [['milk', 'Melkroze'], ['nude', 'Nude'], ['french', 'French'], ['glitter', 'Glitter'], ['red', 'Rood'], ['lilac', 'Lila']];
const stackHtml = (t) => `<div class="stack" data-stack aria-hidden="true">${['base', ...t.ly].map((l, i) => `<span class="ly ly--${l}" style="--i:${i}"></span>`).join('')}</div>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f3ede4">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/italiana.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top"><img src="${img('logo')}" alt="" width="44" height="44"><span class="nav__name">ONTÉ <small>Clinics</small></span></a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#behandelingen">Behandelingen</a><a href="#prijslijst">Prijslijst</a><a href="#resultaten">Resultaten</a></nav>
    <a class="btn btn--dark btn--sm" href="#afspraak">${I.wa}<span>Afspraak <span class="hide-xs">via WhatsApp</span></span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="plaster" aria-hidden="true"></div><div class="sun" aria-hidden="true"></div>
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">Nagelstudio · BIAB Almere</p>
      <h1 class="hero__h" id="hero-h"><span class="hero__brand">ONTÉ</span><span class="hero__clin">Clinics</span><span class="hero__line">Cosmetische manicure &amp; pedicure in Almere</span></h1>
      <p class="hero__lead">Gespecialiseerd in cosmetische manicure en pedicure, zonder verlenging. Kies je behandeling, bekijk de prijzen en resultaten en stuur direct een WhatsApp voor je afspraak.</p>
      <div class="hero__cta"><a class="btn btn--dark" href="#afspraak">${I.wa}<span>Afspraak via WhatsApp</span></a><a class="btn btn--line" href="#prijslijst"><span>Bekijk de prijslijst</span>${I.arrow}</a></div>
      <ul class="facts"><li>${I.pin}${site.street}, ${site.unit}, ${site.city}</li><li>${I.nail}Geen verlenging</li><li>${I.spark}BIAB · manicure · pedicure</li></ul>
    </div>
    <div class="stage" aria-hidden="true">
      <div class="stage__tilt" data-tilt>
        <div class="arch"><img src="${img('hero')}" alt="" ${wh('hero')}><span class="arch__sun"></span></div>
        <div class="plaque">${wordmark('wm--hero', 10)}<span class="plaque__s">Clinics</span></div>
        <div class="orbit"><div class="orbit__ring">${chips.map(([c], i) => `<span class="chip chip--${c}" style="--a:${(360 / chips.length) * i}deg"></span>`).join('')}</div></div>
        <div class="bottle"><span class="bottle__cap"></span><span class="bottle__neck"></span><span class="bottle__body"><b>BIAB</b><i>ONTÉ</i></span></div>
      </div>
    </div>
  </div>
  <div class="ribbon" aria-hidden="true"><div class="ribbon__t">${Array.from({ length: 2 }, () => ['Russian manicure', 'BIAB', 'Gel colour', 'Russian pedicure', 'French line', 'Minimal art', 'Geen verlenging'].map((w) => `<span>${w}</span><i>✦</i>`).join('')).join('')}</div></div>
</section>`;

const byId = Object.fromEntries(T.map((t) => [t.id, t]));
const treatments = `<section class="section treat" id="behandelingen" aria-labelledby="tr-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Behandelingen</p><h2 class="title" id="tr-h">BIAB, manicure <em>&amp;</em> pedicure</h2>
      <p class="lead">Alles begint met een Russian manicure of pedicure. Daarop bouwt ONTÉ verder met BIAB, gel of gellak. Zo zie je meteen wat er bij jouw behandeling hoort.</p></div>
    <div class="groups">${GROUPS.map((g, gi) => {
      const list = T.filter((t) => t.g === g.g);
      return `<article class="group reveal" style="--i:${gi}" data-group="${g.g}">
        <div class="group__img"><img src="${img(g.img)}" alt="${g.alt}" ${wh(g.img)} loading="lazy"><span class="group__ico">${g.g === 'pedicure' ? I.foot : g.g === 'biab' ? I.drop : I.nail}</span></div>
        <div class="group__body"><h3 class="group__h">${g.h}</h3><p class="group__sub">${g.sub}</p>
          <div class="build"><div class="build__stack">${stackHtml(byId[g.show])}</div>
            <ol class="build__l" data-layers>${['base', ...byId[g.show].ly].filter((l) => l !== 'base').map((l) => `<li><b>${LAYERS[l][0]}</b><span>${LAYERS[l][1]}</span></li>`).join('')}</ol></div>
          <div class="opts" role="group" aria-label="${g.h}: kies een behandeling">${list.map((t) => `<button type="button" class="tbtn" aria-pressed="${t.id === g.show}" data-show="${t.id}"><span>${t.n}</span><b>${eur(t.p)}</b></button>`).join('')}</div>
          <a class="btn btn--dark btn--sm btn--full" href="#afspraak" data-plan="${g.show}">${I.wa}<span>Plan via WhatsApp</span></a>
        </div>
      </article>`;
    }).join('')}</div>
    <p class="note reveal">${I.spark}<span><b>Extra's</b> zoals minimal art, French line en nagelcorrecties zijn op aanvraag bij te boeken, vanaf €5.</span></p>
  </div>
</section>`;

const priceRow = (t) => `<li><button type="button" class="pr" data-pick="${t.id}"><span class="pr__n">${t.n.toUpperCase()}</span><span class="pr__t">${t.t.toUpperCase()}</span><b class="pr__p">${eur(t.p)}</b></button></li>`;
const prices = `<section class="section prices" id="prijslijst" aria-labelledby="pl-h">
  <div class="wrap prices__grid">
    <div class="head reveal"><p class="eyebrow">Prijslijst</p><h2 class="title">Alles op <em>één</em> plek</h2>
      <p class="lead">De prijslijst van ONTÉ, met per behandeling wat er gebeurt. Tik op een behandeling en hij staat klaar in je WhatsApp-bericht.</p>
      <a class="btn btn--dark" href="#afspraak">${I.wa}<span>Afspraak via WhatsApp</span></a></div>
    <div class="sheet reveal" data-tilt>
      <span class="sheet__sun" aria-hidden="true"></span>
      <h3 class="sheet__h" id="pl-h">PRICELIST</h3>
      <ul class="pl">${T.map(priceRow).join('')}
        <li><button type="button" class="pr" data-extra="french"><span class="pr__n">EXTRA'S</span><span class="pr__t">${EXTRAS_TXT.toUpperCase()}</span><b class="pr__p">VA. €5</b></button></li></ul>
      <p class="sheet__foot"><a href="tel:${site.phone.replace(/\s/g, '')}">${site.phone}</a><a href="${maps}" target="_blank" rel="noopener">${site.street.toUpperCase()} ${site.city.toUpperCase()}, ${site.unit.toUpperCase()}</a><a href="${ig}" target="_blank" rel="noopener">@${site.instagram.toUpperCase()}</a></p>
    </div>
  </div>
</section>`;

const results = `<section class="section results" id="resultaten" aria-labelledby="rs-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Resultaten</p><h2 class="title" id="rs-h">Zacht, verzorgd <em>&amp;</em> naturel</h2>
      <p class="lead">Werk van ONTÉ, van Instagram. Filter op stijl en tik op een foto om hem als inspiratie mee te sturen in je WhatsApp.</p></div>
    <div class="filters js-only" role="group" aria-label="Filter resultaten">${FILTERS.map(([f, l], i) => `<button type="button" class="fbtn" aria-pressed="${!i}" data-filter="${f}">${l} <small>${f === 'all' ? GALLERY.length : GALLERY.filter((g) => g.f === f).length}</small></button>`).join('')}</div>
    <ul class="gal">${GALLERY.map((g, i) => `<li class="gal__i" data-f="${g.f}" style="--i:${i % 6}"><button type="button" class="gal__b" data-photo="${g.id}"><img src="${img(g.id)}" alt="" ${wh(g.id)} loading="lazy"><span class="gal__cap"><b><span class="sr-only">Foto </span>${g.id.slice(1)}</b>${g.t}</span></button></li>`).join('')}</ul>
    <p class="more"><a class="btn btn--line" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op @${site.instagram}</span></a></p>
  </div>
  <dialog class="lb" data-lb aria-labelledby="lb-t">
    <figure class="lb__f"><img data-lb-img src="${img('r01')}" alt="" width="440" height="484"><figcaption><b data-lb-n></b><span id="lb-t" data-lb-t></span></figcaption></figure>
    <div class="lb__btns"><button type="button" class="btn btn--dark" data-lb-use>${I.check}<span>Dit wil ik ook</span></button><button type="button" class="btn btn--line" data-lb-close>${I.x}<span>Sluiten</span></button></div>
  </dialog>
</section>`;

const book = `<section class="section book" id="afspraak" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Afspraak</p><h2 class="title" id="bk-h">Direct via <em>WhatsApp</em></h2>
      <p class="lead">Kies wat je wilt en wanneer het je uitkomt. De site maakt je bericht klaar, jij drukt op verzenden en ONTÉ bevestigt de tijd in WhatsApp.</p></div>
    <div class="book__grid">
      <form class="bform" data-form novalidate>
        <fieldset class="step"><legend><span class="round">1</span>Behandeling</legend>
          <div class="ropts">${GROUPS.map((g) => `<p class="ropts__h">${g.h}</p>${T.filter((t) => t.g === g.g).map((t) => `<label class="ropt"><input type="radio" name="t" value="${t.id}"><span><b>${t.n}</b><em>${eur(t.p)}</em></span></label>`).join('')}`).join('')}</div>
        </fieldset>
        <fieldset class="step"><legend><span class="round">2</span>Extra's <small>(optioneel, vanaf €5, op aanvraag)</small></legend>
          <div class="xopts">${EXTRAS.map((x) => `<label class="xopt"><input type="checkbox" name="x" value="${x.id}"><span>${I.check}${x.n}</span></label>`).join('')}</div>
        </fieldset>
        <fieldset class="step"><legend><span class="round">3</span>Wanneer komt het je uit?</legend>
          <p class="fine">Kies tot drie dagen en je voorkeur voor het dagdeel. ONTÉ stelt in WhatsApp een tijd voor.</p>
          <div class="days" data-days role="group" aria-label="Voorkeursdagen"></div>
          <div class="parts" role="group" aria-label="Dagdeel">${['ochtend', 'middag', 'avond'].map((p) => `<label class="xopt"><input type="checkbox" name="p" value="${p}"><span>${I.check}${p[0].toUpperCase() + p.slice(1)}</span></label>`).join('')}</div>
        </fieldset>
        <fieldset class="step"><legend><span class="round">4</span>Over jou</legend>
          <div class="field"><label for="f-name">Naam</label><input id="f-name" name="name" autocomplete="given-name" required></div>
          <div class="insp" data-insp hidden><img data-insp-img src="${img('r01')}" alt="" width="440" height="484"><p>Inspiratie: <b data-insp-t></b></p><button type="button" class="link" data-insp-x>Weghalen</button></div>
          <p class="fine insp__hint" data-insp-hint>Tip: tik bij <a href="#resultaten">Resultaten</a> op een foto om hem als inspiratie mee te sturen.</p>
          <div class="field"><label for="f-note">Opmerking <small>(optioneel)</small></label><textarea id="f-note" name="note" rows="2" placeholder="bijv. eerste keer BIAB, of graag kort en vierkant"></textarea></div>
        </fieldset>
      </form>
      <aside class="side">
        <div class="phone" data-tilt aria-label="Voorbeeld van je WhatsApp-bericht">
          <div class="phone__top"><img src="${img('logo')}" alt="" width="36" height="36"><span><b>ONTÉ Clinics</b><small>${site.phone}</small></span></div>
          <div class="phone__chat"><p class="bubble" data-msg aria-live="polite">Hoi ONTÉ Clinics! Ik wil graag een afspraak maken.</p></div>
          <div class="phone__sum"><span>Indicatie</span><b data-total>—</b></div>
        </div>
        <p class="err" data-error role="alert"></p>
        <a class="btn btn--wa btn--full" data-send href="${waHello}" target="_blank" rel="noopener">${I.wa}<span>Open WhatsApp en verstuur</span></a>
        <button type="button" class="btn btn--line btn--full js-only" data-copy>${I.copy}<span>Kopieer bericht</span></button>
        <p class="fine">Je bericht gaat naar ${site.phone}. Je afspraak staat vast zodra ONTÉ de tijd bevestigt. Er wordt niets opgeslagen op deze site.</p>
      </aside>
    </div>
  </div>
</section>`;

const visit = `<section class="section visit" aria-labelledby="vs-h">
  <div class="wrap visit__grid">
    <figure class="visit__img reveal"><img src="${img('studio')}" alt="Verzorgde nagels in de studio, met witte stoel en bloemen" ${wh('studio')} loading="lazy"></figure>
    <div class="visit__card reveal" style="--i:1">
      <p class="eyebrow">De studio</p><h2 class="title" id="vs-h">Welkom in <em>Almere</em></h2>
      <ul class="vlist"><li>${I.pin}<span>${site.street}, ${site.unit}<br>${site.city}</span><a href="${maps}" target="_blank" rel="noopener">Route</a></li>
        <li>${I.wa}<span>Afspraken via WhatsApp</span><a href="#afspraak">Plannen</a></li>
        <li>${I.ig}<span>@${site.instagram}</span><a href="${ig}" target="_blank" rel="noopener">Bekijk</a></li></ul>
      <img class="visit__oil" src="${img('oil')}" alt="Flesjes nagelriemolie" ${wh('oil')} loading="lazy">
    </div>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">
  <p class="foot__wm">${wordmark('wm--foot', 1)}<span class="sr-only">ONTÉ</span><small>Clinics</small></p>
  <nav aria-label="Contact"><a href="${waHello}" target="_blank" rel="noopener">${I.wa}WhatsApp</a><a href="tel:${site.phone.replace(/\s/g, '')}">${I.phone}${site.phone}</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ONTÉ Clinics · Nagelstudio · ${site.street}, ${site.unit}, ${site.city} · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { wa: site.wa, items: Object.fromEntries(T.map((t) => [t.id, { n: t.n, p: t.p, g: t.g, ly: t.ly }])), extras: Object.fromEntries(EXTRAS.map((x) => [x.id, x.n])), layers: LAYERS, gallery: Object.fromEntries(GALLERY.map((g) => [g.id, g.t])) };
const index = `${head('ONTÉ Clinics · BIAB, manicure en pedicure in Almere', 'ONTÉ Clinics, nagelstudio in Almere. Gespecialiseerd in cosmetische manicure en pedicure: Russian manicure, BIAB, gel colour en Russian pedicure. Bekijk prijzen en resultaten en maak direct een afspraak via WhatsApp.')}
<body>
${nav}
<main id="main">
${hero}
${treatments}
${prices}
${results}
${book}
${visit}
</main>
${footer}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="onte-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · ONTÉ Clinics', 'Deze pagina bestaat niet.')}<body><main class="lost"><img src="${img('logo')}" alt="ONTÉ Clinics logo" width="200" height="200"><h1 class="title">Deze pagina <em>bestaat niet</em></h1><a class="btn btn--dark" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
