// Bouwt ./public voor Aluré care. Gebruik: npm run build
// Bron: Instagram @alurecare.nl (bio, grid, highlights "BOOKINGS", "YOU", "ABOUT", "TOOLS"), zie bron/.
// Teksten in haar eigen woorden staan letterlijk zoals in de stories. Geen gezichten van klanten.
import { cp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';

const site = { name: 'Aluré care', instagram: 'alurecare.nl', city: 'Enschede' };
// VOORBEELD: openingstijden, prijs en slotduur staan niet op Instagram. Eén plek om ze aan te passen.
const HOURS = { 2: ['10:00', '18:00'], 3: ['10:00', '18:00'], 4: ['12:00', '20:00'], 5: ['10:00', '18:00'], 6: ['10:00', '16:00'] }; // 0 = zondag
const FACIAL = { n: 'Personalized facial', p: 65, m: 60, treat: 50 }; // p = voorbeeldprijs, m = slot in minuten, treat = "After 50 minutes"
const PROMO = { pct: 10, end: null }; // story "BOOKINGS": "It's not just a facial. Book now 10% off". end: bv. '2027-01-31', of null zolang de actie loopt.

// Highlight TOOLS (letterlijk)
const TOOLS = [
  ['Diepe reiniging', 'Verwijdert onzuiverheden en overtollig talg', 'spark'],
  ['Exfoliatie', 'Verwijdert dode huidcellen voor een gladde huid', 'waves'],
  ['Poriëverfijning', 'Helpt bij een schonere en egalere huid', 'drop'],
  ['Directe glow', 'Een frisse, gezonde en stralende uitstraling', 'gem'],
];
// Wat je kunt verwachten: volgorde opgebouwd uit haar stories en captions ("The first step", "Start of your facial", "The last step", "After 50 minutes").
const STEPS = [
  ['Even landen', 'Take a moment for your self. Je ligt warm onder een zachte deken, je haar netjes weg onder een haarband.', 'Take a moment for your self'],
  ['Jouw huid bekijken', 'De behandeling wordt afgestemd op jouw huidtype en behoeften, zodat jij minder hoeft te bedenken.', ''],
  ['Diepe reiniging', 'Onzuiverheden en overtollig talg worden verwijderd.', ''],
  ['Exfoliatie', 'Met de Reclar worden dode huidcellen verwijderd, voor een gladde huid.', ''],
  ['Poriëverfijning', 'Helpt bij een schonere en egalere huid.', ''],
  ['Masker & rust', 'A gentle pause. Terwijl het masker zijn werk doet, is dit jouw moment.', ''],
  ['Directe glow', 'Een frisse, gezonde en stralende uitstraling.', 'After 50 minutes'],
];
const NOT_JUST = ['it’s a reset for your mind, body & skin', 'time to indulge in self-care', 'your time to pause, breathe & relax', 'investment in long-term skin health'];
const ALSO = ['a gentle pause', 'an emotional reset', 'caring for yourself'];
const SKIN = ['Weet ik niet', 'Normaal', 'Droog', 'Vet', 'Gecombineerd', 'Gevoelig'];
const WISH = ['Diepe reiniging', 'Exfoliatie', 'Poriëverfijning', 'Directe glow', 'Huid klaar voor de winter', 'Even helemaal tot rust komen'];

const SZ = JSON.parse(await readFile('assets/img/sizes.json', 'utf8'));
const wh = (n) => `width="${SZ[n][0]}" height="${SZ[n][1]}"`;
const img = (n) => `/assets/img/${n}.webp`;
const eur = (p) => `€${Number.isInteger(p) ? p : p.toFixed(2).replace('.', ',')}`;
const promoP = Math.round(FACIAL.p * (100 - PROMO.pct)) / 100;
const ig = `https://www.instagram.com/${site.instagram}/`;
const dm = 'https://ig.me/m/alurecare.nl';
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  pin: S(`<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" ${st}/><circle cx="12" cy="9.5" r="2.5" ${st}/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  clock: S(`<circle cx="12" cy="12" r="8.5" ${st}/><path d="M12 7.5V12l3 2" ${st}/>`),
  spark: S(`<path d="M12 3c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5C9.9 8.9 11.4 7.4 12 3Z" ${st}/><path d="M18.5 15.5c.2 1.6.8 2.2 2.5 2.5-1.7.3-2.3.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5Z" ${st}/>`),
  waves: S(`<path d="M3 8c3-2 6 2 9 0s6 2 9 0M3 12c3-2 6 2 9 0s6 2 9 0M3 16c3-2 6 2 9 0s6 2 9 0" ${st}/>`),
  drop: S(`<path d="M12 3.5S6 10 6 14a6 6 0 0 0 12 0c0-4-6-10.5-6-10.5Z" ${st}/>`),
  gem: S(`<path d="M7 4h10l4 5-9 11L3 9Z" ${st}/><path d="M3 9h18M9 4l3 16 3-16" ${st}/>`),
  leaf: S(`<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Z" ${st}/><path d="M5 19 13 11" ${st}/>`),
  moon: S(`<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" ${st}/>`),
  heart: S(`<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" ${st}/>`),
  user: S(`<circle cx="12" cy="8" r="3.5" ${st}/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" ${st}/>`),
  snow: S(`<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" ${st}/>`),
  tag: S(`<path d="M3 12V4h8l10 10-8 8Z" ${st}/><circle cx="7.5" cy="8.5" r="1.3" ${st}/>`),
};
const ICONS = { 'Diepe reiniging': 'spark', Exfoliatie: 'waves', Poriëverfijning: 'drop', 'Directe glow': 'gem', 'Huid klaar voor de winter': 'snow', 'Even helemaal tot rust komen': 'moon' };

// 3D-druppelflesje: 16 panelen vormen een cilinder van mat glas
const bottle = (cls = '') => `<span class="btl ${cls}" aria-hidden="true"><span class="btl__shadow"></span><span class="btl__bulb"></span><span class="btl__collar"></span><span class="btl__spin">${Array.from({ length: 16 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}<span class="btl__label"><img src="${img('logo')}" alt="" width="500" height="500"></span></span><span class="btl__shine"></span></span>`;
const bubbles = `<span class="bub" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>`;
const coin = `<span class="coin js-promo" aria-hidden="true"><span class="coin__f"><small>Book</small>now</span><span class="coin__b">${PROMO.pct}%<small>off</small></span></span>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f4f0ea">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top"><img src="${img('logo')}" alt="" width="44" height="44"><span>Aluré <i>care</i></span></a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#facial">De facial</a><a href="#resultaten">Resultaten</a><a href="#over">Over</a></nav>
    <a class="btn btn--dark btn--sm" href="#boeken">${I.cal}<span>Plan <span class="hide-xs">je facial</span></span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">${I.pin}Facials Enschede</p>
      <h1 class="hero__h" id="hero-h"><span class="hero__brand">Aluré</span><span class="hero__care">care</span></h1>
      <p class="hero__tag">Your skin. Your moment. Your confidence.</p>
      <p class="hero__lead">Facials &amp; personalized skin treatments in Enschede. Lees precies wat je kunt verwachten, bekijk de resultaten en plan direct je facial, zonder eerst te DM’en.</p>
      <div class="hero__cta"><a class="btn btn--dark" href="#boeken">${I.cal}<span>Plan je facial</span></a><a class="btn btn--line" href="#facial"><span>Wat kun je verwachten</span>${I.arrow}</a></div>
      <ul class="facts"><li>${I.clock}± ${FACIAL.treat} minuten alleen voor jou</li><li>${I.user}Afgestemd op jouw huidtype en behoeften</li><li>${I.heart}Also for him</li></ul>
    </div>
    <div class="stage" aria-hidden="true">
      <div class="stage__tilt" data-tilt>
        <div class="arch"><img src="${img('reclar')}" alt="" ${wh('reclar')}><span class="arch__light"></span></div>
        ${bottle()}
        ${coin}
        <p class="pill">Take a moment for your self</p>
        ${bubbles}
      </div>
    </div>
  </div>
  <div class="promo js-promo" role="note"><div class="wrap promo__in"><span class="promo__h">It’s not just a facial</span><span class="promo__mid">Book now</span><b>${PROMO.pct}% off</b><a href="#boeken">Plan je facial ${I.arrow}</a></div></div>
</section>`;

const about = `<section class="section about" id="over" aria-labelledby="ab-h">
  <div class="wrap about__grid">
    <div class="paper reveal" data-tilt>
      <p class="paper__logo" aria-hidden="true">Aluré<i>care</i></p>
      <h2 class="sr" id="ab-h">Over Aluré care</h2>
      <p>ALURÉ staat voor uitstraling.<br>En precies daar wil ALURÉ care aan bijdragen: jouw uitstraling én het moment voor jezelf.</p>
      <hr>
      <p>Geen tijd voor een uitgebreide skincare routine of elke keer zoeken naar de juiste producten? ALURÉ care regelt dit.</p>
      <hr>
      <p>Met de juiste gezichtsbehandeling die aansluit op jouw huidtype en behoeften, zodat jij minder hoeft te bedenken en wél resultaat voelt.</p>
      <p class="paper__pill">Minder zorgen, meer verzorging en je natuurlijke glow back.</p>
      <p class="paper__sign">Your skin. Your glow. Your moment.</p>
    </div>
    <div class="about__side reveal" style="--i:1">
      <p class="eyebrow">Over Aluré care</p>
      <p class="title">Minder zorgen, <i>meer verzorging</i></p>
      <div class="also"><p class="also__h">A facial is also…</p><ul>${ALSO.map((a, i) => `<li style="--i:${i}">${a}</li>`).join('')}</ul></div>
    </div>
  </div>
</section>`;

const facial = `<section class="section facial" id="facial" aria-labelledby="fa-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">De facial</p><h2 class="title" id="fa-h">Wat je kunt <i>verwachten</i></h2>
      <p class="lead">Een persoonlijke gezichtsbehandeling van ± ${FACIAL.treat} minuten. Zo ziet jouw moment eruit, van de eerste stap tot je glow.</p></div>
    <div class="journey">
      <div class="dial reveal" aria-hidden="true">
        <span class="dial__ring"></span>
        ${STEPS.map((_, i) => `<span class="dial__dot" style="--i:${i}"></span>`).join('')}
        <span class="dial__hand"></span>
        <span class="dial__mid"><b>± ${FACIAL.treat}</b><small>minuten</small></span>
      </div>
      <ol class="steps">${STEPS.map(([h, t, cap], i) => `<li class="step reveal" style="--i:${i}"><span class="step__n">${String(i + 1).padStart(2, '0')}</span><div><h3>${h}</h3><p>${t}</p>${cap ? `<small>${cap}</small>` : ''}</div></li>`).join('')}</ol>
    </div>
    <div class="notjust reveal">
      <p class="notjust__h">It’s not just a facial</p>
      <ul>${NOT_JUST.map((t, i) => `<li style="--i:${i}">${t}</li>`).join('')}</ul>
    </div>
  </div>
</section>`;

const tools = `<section class="section tools" id="tools" aria-labelledby="to-h">
  <div class="wrap tools__grid">
    <div class="tools__img reveal" data-tilt><img src="${img('reclar')}" alt="Het Reclar-apparaat in een hand met zwarte handschoen, op een tray met schaaltjes en een kwast" ${wh('reclar')} loading="lazy">
      <span class="hot hot--1"></span><span class="hot hot--2"></span><span class="hot hot--3"></span></div>
    <div>
      <p class="eyebrow">Tools</p><h2 class="title" id="to-h">Werken met <i>de Reclar</i></h2>
      <p class="lead">Wat het apparaat tijdens je facial voor je huid doet:</p>
      <ul class="tl">${TOOLS.map(([h, t, ic], i) => `<li class="reveal" style="--i:${i}"><span class="tl__ic">${I[ic]}</span><div><h3>${h}</h3><p>${t}</p></div></li>`).join('')}</ul>
    </div>
  </div>
</section>`;

const results = `<section class="section results" id="resultaten" aria-labelledby="re-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Resultaten</p><h2 class="title" id="re-h">Your skin, <i>but glowing</i></h2>
      <p class="lead">Dezelfde huid, tijdens en na de facial. Schuif om het verschil te zien.</p></div>
    <figure class="cmp reveal" data-cmp>
      <img class="cmp__a" src="${img('skin-after')}" alt="Na de facial: egale, glanzende huid" ${wh('skin-after')} loading="lazy">
      <div class="cmp__b"><img src="${img('skin-during')}" alt="Tijdens de facial: de huid met een laag product" ${wh('skin-during')} loading="lazy"></div>
      <span class="cmp__line" aria-hidden="true"><span>${I.arrowL}${I.arrow}</span></span>
      <span class="cmp__tag cmp__tag--b">Tijdens</span><span class="cmp__tag cmp__tag--a">Na de facial</span>
      <input class="cmp__in js-only" type="range" min="0" max="100" value="50" aria-label="Schuif tussen tijdens en na de facial" data-cmp-in>
      <figcaption>Close-up van een klant, uit de highlight “ABOUT”. Alleen de huid, zonder gezicht.</figcaption>
    </figure>
    <ul class="wins">${TOOLS.map(([h, t, ic], i) => `<li class="win reveal" style="--i:${i}" data-tilt>${I[ic]}<h3>${h}</h3><p>${t}</p></li>`).join('')}</ul>
    <div class="him reveal">
      <div class="him__img" data-tilt><img src="${img('tray')}" alt="Tray met sponsjes, kwasten, spatels en een pincet voor de facial" ${wh('tray')} loading="lazy"></div>
      <div class="him__txt"><p class="eyebrow eyebrow--light">Ook voor mannen</p><h3 class="title title--light">Also for him</h3><p class="him__sub">His moment. His glow.</p>
        <p>Dezelfde persoonlijke facial, afgestemd op zijn huid. Plan hem hier net zo makkelijk, zonder DM.</p>
        <a class="btn btn--ivory btn--sm" href="#boeken">${I.cal}<span>Plan een facial</span></a></div>
    </div>
  </div>
</section>`;

const tips = `<section class="section tips" id="tips" aria-labelledby="ti-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Huidtips uit de stories</p><h2 class="title" id="ti-h">Things your skin <i>wishes you knew</i></h2></div>
    <div class="tips__grid">
      <figure class="tip tip--img reveal" data-tilt><img src="${img('plate')}" alt="Bord met banaan, blauwe bessen en twee gebakken eieren, met de tekst Feed your skin" ${wh('plate')} loading="lazy"><figcaption><b>Feed your skin</b> Vitamine C &amp; B6 · Boost &amp; glow · Eiwitten</figcaption></figure>
      <div class="tip reveal" style="--i:1" data-tilt>${I.leaf}<h3>Consistency matters more than using lots of products.</h3><p>Minder zoeken naar de juiste producten. Na je facial weet je wat jouw huid nodig heeft.</p></div>
      <div class="tip tip--dark reveal" style="--i:2" data-tilt>${I.snow}<h3>Get your skin ready for the winter</h3><p>Vitamine C &amp; D boost.</p></div>
    </div>
    <p class="more-ig"><a class="btn btn--line" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op @${site.instagram}</span></a></p>
  </div>
</section>`;

const book = `<section class="section book" id="boeken" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">${I.cal}Bookings</p><h2 class="title" id="bk-h">Plan direct, <i>zonder te DM’en</i></h2>
      <p class="lead">Vertel kort iets over je huid, kies een vrij moment en je facial staat meteen vast.</p></div>
    <p class="nojs-only fine center">Online plannen werkt met JavaScript. Je kunt ook een <a href="${dm}">DM sturen op Instagram</a>.</p>
    <div class="book__grid" data-bookwrap>
      <form class="bform" id="bf" novalidate data-book>
        <fieldset class="field"><legend><span class="step-n">1</span>Jouw huid</legend>
          <p class="sublbl" id="skin-l">Huidtype</p>
          <div class="chips" role="radiogroup" aria-labelledby="skin-l">${SKIN.map((s, i) => `<label class="chip"><input type="radio" name="skin" value="${s}"${i ? '' : ' checked'}><span>${s}</span></label>`).join('')}</div>
          <p class="sublbl" id="wish-l">Waar wil je aan werken? <small>(optioneel, meerdere kan)</small></p>
          <div class="wish" role="group" aria-labelledby="wish-l">${WISH.map((w) => `<label class="opt"><input type="checkbox" name="wish" value="${w}"><span>${I[ICONS[w]]}<b>${w}</b></span></label>`).join('')}</div>
        </fieldset>
        <fieldset class="field"><legend><span class="step-n">2</span>Dag en tijd</legend>
          <div class="days" data-days role="radiogroup" aria-label="Kies een dag"></div>
          <div class="days__nav"><button type="button" class="round" data-wk="-1" aria-label="Vorige week">${I.arrowL}</button><span data-wk-l aria-live="polite"></span><button type="button" class="round" data-wk="1" aria-label="Volgende week">${I.arrow}</button></div>
          <div class="slots" data-slots role="radiogroup" aria-label="Kies een tijd"></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step-n">3</span>Jouw gegevens</legend>
          <div class="row"><label class="sub"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="sub"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
          <div class="row"><label class="sub"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label><label class="sub"><span>Allergieën, huidproblemen of medicatie <small>(optioneel)</small></span><input name="note"></label></div>
          <label class="check"><input type="checkbox" name="first"><span>Dit is mijn eerste facial bij Aluré care</span></label>
          <label class="check"><input type="checkbox" name="him"><span>De facial is voor hem</span></label>
        </fieldset>
      </form>
      <aside class="side" aria-label="Je afspraak">
        <div class="appt" data-tilt>
          <div class="appt__top"><img src="${img('logo')}" alt="" width="56" height="56"><span>Your moment</span></div>
          <p class="appt__n">${FACIAL.n}</p>
          <p class="appt__skin" data-a-skin>Huidtype: weet ik niet</p>
          <div class="appt__when"><div><span>Datum</span><b data-a-date>–</b></div><div><span>Tijd</span><b data-a-time>–</b></div><div><span>Duur</span><b>± 1 uur</b></div></div>
          <p class="appt__tot"><span>Totaal</span><b><s class="js-promo">${eur(FACIAL.p)}</s> <span class="js-promo">${eur(promoP)}</span><span class="js-nopromo">${eur(FACIAL.p)}</span></b></p>
          <p class="appt__save js-promo">${I.tag}Book now: ${PROMO.pct}% off</p>
          <p class="appt__ex">Voorbeeldprijs in dit concept</p>
        </div>
        <button class="btn btn--dark btn--full" type="submit" form="bf" data-send>${I.check}<span>Bevestig mijn facial</span></button>
        <p class="err" data-error role="alert"></p>
        <p class="fine">Openingstijden, duur en prijs zijn voorbeelden in dit concept.</p>
      </aside>
    </div>
    <div class="done" data-done hidden tabindex="-1">
      <div class="done__seal">${bottle('btl--seal')}</div><p class="eyebrow">Facial bevestigd</p>
      <h3 class="title done__h">Tot snel, <i data-d-name></i></h3><p>Afspraaknummer <b data-d-ref></b></p>
      <dl class="done__sum" data-d-sum></dl>
      <ul class="done__notes" data-d-notes></ul>
      <p class="fine">Je krijgt een bevestiging per e-mail met het adres in Enschede en de dag ervoor een herinnering.</p>
      <div class="done__btns"><button type="button" class="btn btn--dark btn--sm" data-ics>${I.cal}<span>Zet in mijn agenda</span></button><button type="button" class="btn btn--line btn--sm" data-move>Wijzigen</button><button type="button" class="btn btn--line btn--sm" data-cancel>Annuleren</button><button type="button" class="btn btn--line btn--sm" data-again>Nog een afspraak</button></div>
    </div>
    <details class="backstage reveal"><summary>${I.spark}Kijkje achter de schermen: zo komen afspraken binnen</summary>
      <div class="backstage__in"><p class="fine">Nieuwe afspraken komen hier binnen met huidtype, wensen, eerste-keer-info en contactgegevens, zodat de facial al voorbereid kan worden. In dit concept blijven ze in je eigen browser.</p><ul class="inbox" data-inbox><li class="inbox__empty">Nog geen afspraken.</li></ul></div></details>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">
  <img class="foot__logo" src="${img('logo')}" alt="Aluré care" width="120" height="120">
  <p class="foot__tag">Your skin. Your glow. Your moment.</p>
  <nav aria-label="Contact"><a href="#boeken">${I.cal}Plan je facial</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a><a href="#facial">${I.spark}De facial</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Aluré care · Facials Enschede · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { hours: HOURS, facial: { ...FACIAL, promo: promoP }, promo: PROMO, steps: STEPS.map((s) => s[0]) };
const index = `${head('Aluré care · Facials Enschede · Personalized skin treatments', 'Aluré care: persoonlijke facials in Enschede, afgestemd op jouw huidtype. Lees wat je kunt verwachten, bekijk resultaten en plan direct online.')}
<body>
${nav}
<main id="main">
${hero}
${facial}
${tools}
${results}
${about}
${tips}
${book}
</main>
${footer}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="al-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · Aluré care', 'Deze pagina bestaat niet.')}<body><main class="lost"><img src="${img('logo')}" alt="Aluré care logo" width="200" height="200"><h1 class="title">Deze pagina <i>bestaat niet</i></h1><a class="btn btn--dark" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
