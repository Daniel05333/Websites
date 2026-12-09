// Bouwt ./public voor Beauté by Eliza: website + aparte trainingspagina. Gebruik: npm run build
// Bron: Instagram @beautebyeliza (profiel, grid, highlights Lashlifts en Regels), zie bron/.
// CONCEPT: prijzen, trainingsdata en telefoonnummer ontbreken nog (staan als voorbeeld).
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'Beauté by Eliza', city: 'Rotterdam-Zuid', instagram: 'beautebyeliza',
  // Leeg = aanvraag wordt gekopieerd en Instagram opent. Met een nummer gaat hij direct naar WhatsApp.
  whatsapp: '',
};
// Prijzen: null = nog aan te leveren (toont "prijs volgt"). Vul in en de site rekent mee.
const MENU = [
  { id: 'lashes', name: 'Lashlift & lashes', img: 'lash-closeup', items: [
    ['lashlift', 'Lash lift', 'Je eigen wimpers opgekruld vanaf de wortel. Weken een open blik, zonder extensions.', null, '60 min'],
    ['lashlift-tint', 'Lash lift + tint', 'Lash lift met wimperverf voor extra diepte en definitie.', null, '70 min'],
    ['lash-treatment', 'Lash treatment', 'Verzorgende behandeling die je wimpers voedt en versterkt, los of na een lift.', null, '30 min'],
  ] },
  { id: 'makeup', name: 'Make-up', img: 'mu-glam-red', items: [
    ['mu-soft', 'Soft glam', 'Natuurlijk en stralend: voor een etentje, shoot of feest.', null, '60 min'],
    ['mu-full', 'Full glam', 'Een opvallende look met definitie, lashes en een statement-lip.', null, '75 min'],
    ['mu-bridal', 'Bruid of henna', 'Een look die de hele dag blijft zitten. Prijs en proefsessie in overleg.', null, 'in overleg'],
  ] },
];
const GALLERY = [
  ['mu-natural', 'makeup', 'Soft glam'], ['lash-1', 'lash', 'Lash lift'], ['mu-glam-red', 'makeup', 'Full glam met rode lip'], ['lash-mirror', 'lash', 'Lash lift, artist’s view'],
  ['mu-hijab-beige', 'makeup', 'Soft glam'], ['lash-brow', 'lash', 'Lash lift'], ['mu-purple', 'makeup', 'Paarse liner'], ['lash-3', 'lash', 'Lash lift'],
  ['mu-blonde', 'makeup', 'Nude glam'], ['lash-older', 'lash', 'Lash lift'], ['mu-hijab-bordeaux', 'makeup', 'Smokey glam'], ['mu-redlip', 'makeup', 'Wing en rode lip'],
  ['mu-cape-blond', 'makeup', 'Full glam'], ['mu-soft', 'makeup', 'Natural'], ['mu-teddy', 'makeup', 'Roze glam'], ['mu-leopard', 'makeup', 'Bronzed glam'],
];
const RULES = [
  ['Aanbetaling verplicht', 'Voor alle boekingen, zowel lash lifts als make-up, is een aanbetaling verplicht. De boeking is pas definitief zodra de aanbetaling is ontvangen.'],
  ['Annulering & no-show', 'De aanbetaling dient als reservering van de gereserveerde tijd en is niet-restitueerbaar bij te late annuleringen of het niet verschijnen op de afspraak.'],
  ['Tijdstip', 'Kom op tijd. Bij te laat komen wordt de behandeltijd ingekort, of bij meer dan 10 minuten de afspraak geannuleerd met behoud van de aanbetaling.'],
];
// Trainingen: VOORBEELD-opzet. Inhoud, prijs en data aan te vullen vanuit de highlight "Makeup Training".
const TRAININGS = [
  { id: 'self', name: 'Self make-up workshop', who: 'Voor jezelf', len: '± 3 uur', size: 'Kleine groep', text: 'Leer je eigen gezicht kennen: huid voorbereiden, base, contour, ogen en lippen. Je werkt de hele workshop op jezelf, met tips die je thuis meteen toepast.', items: ['Huidvoorbereiding en base', 'Contour en blush voor jouw gezicht', 'Een simpele eye look die blijft zitten', 'Je eigen productlijstje mee naar huis'] },
  { id: 'pro', name: '1-op-1 pro make-up training', who: 'Voor (startende) make-up artists', len: '1 of 2 dagen', size: 'Privé', text: 'Een intensieve training op model, volledig afgestemd op jouw niveau. Van huid en kleurenleer tot soft en full glam, plus tips om je eigen klanten te vinden.', items: ['Huidtypes, kleurenleer en hygiëne', 'Soft glam en full glam op model', 'Lashes plaatsen en lippen', 'Certificaat na afloop'] },
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const pad = (n) => String(n).padStart(2, '0');
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
  cert: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="m9 14-1.5 7 4.5-2.5 4.5 2.5L15 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  drag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 7-5 5 5 5M15 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const logo = (cls = '') => `<span class="logo ${cls}"><span class="logo__b">BEAUTÉ</span><span class="logo__e">by Eliza</span></span>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#efebe4">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#efebe4"/><text x="50" y="62" font-family="Georgia,serif" font-size="40" text-anchor="middle" fill="#1b1916">B</text></svg>')}">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;
const nav = (page) => `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="index.html#top">${logo('logo--sm')}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="index.html#behandelingen">Behandelingen</a><a href="index.html#werk">Werk</a><a href="training.html"${page === 'training' ? ' aria-current="page"' : ''}>Make-up training</a><a href="index.html#regels">Regels</a></nav>
  ${page === 'training' ? '<a class="btn btn--ink btn--sm nav__cta" href="#aanmelden"><span>Aanmelden</span></a>' : '<a class="btn btn--ink btn--sm nav__cta" href="#afspraak"><span>Afspraak</span></a>'}
</header>`;
const footer = `<footer class="foot"><div class="wrap foot__in">${logo()}
  <p>Certified lash &amp; make-up artist<br>Lash lift · Make-up · Lash treatments · Make-up training<br>${site.city}</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="index.html#behandelingen">Behandelingen</a><a href="training.html">Training</a><a href="index.html#afspraak">Afspraak</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.name} · Concept · Geen cookies, geen trackers.</p></div></footer>`;
const toast = '<div class="toast" data-toast role="status" aria-live="polite"></div>';
const price = (p) => (p == null ? 'prijs volgt' : `€${p}`);

// ── index ──────────────────────────────────────────────────────────────────
const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="lashes" data-lashes aria-hidden="true"></canvas>
    <div class="hero__copy">
      <p class="eyebrow">${I.cert}Certified lash &amp; make-up artist · ${site.city}</p>
      <h1 class="hero__title"><span class="ln"><span>Lift your lashes,</span></span> <span class="ln"><span><em>own your look.</em></span></span></h1>
      <p class="hero__lead">Lash lifts, lash treatments en make-up voor elk moment. Plus make-up trainingen voor wie het zelf wil leren.</p>
      <div class="hero__actions"><a class="btn btn--ink magnetic" href="#afspraak"><span>Maak je afspraak</span>${I.arrow}</a><a class="btn btn--line magnetic" href="training.html"><span>Make-up training</span></a></div>
    </div>
    <p class="hero__hint" aria-hidden="true">Scroll · watch the lift</p>
  </div>
</section>`;
const menu = `<section class="section tr" id="behandelingen" aria-labelledby="tr-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Behandelingen</p><h2 class="title" id="tr-h">Lashes <em>&amp; make-up.</em></h2></div><p class="lead">Kies wat je wilt. Tik op <b>+</b> en het staat meteen in je afspraak.</p></div>
    <div class="tr__cols">${MENU.map((g) => `<article class="grp reveal"><figure class="grp__img tilt"><img src="${img(g.img)}" alt="" loading="lazy"><figcaption>${g.name}</figcaption></figure>
      <ul>${g.items.map(([id, n, d, p, t]) => `<li class="row"><div><h3>${n}</h3><p>${d}</p><span class="row__meta">${t}</span></div><button class="add" type="button" data-add="${id}" aria-pressed="false"><b>${price(p)}</b><span class="sr-only"> · ${esc(n)} toevoegen</span>${I.plus}</button></li>`).join('')}</ul></article>`).join('')}</div>
  </div>
</section>`;
const ba = `<section class="section lift" aria-labelledby="lf-h">
  <div class="wrap lift__grid">
    <div class="ba reveal"><div class="ba__frame" data-ba style="--x:50%"><img src="${img('ba-na')}" alt="Na de lash lift: opgekrulde wimpers" loading="lazy"><div class="ba__voor"><img src="${img('ba-voor')}" alt="Voor de lash lift: rechte wimpers" loading="lazy"></div>
      <span class="ba__lbl ba__lbl--l">Voor</span><span class="ba__lbl ba__lbl--r">Na</span><span class="ba__handle">${I.drag}</span><input class="ba__range" type="range" min="0" max="100" value="50" aria-label="Vergelijk voor en na de lash lift"></div></div>
    <div><p class="eyebrow">Lash lift</p><h2 class="title" id="lf-h">Je eigen wimpers, <em>maar dan wakker.</em></h2>
      <p class="lead">Geen extensions, geen mascara nodig. Een lash lift krult je eigen wimpers vanaf de wortel omhoog, zodat je ogen groter en opener lijken. Sleep de lijn en zie het verschil.</p>
      <ul class="facts"><li><b>6–8</b><span>weken resultaat</span></li><li><b>0</b><span>extensions</span></li><li><b>1</b><span>uur in de stoel</span></li></ul></div>
  </div>
</section>`;
const work = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Werk</p><h2 class="title" id="wk-h">Client <em>love.</em></h2></div>
      <div class="filters" role="group" aria-label="Filter">${[['alle', 'Alles'], ['makeup', 'Make-up'], ['lash', 'Lash lift']].map(([k, l], i) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${!i}">${l}</button>`).join('')}</div></div>
    <ul class="grid" data-grid>${GALLERY.map(([n, c, l], i) => `<li class="reveal" data-cat="${c}" style="--d:${(i % 4) * 0.05}s"><button class="shot tilt" type="button" data-zoom="${img(n)}" data-label="${esc(l)}"><img src="${img(n)}" alt="${esc(l)} door Beauté by Eliza" loading="lazy"><span>${esc(l)}</span></button></li>`).join('')}</ul>
    <p class="wk__more"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Meer op Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;
const promo = `<section class="promo" aria-labelledby="pt-h"><div class="wrap promo__in">
  <figure class="promo__img"><img src="${img('mu-hijab-lila')}" alt="" loading="lazy"></figure>
  <div><p class="eyebrow">Make-up training</p><h2 class="title" id="pt-h">Zelf leren <em>schitteren?</em></h2><p class="lead">Van een self make-up workshop tot een 1-op-1 pro training met certificaat. Bekijk het aanbod en meld je direct aan.</p>
  <a class="btn btn--light" href="training.html"><span>Naar de trainingen</span>${I.arrow}</a></div></div></section>`;
const rules = `<section class="section info" id="regels" aria-labelledby="in-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Algemene voorwaarden &amp; regels</p><h2 class="title" id="in-h">Goed om <em>te weten.</em></h2></div><p class="lead">Bedankt voor je medewerking en begrip. Tot snel in de salon! <i>Beauté by Eliza</i></p></div>
    <ol class="rules">${RULES.map(([t, d], i) => `<li class="rule reveal" style="--d:${i * 0.06}s"><span>${pad(i + 1)}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
  </div>
</section>`;
const book = `<section class="section req" id="afspraak" aria-labelledby="rq-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Afspraak</p><h2 class="title" id="rq-h">Direct je afspraak <em>aanvragen.</em></h2>
      <p class="lead">Kies je behandeling en je voorkeur. Je aanvraag staat meteen compleet klaar. Je afspraak is definitief na de aanbetaling.</p>
      <div class="ticket" aria-live="polite"><div class="ticket__head">${logo('logo--sm logo--light')}<p>Jouw afspraak</p></div>
        <ul class="ticket__list" data-ticket-list></ul><p class="ticket__empty" data-ticket-empty>Nog niets gekozen. Tik op + bij <a href="#behandelingen">de behandelingen</a>.</p></div></div>
    <form class="form" data-form="afspraak" data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <div class="field"><span class="field__lbl">Behandeling</span><div class="picked" data-picked></div>
        <select class="quick" data-quick aria-label="Behandeling toevoegen"><option value="">+ Behandeling toevoegen…</option>${MENU.map((g) => `<optgroup label="${g.name}">${g.items.map(([id, n]) => `<option value="${id}">${n}</option>`).join('')}</optgroup>`).join('')}</select></div>
      <label class="field" data-occasion hidden><span class="field__lbl">Gelegenheid <small>(bij make-up)</small></span><input name="occasion" placeholder="Bijv. bruiloft, henna, fotoshoot"></label>
      <div class="field-row"><label class="field"><span class="field__lbl">Datum</span><input type="date" name="date" required></label><label class="field"><span class="field__lbl">Klaar om <small>(voorkeur)</small></span><input type="time" name="time" step="900"></label></div>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <div class="check-row"><label class="check"><input type="checkbox" name="rules" required><span>Ik ga akkoord met de aanbetaling en de regels.</span></label><a href="#regels">Lees de regels</a></div>
      <div class="preview"><span>Je aanvraag</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--ink btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Verstuur aanvraag</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanvraag al ingevuld.' : 'Je aanvraag wordt gekopieerd en Instagram opent: plakken en versturen.'}</p>
    </form>
  </div>
</section>`;

// ── training ───────────────────────────────────────────────────────────────
const trHero = `<section class="thero" id="top"><div class="wrap thero__grid">
  <div><p class="eyebrow">${I.cert}Make-up training · ${site.city}</p>
    <h1 class="title title--xl">Leer het van <em>een certified artist.</em></h1>
    <p class="lead">Of je nu je eigen make-up wilt beheersen of als make-up artist wilt starten: Eliza leert je stap voor stap wat zij in de salon dagelijks doet.</p>
    <div class="hero__actions"><a class="btn btn--ink" href="#aanmelden"><span>Direct aanmelden</span>${I.arrow}</a><a class="btn btn--line btn--line-dark" href="#aanbod"><span>Bekijk het aanbod</span></a></div></div>
  <div class="stack3d" data-stack aria-hidden="true">${['mu-hijab-lila', 'mu-blonde', 'mu-teddy'].map((n, i) => `<figure style="--i:${i}"><img src="${img(n)}" alt=""></figure>`).join('')}</div>
</div></section>`;
const trOffer = `<section class="section offer" id="aanbod" aria-labelledby="of-h"><div class="wrap">
  <div class="head head--split"><div><p class="eyebrow">Aanbod</p><h2 class="title" id="of-h">Kies jouw <em>training.</em></h2></div><p class="lead">Kleine groepen of privé, zodat er volop tijd is voor jouw vragen.</p></div>
  <div class="tcards">${TRAININGS.map((t, i) => `<article class="tcard reveal tilt" style="--d:${i * 0.08}s"><p class="tcard__who">${t.who}</p><h3>${t.name}</h3>
    <ul class="tcard__meta"><li>${t.len}</li><li>${t.size}</li><li>prijs volgt</li></ul><p>${t.text}</p>
    <ul class="ticks">${t.items.map((x) => `<li>${x}</li>`).join('')}</ul>
    <button class="btn ${i ? 'btn--ink' : 'btn--line-dark btn--line'} btn--sm" type="button" data-pick-training="${t.id}"><span>Meld je aan</span>${I.arrow}</button></article>`).join('')}</div>
  <ol class="tsteps">${['Aanmelden via het formulier', 'Bevestiging en aanbetaling', 'Datum vastleggen', 'Training en certificaat'].map((s, i) => `<li><span>${i + 1}</span>${s}</li>`).join('')}</ol>
</div></section>`;
const trForm = `<section class="section req" id="aanmelden" aria-labelledby="am-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Aanmelden</p><h2 class="title" id="am-h">Meld je <em>direct aan.</em></h2>
      <p class="lead">Kies je training en je voorkeur. Je aanmelding staat meteen compleet klaar; Eliza neemt contact met je op over de datum en de aanbetaling.</p>
      <figure class="req__img"><img src="${img('studio')}" alt="" loading="lazy"></figure></div>
    <form class="form" data-form="training" data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <fieldset class="field"><legend>Training</legend><div class="chips chips--col">${TRAININGS.map((t, i) => `<label><input type="radio" name="training" value="${t.id}"${i ? '' : ' checked'}><span><b>${t.name}</b><small>${t.len} · ${t.size}</small></span></label>`).join('')}</div></fieldset>
      <fieldset class="field"><legend>Je ervaring</legend><div class="chips">${['Beginner', 'Een beetje ervaring', 'Ik werk al als MUA'].map((v, i) => `<label><input type="radio" name="level" value="${v}"${i ? '' : ' checked'}><span>${v}</span></label>`).join('')}</div></fieldset>
      <label class="field"><span class="field__lbl">Voorkeur datum of periode</span><input name="when" placeholder="Bijv. een zaterdag in januari"></label>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <label class="field"><span class="field__lbl">Wat wil je vooral leren? <small>(optioneel)</small></span><input name="goal" placeholder="Bijv. contour, eyeliner of glam voor klanten"></label>
      <div class="preview"><span>Je aanmelding</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--ink btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Verstuur aanmelding</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanmelding al ingevuld.' : 'Je aanmelding wordt gekopieerd en Instagram opent: plakken en versturen.'} Je plek is definitief na de aanbetaling.</p>
    </form>
  </div>
</section>`;

const data = { menu: Object.fromEntries(MENU.flatMap((g) => g.items.map(([id, n, , p]) => [id, { n, p, g: g.id }]))), trainings: Object.fromEntries(TRAININGS.map((t) => [t.id, t.name])) };
const json = `<script type="application/json" id="be-data">${JSON.stringify(data)}</script>`;
const index = `${head(`${site.name} · Lash lift & make-up · ${site.city}`, 'Beauté by Eliza in Rotterdam-Zuid: certified lash & make-up artist. Lash lift, lash treatments en make-up, plus make-up trainingen. Vraag direct je afspraak aan.')}
<body>
${nav('index')}
<main id="main">
${hero}
${menu}
${ba}
${work}
${promo}
${rules}
${book}
</main>
${footer}
<a class="dock" data-dock href="#afspraak">${I.plus}<span>Afspraak aanvragen</span></a>
${toast}
${json}
</body>
</html>
`;
const training = `${head(`Make-up training · ${site.name} · ${site.city}`, 'Make-up trainingen bij Beauté by Eliza in Rotterdam-Zuid: self make-up workshop en 1-op-1 pro training met certificaat. Meld je direct aan.')}
<body class="page-training">
${nav('training')}
<main id="main">
${trHero}
${trOffer}
${trForm}
</main>
${footer}
${toast}
${json}
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/training.html', training);
await writeFile('public/404.html', `${head('Pagina niet gevonden', '')}<body><main class="lost">${logo()}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--ink" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex): index + training');
