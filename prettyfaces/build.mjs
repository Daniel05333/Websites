// Bouwt ./public voor Pretty Faces lashes & brows (Hengelo). Gebruik: npm run build
// Bron: Instagram @prettyfaces.nl (profiel, grid, highlights PRICES, REVIEW, POLICY), zie bron/.
// CONCEPT: agenda en bezette tijden zijn een voorbeeld.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = { instagram: 'prettyfaces.nl', area: 'Hengelo', closed: [0], slots: ['09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30'], full: ['2026-12-19', '2026-12-23', '2027-01-09'] };
// Prijslijst (highlight PRICES, 10 september)
const EXT = [
  { id: 'classic', n: 'Classic one by one', s: 'Eén extension per eigen wimper: natuurlijk en strak.', set: 50, fill: { 2: 35, 3: 40, 4: 45 } },
  { id: 'hybrid', n: 'Hybrid / whispy', s: 'Mix van classic en volume, met spikes voor een luchtige look.', set: 55, fill: { 2: 40, 3: 45, 4: 50 } },
  { id: 'volume', n: 'Volume', s: 'Fijne waaiertjes per wimper: vol, zacht en donker.', set: 60, fill: { 2: 45, 3: 50, 4: 55 } },
];
const LIFT = [['lashlift', 'Lashlift', 40, 'Je eigen wimpers gekruld en geliftet'], ['lashlift-verven', 'Lashlift incl. verven', 45, 'Lift + kleur, ogen langer zonder mascara']];
const BROWS = [['browstyling', 'Browstyling', 25, 'Meten & mappen · waxen/epileren · knippen'], ['tinted', 'Tinted brows', 30, 'Browstyling · verven'], ['hybrid-brows', 'Hybrid brows', 40, 'Browstyling + hybrid tint'],
  ['lam-styling', 'Brow lamination + styling', 50, 'Lamination + browstyling'], ['lam-tint', 'Brow lamination + tint', 55, 'Lamination + browstyling + verven'], ['lam-hybrid', 'Brow lamination + hybrid', 60, 'Lamination + browstyling + hybrid tint']];
const COMBI = [['browstyling', 'Lashlift + Browstyling', 65], ['tinted', 'Lashlift + Browstyling + tint', 70], ['hybrid-brows', 'Lashlift + Hybrid Brows', 80], ['lam-styling', 'Lashlift + Brow Lamination', 90], ['lam-tint', 'Lashlift + Lamination + Tint', 95], ['lam-hybrid', 'Lashlift + Lamination + Hybrid', 100]];
const EXTRA = [['Wimpers verwijderen', 15], ['Verwijderen i.c.m. nieuwe set', 10], ['Lash foam, incl. cleansing brush', 7.5]];
// Acties: een vaste plek. Nieuwe actie = een regel erbij; met "until" verdwijnt hij vanzelf na die datum.
const ACTIES = [
  { id: 'beautydate', t: 'Beauty Date', sub: 'Holiday edition · 2 personen deal', badge: ['tot', '€21', 'voordeel'], img: 'beautydate', until: null,
    text: 'Samen met je vriendin, zus of moeder in de stoel. Boek jullie afspraak in één keer en krijg samen tot €21 voordeel.' },
];
const REVIEWS = [
  ['E. S.', '28-05-24', 'Super vriendelijk en secure jongedame! Blij met t resultaat.'],
  ['S. G', '03-06-24', 'Vanaf het moment dat ik de salon binnenstapte, voelde ik me welkom en op mijn gemak. Eén hele lieve dame, die goed werk levert! Mijn wimpers zijn prachtig natuurlijk gekruld en ogen veel langer, zonder enige mascara'],
  ['M. van H.', '18-07-24', 'Wat een topper! Ze is vriendelijk, geïnteresseerd en werkt heel vakkundig en professioneel. Fijne schone en rustgevende omgeving. Mijn wimpers zijn weer mooi gelift en gekleurd. Erg blij mee!!'],
  ['S. V.', '11-07-24', 'Prettig geholpen en met mooie wimpers de deur uitgegaan!'],
  ['M. D.', '13-07-24', 'Ik ben blij met het eindresultaat ze heeft mijn wimpers gelift en geverfd en ik heb er bijna niets van gemerkt, echt top!'],
  ['M. M.', '16-07-24', 'Ik ben heel tevreden over Pretty Faces Lash Bar. Het was een heel vriendelijk meisje en een hele mooie lashlift gezet.'],
  ['S. N.', '09-05-24', 'Gezellige meid en neemt de tijd voor je! resultaat mag er zeker zijn 😊'],
  ['S. K.', '20-05-24', 'Een leuke meid, die sinds een aantal maanden wimperextensions plaatst. Ze heeft er veel kennis van en neemt echt de tijd voor je. Het resultaat was heel mooi!'],
  ['S. W.', '16-07-24', 'Lieve en vakkundige meid die bezig is haar salon uit te breiden. Het ziet er allemaal keurig uit en ze legt uit wat ze gaat doen. Ik ben benieuwd naar hoe het blijft zitten (eerste keer wimperlift). Bedankt!'],
];
const POLICY = [
  ['Kom tijdig op je afspraak', 'Bij meer dan 15 minuten te laat kan de afspraak worden geannuleerd en wordt het no-showbeleid toegepast.'],
  ['Annuleren', 'Wil je de afspraak annuleren? Dat kan kosteloos tot minstens 24 uur van tevoren.'],
  ['No-show', 'Kom je niet op de afspraak zonder voorafgaand bericht, dan wordt het gehele bedrag in rekening gebracht voor gereserveerde tijd en onkosten.'],
  ['Nazorg', 'Houd je aan de nazorginstructies die je meekrijgt, zo geniet je het langst van het resultaat.'],
  ['Verantwoordelijkheid', 'De salon is niet verantwoordelijk voor eventuele schade of bijwerkingen die voortkomen uit de behandeling, mits deze zijn uitgevoerd volgens de richtlijnen.'],
  ['Gezondheid', 'Je meldt eventuele allergieën of gezondheidsproblemen vóór de behandeling.'],
  ['Bijwerkingen', 'Ontstaat er na 24 uur een allergische reactie door een van de behandelingen? Meld het, zodat we samen de juiste oplossing vinden.'],
];
// werk uit het grid: l = lashes, b = brows
const WORK = [['l01', 'l', 'Lashlift, gekruld en geverfd'], ['l04', 'l', 'Volle extensions'], ['b05', 'b', 'Brow lamination en lashes'], ['l06', 'l', 'Lashlift en strakke brows'], ['b03', 'b', 'Brows voor en na'],
  ['l02', 'l', 'Hybrid lashes'], ['l05', 'l', 'Wispy extensions'], ['b04', 'b', 'Hybrid brows'], ['l09', 'l', 'Extensions, open look'], ['l03', 'l', 'Lashlift'], ['b01', 'b', 'Gestylede brows'],
  ['l10', 'l', 'Lashlift'], ['l07', 'l', 'Extensions'], ['b02', 'b', 'Brow lamination'], ['l08', 'l', 'Lashlift en tint'], ['b06', 'b', 'Brows en lashes'], ['l11', 'l', 'Natuurlijke lift']];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const eur = (n) => `€${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')}`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  copy: S(`<rect x="8" y="8" width="12" height="12" rx="2" ${st}/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" ${st}/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  star: S('<path fill="currentColor" d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8Z"/>'),
  heart: S(`<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" ${st}/>`),
  pin: S('<path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2Z"/>'),
};
const logo = (cls = '') => `<span class="logo ${cls}"><img src="${img('logo')}" alt="" width="44" height="44"><span class="logo__t"><span class="logo__p">Pretty</span> <span class="logo__f">Faces</span> <span class="logo__s">Lashes &amp; Brows</span></span></span>`;
const stars = `<span class="stars" role="img" aria-label="5 van 5 sterren">${I.star.repeat(5)}</span>`;

const head = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Pretty Faces · Wimperextensions, lashlift &amp; brows in Hengelo</title>
<meta name="description" content="Pretty Faces lashes &amp; brows in Hengelo: wimperextensions (classic, hybrid, volume) vanaf €50, lashlift vanaf €40, browstyling, hybrid brows en brow lamination. Bekijk de prijzen en boek direct.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0f0e0d">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo()}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#prijzen">Prijzen</a><a href="#acties">Acties</a><a href="#werk">Werk</a><a href="#reviews">Reviews</a></nav>
  <a class="btn btn--beige btn--sm nav__cta" href="#boeken"><span>Boek</span></a>
</header>`;

const STYLES = [['classic', 'Classic', 'vanaf €50'], ['hybrid', 'Hybrid', 'vanaf €55'], ['volume', 'Volume', 'vanaf €60'], ['lift', 'Lashlift', 'vanaf €40']];
const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="eye" data-eye aria-hidden="true"></canvas>
    <div class="hero__copy">
      <p class="eyebrow">Wimperextensions · Lashlift · Brows · ${site.area}</p>
      <h1 class="hero__title"><span class="sr-only">Pretty Faces: </span><span class="ln"><span>Lashes &amp; brows</span></span> <span class="ln"><span>die bij <em>jóu</em> passen.</span></span></h1>
      <p class="hero__lead">Certified in lash &amp; brow treatments. Van een natuurlijke lashlift tot volle volume lashes en strakke gelamineerde brows: elke set op maat, met de tijd voor jou.</p>
      <div class="hero__actions"><a class="btn btn--beige magnetic" href="#boeken">${I.cal}<span>Boek je afspraak</span></a><a class="btn btn--ghost magnetic" href="#prijzen"><span>Bekijk prijzen</span></a></div>
    </div>
    <ol class="styles" data-styles aria-label="Lash-stijlen">${STYLES.map(([id, n, p], i) => `<li data-style="${id}"${i ? '' : ' class="on"'}><button type="button" data-goto-style="${i}"><b>${n}</b><small>${p}</small></button></li>`).join('')}</ol>
  </div>
</section>`;

const acties = `<section class="section ac" id="acties" aria-labelledby="ac-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Acties</p><h2 class="title" id="ac-h">Nu bij <em>Pretty Faces.</em></h2></div>
      <p class="lead">Een vaste plek voor de acties van het moment. Zo zie je altijd meteen wat er loopt, zonder door je feed te scrollen.</p></div>
    <ul class="acts" data-acts>${ACTIES.map((a) => `<li class="act" data-act="${a.id}"${a.until ? ` data-until="${a.until}"` : ''}>
      <div class="act__card tilt"><figure class="act__img"><img src="${img(a.img)}" alt="${esc(a.t)} ${esc(a.sub)} poster" loading="lazy"></figure>
        <div class="act__body"><p class="eyebrow">${esc(a.sub)}</p><h3 class="act__t">${esc(a.t)}</h3><p>${esc(a.text)}</p>
          <ul class="act__how">${['Kies samen jullie behandelingen', 'Boek in één bericht voor jullie allebei', 'Samen tot €21 voordeel'].map((t, i) => `<li><b>${i + 1}</b>${t}</li>`).join('')}</ul>
          <button class="btn btn--beige" type="button" data-duo>${I.heart}<span>Boek jullie Beauty Date</span></button></div>
        <p class="act__badge" aria-hidden="true"><small>${a.badge[0]}</small><b>${a.badge[1]}</b><small>${a.badge[2]}</small></p></div></li>`).join('')}</ul>
  </div>
</section>`;

const prices = `<section class="section pr" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Pricelist</p><h2 class="title" id="pr-h">Al je behandelingen, <em>met prijs.</em></h2></div>
      <p class="lead">Van lashlift tot volume, van browstyling tot lamination. Kies wat je wilt en je ziet direct wat het kost; met één klik staat het in je afspraak.</p></div>
    <div class="tabs" role="tablist" aria-label="Behandelingen">${[['ext', 'Wimperextensions'], ['lift', 'Lashlift'], ['brows', 'Wenkbrauwen'], ['combi', 'Combi']].map(([id, t], i) => `<button class="tab" role="tab" type="button" id="tab-${id}" aria-controls="pane-${id}" aria-selected="${!i}" data-tab="${id}">${t}</button>`).join('')}</div>
    <div class="panes">
      <article class="pane" role="tabpanel" id="pane-ext" aria-labelledby="tab-ext">
        <div class="pane__main"><h3 class="pane__h">Wimperextensions <small>Personalized sets</small></h3>
          <div class="sets" role="radiogroup" aria-label="Kies je set">${EXT.map((e, i) => `<label><input type="radio" name="ext" value="${e.id}"${i ? '' : ' checked'}><span><b>${e.n}</b><i>${eur(e.set)}</i><small>${e.s}</small></span></label>`).join('')}</div>
          <p class="sub">Wanneer kom je?</p>
          <div class="when" role="radiogroup" aria-label="Nieuwe set of bijvullen">${[['set', 'Nieuwe set'], ['2', 'Bijvullen 2 wk'], ['3', 'Bijvullen 3 wk'], ['4', 'Bijvullen 4 wk'], ['4+', 'Langer dan 4 wk']].map(([v, t], i) => `<label><input type="radio" name="when" value="${v}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}</div>
          <p class="calc" aria-live="polite"><span data-ext-what></span><b data-ext-price></b></p>
          <p class="fine" data-ext-note>Is er onvoldoende van de vorige set over om deze mooi bij te vullen, dan wordt een nieuwe set berekend. Ook na 4 weken wordt er een nieuwe set berekend.</p>
          <button class="btn btn--dark" type="button" data-book="ext">${I.cal}<span>Boek deze set</span></button></div>
        <aside class="pane__side"><table class="tbl"><caption class="sr-only">Prijzen wimperextensions</caption><thead><tr><th scope="col">Set</th><th scope="col">Nieuw</th><th scope="col">2 wk</th><th scope="col">3 wk</th><th scope="col">4 wk</th></tr></thead>
          <tbody>${EXT.map((e) => `<tr data-row="${e.id}"><th scope="row">${e.n.replace(' one by one', '')}</th><td>${eur(e.set)}</td><td>${eur(e.fill[2])}</td><td>${eur(e.fill[3])}</td><td>${eur(e.fill[4])}</td></tr>`).join('')}</tbody></table>
          <ul class="extra">${EXTRA.map(([n, p]) => `<li><span>${n}</span><b>${eur(p)}</b></li>`).join('')}</ul></aside>
      </article>
      <article class="pane" role="tabpanel" id="pane-lift" aria-labelledby="tab-lift">
        <div class="pane__main"><h3 class="pane__h">Lashlift</h3>
          <ul class="list">${LIFT.map(([id, n, p, s]) => `<li><div><b>${n}</b><small>${s}</small></div><i>${eur(p)}</i><button class="btn btn--dark btn--sm" type="button" data-book="${id}" aria-label="Boek ${n}"><span>Boek</span></button></li>`).join('')}</ul></div>
        <aside class="pane__side pane__side--note"><p class="sub">♡ Maak je look compleet</p><ul class="extra">${COMBI.filter((c) => ['browstyling', 'hybrid-brows', 'lam-styling'].includes(c[0])).map(([, n, p]) => `<li><span>${n}</span><b>${eur(p)}</b></li>`).join('')}</ul>
          <button class="link" type="button" data-goto-tab="combi">Bekijk alle combibehandelingen ${I.arrow}</button></aside>
      </article>
      <article class="pane" role="tabpanel" id="pane-brows" aria-labelledby="tab-brows">
        <div class="pane__main pane__main--wide"><h3 class="pane__h">Wenkbrauwen</h3>
          <ul class="list list--2">${BROWS.map(([id, n, p, s]) => `<li><div><b>${n}</b><small>${s}</small></div><i>${eur(p)}</i><button class="btn btn--dark btn--sm" type="button" data-book="${id}" aria-label="Boek ${n}"><span>Boek</span></button></li>`).join('')}</ul></div>
      </article>
      <article class="pane" role="tabpanel" id="pane-combi" aria-labelledby="tab-combi">
        <div class="pane__main"><h3 class="pane__h">Combibehandelingen <small>Lash &amp; brow in één afspraak</small></h3>
          <p class="sub">Lashlift +</p>
          <div class="combi" role="radiogroup" aria-label="Kies je brows bij de lashlift">${COMBI.map(([id, n], i) => `<label><input type="radio" name="combi" value="${id}"${i ? '' : ' checked'}><span>${n.replace('Lashlift + ', '')}</span></label>`).join('')}</div>
          <p class="calc" aria-live="polite"><span data-combi-what></span><b data-combi-price></b></p>
          <button class="btn btn--dark" type="button" data-book="combi">${I.cal}<span>Boek deze combi</span></button></div>
        <aside class="pane__side"><ul class="extra">${COMBI.map(([id, n, p]) => `<li data-combi-row="${id}"><span>${n}</span><b>${eur(p)}</b></li>`).join('')}</ul></aside>
      </article>
    </div>
  </div>
</section>`;

const work = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Lashes &amp; brows</p><h2 class="title" id="wk-h">Haar werk, <em>van dichtbij.</em></h2></div>
      <div><p class="lead">Recente sets en brows uit haar feed. Kies lashes of brows, en blader met de pijlen of door te vegen.</p>
      <div class="filter" role="group" aria-label="Filter werk">${[['all', 'Alles'], ['l', 'Lashes'], ['b', 'Brows']].map(([v, t], i) => `<button type="button" data-filter="${v}" aria-pressed="${!i}">${t}</button>`).join('')}</div></div></div>
  </div>
  <div class="flow" data-flow>
    <ul class="flow__in" data-flow-in>${WORK.map(([f, k, a], i) => `<li class="card" data-k="${k}" data-i="${i}"><button type="button" class="card__b" aria-label="${esc(a)}"><img src="${img(f)}" alt="${esc(a)}" loading="lazy"></button><p class="card__c">${esc(a)}</p></li>`).join('')}</ul>
    <div class="flow__nav"><button type="button" class="round" data-flow-prev aria-label="Vorige foto">${I.arrowL}</button><p class="flow__n" data-flow-n aria-live="polite"></p><button type="button" class="round" data-flow-next aria-label="Volgende foto">${I.arrow}</button></div>
  </div>
</section>`;

const reviews = `<section class="section rv" id="reviews" aria-labelledby="rv-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Reviews · from our clients</p><h2 class="title" id="rv-h">Lieve woorden, <em>${REVIEWS.length}× vijf sterren.</em></h2></div>
      <p class="lead">Uit de highlight REVIEW, met de initialen zoals ze daar staan.</p></div>
    <ul class="rvs">${REVIEWS.map(([w, d, q], i) => `<li class="rvc reveal" style="--d:${(i % 3) * 0.08}s"><div class="rvc__top"><b>${esc(w)}</b><time>${d}</time></div>${stars}<blockquote><p>${esc(q)}</p></blockquote></li>`).join('')}</ul>
  </div>
</section>`;

const policy = `<section class="section pl" id="beleid" aria-labelledby="pl-h">
  <div class="wrap pl__grid">
    <div><p class="eyebrow">Salonbeleid</p><h2 class="title" id="pl-h">Goed om te <em>weten.</em></h2><p class="lead">Zo blijft je afspraak voor iedereen fijn. Bij het boeken vink je aan dat je dit hebt gelezen.</p></div>
    <div class="pols">${POLICY.map(([h, t], i) => `<details class="pol"${i < 2 ? ' open' : ''}><summary>${h}</summary><p>${t}</p></details>`).join('')}</div>
  </div>
</section>`;

const book = `<section class="section bk" id="boeken" aria-labelledby="bk-h">
  <div class="wrap bk__grid">
    <div class="bk__side">
      <p class="eyebrow">Afspraak maken</p><h2 class="title" id="bk-h">Kies je behandeling, <em>je dag en je tijd.</em></h2>
      <p class="lead">Geen heen-en-weer in de DM's meer: je kiest alles hier, en je aanvraag gaat in één bericht naar Pretty Faces.</p>
      <div class="cal" data-cal>
        <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
        <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => `<span>${x}</span>`).join('')}</div>
        <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een dag"></div>
        <ul class="cal__lg" aria-hidden="true"><li><i class="lg lg--free"></i>Tijden vrij</li><li><i class="lg lg--full"></i>Volgeboekt</li><li><i class="lg lg--pick"></i>Jouw dag</li></ul>
        <p class="cal__status" data-cal-status aria-live="polite">Nog geen dag gekozen.</p>
        <p class="cal__ex">Voorbeeldagenda: dagen en bezette tijden zijn een voorbeeld tot hij gekoppeld is aan de echte agenda.</p>
      </div>
    </div>
    <form class="form" data-form="boek" data-ig="${site.instagram}" novalidate>
      <fieldset class="field"><legend>Behandeling</legend>
        <div class="cats">${[['ext', 'Extensions'], ['lift', 'Lashlift'], ['brows', 'Brows'], ['combi', 'Combi']].map(([v, t], i) => `<label><input type="radio" name="cat" value="${v}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}</div>
        <div class="opts" data-opts></div>
      </fieldset>
      <label class="check check--duo"><input type="checkbox" name="duo"><span><b>Beauty Date</b>: ik kom met z'n tweeën (2 personen deal)</span></label>
      <div class="duo" data-duo-box hidden>
        <label class="field"><span class="field__lbl">Naam van je date</span><input name="name2" autocomplete="off"></label>
        <label class="field"><span class="field__lbl">Behandeling voor je date</span><input name="treat2" placeholder="Bijv. lashlift incl. verven"></label>
      </div>
      <div class="field"><span class="field__lbl">Dag</span><p class="picked" data-picked>Kies een dag in de kalender.</p><input type="hidden" name="date"></div>
      <fieldset class="field"><legend>Tijd</legend><div class="slots" data-slots><p class="fine">Kies eerst een dag.</p></div></fieldset>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <label class="check"><input type="checkbox" name="allergy"><span>Ik heb allergieën of gezondheidsklachten om te melden</span></label>
      <label class="field" data-allergy-box hidden><span class="field__lbl">Wat moet ze weten?</span><input name="allergyText" placeholder="Bijv. gevoelige ogen, allergie voor lijm"></label>
      <label class="field"><span class="field__lbl">Opmerking <small>(optioneel)</small></span><input name="notes" placeholder="Bijv. eerste keer, gewenste look"></label>
      <label class="check"><input type="checkbox" name="policy" required><span>Ik ken het <a href="#beleid">salonbeleid</a>: kosteloos annuleren tot 24 uur van tevoren</span></label>
      <div class="total"><div><span>Jouw afspraak</span><p data-t-what></p><p data-t-when>Nog geen dag</p></div><b data-t-sum></b></div>
      <div class="preview"><span>Je bericht</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <div class="send"><button class="btn btn--dark" type="submit" data-via="ig">${I.ig}<span>Verstuur via Instagram</span></button><button class="btn btn--line" type="submit" data-via="copy">${I.copy}<span>Kopieer bericht</span></button></div>
      <p class="fine">Je bericht wordt gekopieerd en Instagram opent de chat met @${site.instagram}: plakken en versturen. Je afspraak staat vast zodra Pretty Faces bevestigt.</p>
    </form>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo('logo--lg')}
  <p>Wimperextensions · Lashlift · Brows · ${site.area}</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a><a href="#beleid">Salonbeleid</a><a href="#boeken">Boek je afspraak</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Pretty Faces · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { ext: Object.fromEntries(EXT.map((e) => [e.id, e])), lift: Object.fromEntries(LIFT.map(([id, n, p]) => [id, { n, p }])), brows: Object.fromEntries(BROWS.map(([id, n, p, s]) => [id, { n, p, s }])), combi: Object.fromEntries(COMBI.map(([id, n, p]) => [id, { n, p }])), closed: site.closed, slots: site.slots, fullDays: site.full };
const index = `${head}
<body>
${nav}
<main id="main">
${hero}
${acties}
${prices}
${work}
${reviews}
${policy}
${book}
</main>
${footer}
<a class="dock" data-dock href="#boeken">${I.cal}<span>Boek je afspraak</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="pf-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head}<body><main class="lost">${logo('logo--lg')}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--beige" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
