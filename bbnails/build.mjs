// Builds ./public for bbnails.nl (Natural Nail Treatment, Enschede). Usage: npm run build
// Source: Instagram @bbnails.nl (profile, grid, highlights "Prices SEPT 26" and "PRESS ON NAILS"), see bron/.
// CONCEPT: opening days, time slots and booked times are an example. Press-on price is not public yet.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'bbnails.nl', city: 'Enschede', instagram: 'bbnails.nl',
  // Empty = the request is copied and Instagram opens. With a number it goes straight to WhatsApp.
  whatsapp: '',
  // EXAMPLE agenda: closed days (0 = Sunday), fully booked dates and times per day.
  closed: [0, 1],
  full: ['2026-12-12', '2026-12-19', '2026-12-23', '2026-12-24', '2027-01-09'],
  slots: ['09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30'],
};
// From the highlight "Prices SEPT 26": [id, name, price, short text, icon]
const TREAT = [
  ['biab', 'BIAB behandeling', 50, 'Sterke, natuurlijke nagels met BIAB. Je eigen nagels, maar dan mooier en steviger.', 'nail'],
  ['gellac', 'BIAB + Gellac', 55, 'BIAB als stevige basis met een gellak-kleur naar keuze erover.', 'bottle'],
  ['french', 'French tip', 60, 'BIAB met een strakke french tip: klassiek wit, soft of in kleur.', 'french'],
];
const EXTRA = [
  ['rem', 'Removal', 20, 'Verwijderen van je huidige set.', 'spark'],
  ['rem2', 'Removal', 25, '(niet door mij gezet)', 'tool'],
  ['art', 'Nail Art', 1, 'per nagel', 'heart'],
];
const PRESS = { steps: [
  ['Stuur een aanvraag', 'Voor een pasafspraak. Via deze site kan dat nu direct.'],
  ['Juiste maat', 'We bepalen samen de juiste maat (tips).'],
  ['Op maat gemaakt', 'Ik maak jouw persoonlijke BIAB Press-On Nails.'],
  ['Ophalen', 'Je komt nog een keer langs om ze op te halen.'],
] };
const SHAPES = [['square', 'Square'], ['squoval', 'Squoval'], ['round', 'Rond'], ['almond', 'Amandel']];
const COLORS = [['milky', 'Milky white', '#f6e9e4'], ['pink', 'Soft pink', '#f3c9c4'], ['nude', 'Nude', '#e7bfa6'], ['french', 'French wit', '#f4d3cc'], ['red', 'Rode french', '#f4d3cc']];
// [file, category, caption]
const WORK = [
  ['f-soft', 'french', 'Soft french'], ['n-milky', 'naturel', 'Milky BIAB'], ['a-flower-red', 'art', 'French met bloem'], ['k-burgundy', 'kleur', 'Burgundy'],
  ['n-pink-sq', 'naturel', 'Soft pink'], ['f-blue', 'french', 'Blauwe french'], ['a-flower-white', 'art', 'Bloem accent'], ['n-pearl', 'naturel', 'Pearl'],
  ['f-cherry', 'french', 'Rode french'], ['k-coral', 'kleur', 'Coral'], ['n-soft-almond', 'naturel', 'Milky amandel'], ['a-dots', 'art', 'Dots'],
  ['f-classic', 'french', 'Witte french'], ['k-sage', 'kleur', 'Sage'], ['n-ring', 'naturel', 'Nude roze'], ['a-ombre', 'art', 'Glitter ombre'],
  ['f-deep', 'french', 'Micro french'], ['k-lilac', 'kleur', 'Lila'], ['n-peach', 'naturel', 'Peach'], ['f-silver', 'french', 'Zilveren french'],
  ['a-flower-pink', 'art', 'Bloemetjes'], ['k-red', 'kleur', 'Deep red'], ['n-two-hands', 'naturel', 'BIAB naturel'], ['f-red', 'french', 'Red tip'],
];
const STRIP = ['n-almond', 'f-square', 'k-pink', 'a-glitter-tip', 'n-fur', 'f-white', 'k-white', 'a-dot', 'n-rose', 'f-brown', 'k-rose', 'n-milky-sq', 'a-sparkle', 'n-nude'];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const S = (p, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${extra}>${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`),
  arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  close: S(`<path d="M6 6l12 12M18 6 6 18" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  wa: S('<path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/>'),
  heart: S(`<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" ${st}/>`),
  heartF: S('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" fill="currentColor"/>'),
  spark: S('<path d="M12 3c.5 4.2 2.8 6.5 7 7-4.2.5-6.5 2.8-7 7-.5-4.2-2.8-6.5-7-7 4.2-.5 6.5-2.8 7-7Z" fill="currentColor"/>'),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  pin: S(`<path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" ${st}/><circle cx="12" cy="10" r="2.3" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4L19 7" ${st}/>`),
  // price-list icons, line style like her list
  nail: S(`<path d="M8.5 20V9.5a3.5 3.5 0 0 1 7 0V20" ${st}/><path d="M10 9.5a2 2 0 0 1 4 0" ${st}/><path d="M18 4.5l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4Z" fill="currentColor"/>`),
  bottle: S(`<rect x="7.5" y="11" width="9" height="9.5" rx="1.6" ${st}/><path d="M10 11V8h4v3M10.8 8V3.5h2.4V8" ${st}/>`),
  french: S(`<path d="M8.5 20V9.5a3.5 3.5 0 0 1 7 0V20" ${st}/><path d="M8.6 9.2c1.2.9 5.6.9 6.8 0" ${st}/><path d="M9 8.4a3 3 0 0 1 6 0c-1.4.6-4.6.6-6 0Z" fill="currentColor" opacity=".35"/>`),
  sparkles: S('<path d="M10 4c.5 3.6 2.4 5.5 6 6-3.6.5-5.5 2.4-6 6-.5-3.6-2.4-5.5-6-6 3.6-.5 5.5-2.4 6-6Z" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M18 14c.2 1.5 1 2.3 2.5 2.5-1.5.2-2.3 1-2.5 2.5-.2-1.5-1-2.3-2.5-2.5 1.5-.2 2.3-1 2.5-2.5Z" fill="currentColor"/>'),
  tool: S(`<path d="M6 18 17 7M8.5 19.5 19.5 8.5" ${st}/><path d="M17 4.5l2.5 2.5M4 14l1.5 1.5M6 12l1.5 1.5" ${st}/>`),
};
const ICON = { nail: I.nail, bottle: I.bottle, french: I.french, spark: I.sparkles, tool: I.tool, heart: I.heart };
const logo = (cls = '') => `<span class="logo ${cls}"><img src="${img('logo')}" alt="" width="44" height="44"><span class="logo__t">bbnails<small>.nl</small></span></span>`;
const eur = (n) => `€${n}`;

// one nail for the press-on preview, drawn in a 40x80 box
const nailPath = {
  square: 'M6 78V20Q6 6 20 6Q34 6 34 20V78Z',
  squoval: 'M6 78V22Q6 6 20 6Q34 6 34 22V78Z',
  round: 'M6 78V24Q6 4 20 4Q34 4 34 24V78Z',
  almond: 'M6 78V30Q8 10 20 2Q32 10 34 30V78Z',
};

const head = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>bbnails.nl · Natural Nail Treatment · BIAB in ${site.city}</title>
<meta name="description" content="bbnails.nl: BIAB, French tip en nail art in Enschede, plus BIAB Press-On Nails op maat. Bekijk de prijzen en boek direct je nail date.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f4ece3">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top" aria-label="bbnails.nl, naar boven">${logo()}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#prijzen">Prijzen</a><a href="#presson">Press-ons</a><a href="#werk">Werk</a><a href="#over">Over</a></nav>
  <a class="btn btn--ink btn--sm nav__cta" href="#boek"><span>Boek je nail date</span></a>
</header>`;

const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <canvas class="tips" data-tips aria-hidden="true"></canvas>
    <div class="hero__copy">
      <p class="eyebrow">${I.spark}Natural Nail Treatment · ${site.city}</p>
      <h1 class="hero__title"><span class="sr-only">bbnails.nl: </span><span class="ln"><span>Nails</span></span> <span class="ln"><span class="script">with love</span></span></h1>
      <p class="hero__lead">BIAB, french en nail art die er natuurlijk uitzien en lang mooi blijven. En nieuw: BIAB Press-On Nails, op maat gemaakt voor jou.</p>
      <div class="hero__actions"><a class="btn btn--ink magnetic" href="#boek">${I.cal}<span>Boek je nail date</span></a><a class="btn btn--line magnetic" href="#prijzen"><span>Bekijk prijzen</span></a></div>
    </div>
    <p class="hero__set" data-set-lbl aria-hidden="true"><span class="script">Jouw set</span><small>op maat gemaakt</small></p>
    <p class="hero__hint" aria-hidden="true">Scroll</p>
  </div>
</section>`;

const strip = `<div class="strip" aria-hidden="true"><div class="strip__in">${[...STRIP, ...STRIP].map((n) => `<img src="${img(n)}" alt="" loading="lazy">`).join('')}</div></div>`;

const priceRow = ([id, n, p, t, ic], kind) => `<li class="row reveal"><span class="row__ic">${ICON[ic]}</span>
  <span class="row__n"><b>${n}</b><small>${t}</small></span><span class="row__dots" aria-hidden="true"></span>
  <span class="row__p">${id === 'art' ? '€1,00 <small>PN</small>' : `${p} €`}</span>
  ${kind === 't' ? `<button class="row__add" type="button" data-pick="${id}" aria-pressed="false" aria-label="Kies ${esc(n)}">${I.heart}<span>Kies</span></button>` : ''}</li>`;
const prices = `<section class="section pr" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap pr__grid">
    <div class="pr__side">
      <p class="eyebrow">Prijslijst · sept 2026</p>
      <h2 class="title" id="pr-h">Behandelingen <em>&amp; prijzen.</em></h2>
      <p class="lead">Alles op één plek. Tik op een behandeling en hij staat meteen klaar in je boeking.</p>
      <figure class="pr__illus reveal"><img src="${img('illus')}" alt="Illustratie van de nagelstyliste van bbnails" loading="lazy"></figure>
    </div>
    <div class="menu tilt reveal">
      <p class="menu__top" aria-hidden="true">${I.heart}</p>
      <p class="menu__h">PRICELIST</p>
      <p class="menu__s script">Nails with love</p>
      <p class="menu__b">bbnails</p>
      <ul class="rows">${TREAT.map((t) => priceRow(t, 't')).join('')}</ul>
      <p class="menu__sub">Extra's</p>
      <ul class="rows rows--x">${EXTRA.map((t) => priceRow(t, 'x')).join('')}</ul>
      <p class="menu__foot"><span class="script">Extra liefde</span><small>voor jouw nagels</small></p>
    </div>
  </div>
</section>`;

const press = `<section class="section po" id="presson" aria-labelledby="po-h">
  <div class="wrap">
    <div class="po__head">
      <div><p class="eyebrow eyebrow--lt">${I.spark}Nieuw · BIAB</p><h2 class="po__title" id="po-h"><span>BIAB</span><span class="script">Press-On Nails</span></h2></div>
      <div><p class="po__tags">Sterke · natuurlijke · langdurige nagels zonder schade</p><p class="pill">Op maat gemaakt voor jou</p></div>
    </div>
    <div class="po__grid">
      <div class="po__look">
        <figure class="po__img reveal"><img src="${img('presson')}" alt="BIAB Press-On Nails van bbnails op een hand" loading="lazy"></figure>
        <div class="kit" data-kit aria-label="Voorbeeld van jouw set"><p class="kit__t"><span class="script">Jouw set</span><small data-kit-lbl>Squoval · Milky white · Kort</small></p>
          <svg class="kit__nails" viewBox="0 0 250 100" data-kit-svg role="img" aria-label="Voorbeeld van vijf press-on nagels">${[0, 1, 2, 3, 4].map((i) => { const s = [0.78, 0.92, 1, 0.94, 0.7][i]; return `<g transform="translate(${8 + i * 48} ${96 - 80 * s}) scale(${s})"><path class="kit__base" d="${nailPath.squoval}"/><path class="kit__tip" d="${nailPath.squoval}"/><path class="kit__gloss" d="M12 18q2-8 8-9"/></g>`; }).join('')}</svg></div>
      </div>
      <div class="po__side">
        <ol class="steps">${PRESS.steps.map(([t, x], i) => `<li class="reveal" style="--d:${i * 0.06}s"><span>${i + 1}</span><b>${t}</b><p>${x}</p></li>`).join('')}</ol>
        <div class="cfg" data-cfg>
          <fieldset><legend>Vorm</legend><div class="opts">${SHAPES.map(([v, l], i) => `<label><input type="radio" name="shape" value="${v}"${i === 1 ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
          <fieldset><legend>Kleur</legend><div class="opts opts--c">${COLORS.map(([v, l, c], i) => `<label><input type="radio" name="color" value="${v}"${i ? '' : ' checked'}><span><i style="--c:${c}" class="sw sw--${v}"></i>${l}</span></label>`).join('')}</div></fieldset>
          <fieldset><legend>Lengte</legend><div class="opts">${[['kort', 'Kort'], ['medium', 'Medium']].map(([v, l], i) => `<label><input type="radio" name="length" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</div></fieldset>
          <div class="mani">${I.sparkles}<p><b>Manicure aanbevolen</b>Voor het mooiste en langste resultaat raden we aan om vooraf een manicure te boeken. Hierbij worden je nagelriemen verzorgd en je natuurlijke nagels voorbereid, zodat de BIAB Press-On Nails perfect zitten.</p></div>
          <label class="check check--lt"><input type="checkbox" name="mani" checked><span>Ja, ik wil graag een manicure vooraf</span></label>
          <button class="btn btn--gold btn--full" type="button" data-order>${I.cal}<span>Bestel &amp; plan je pasafspraak</span></button>
          <p class="fine fine--lt">Prijs op aanvraag: je hoort de prijs bij je pasafspraak.</p>
        </div>
      </div>
    </div>
  </div>
</section>`;

const work = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Werk</p><h2 class="title" id="wk-h">Zacht, clean <em>&amp; natuurlijk.</em></h2></div>
      <div><p class="lead">Van soft french tot milky BIAB. Filter op stijl en tik op een foto om hem groot te zien.</p>
      <div class="filters" role="group" aria-label="Filter op stijl">${[['alle', 'Alles'], ['french', 'French'], ['naturel', 'Naturel'], ['kleur', 'Kleur'], ['art', 'Nail art']].map(([v, l], i) => `<button class="chip" type="button" data-f="${v}" aria-pressed="${!i}">${l}</button>`).join('')}</div></div></div>
    <ul class="wall" data-wall>${WORK.map(([n, c, l], i) => `<li data-cat="${c}" class="reveal" style="--d:${(i % 4) * 0.05}s"><button class="shot tilt" type="button" data-zoom="${img(n)}" data-label="${esc(l)}"><img src="${img(n)}" alt="${esc(l)} door bbnails" loading="lazy"><span>${esc(l)}</span></button></li>`).join('')}</ul>
    <p class="wk__more"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Meer op Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;

const about = `<section class="section ab" id="over" aria-labelledby="ab-h"><div class="wrap ab__grid">
  <div class="ab__pics"><figure class="ab__me reveal"><img src="${img('me')}" alt="De nagelstyliste achter bbnails" loading="lazy"></figure><img class="ab__logo reveal" src="${img('logo')}" alt="" loading="lazy"></div>
  <div><p class="eyebrow">Human behind the account</p><h2 class="title" id="ab-h">Extra liefde <em>voor jouw nagels.</em></h2>
    <p class="lead">bbnails is een BIAB-salon in ${site.city} met één focus: natural nail treatment. Je eigen nagels sterk, verzorgd en natuurlijk mooi, met een set die bij jou past.</p>
    <ul class="facts"><li><b>BIAB</b><span>salon</span></li><li><b>${site.city}</b><span>${I.pin}op afspraak</span></li><li><b>Press-ons</b><span>op maat</span></li></ul></div>
</div></section>`;

const book = `<section class="section bk" id="boek" aria-labelledby="bk-h">
  <div class="wrap bk__grid">
    <div class="bk__side">
      <p class="eyebrow">Book your nail date</p><h2 class="title" id="bk-h">Kies je dag <em>&amp; tijd.</em></h2>
      <p class="lead">Kies je behandeling, een vrije dag en een tijd. Je boeking staat meteen compleet klaar, zonder heen-en-weer in de DM's.</p>
      <div class="cal" data-cal>
        <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
        <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => `<span>${x}</span>`).join('')}</div>
        <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een datum"></div>
        <ul class="cal__lg" aria-hidden="true"><li><i class="lg lg--free"></i>Vrij</li><li><i class="lg lg--full"></i>Volgeboekt</li><li><i class="lg lg--pick"></i>Jouw dag</li></ul>
        <p class="cal__status" data-cal-status aria-live="polite">Nog geen dag gekozen.</p>
        <p class="cal__ex">Voorbeeldagenda: open dagen en bezette tijden zijn een voorbeeld tot hij gekoppeld is aan de echte agenda.</p>
      </div>
    </div>
    <form class="form" data-form="boek" data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <fieldset class="field"><legend>Behandeling</legend><div class="opts opts--t">${[...TREAT.map(([id, n, p]) => [id, n, eur(p)]), ['press', 'Press-On pasafspraak', 'op aanvraag']].map(([v, l, p], i) => `<label><input type="radio" name="treat" value="${v}"${i ? '' : ' checked'}><span><b>${l}</b><small>${p}</small></span></label>`).join('')}</div></fieldset>
      <p class="hint" data-press-cfg hidden></p>
      <div class="field-row">
        <label class="field"><span class="field__lbl">Removal</span><select name="removal"><option value="">Niet nodig</option><option value="rem">Ja, door bbnails gezet (€20)</option><option value="rem2">Ja, niet door mij gezet (€25)</option></select></label>
        <div class="field"><span class="field__lbl" id="art-l">Nail art <small>(€1 per nagel)</small></span><div class="stepper" role="group" aria-labelledby="art-l"><button type="button" data-art="-1" aria-label="Eén nagel minder">−</button><output name="artn" data-art-n aria-live="polite">0</output><button type="button" data-art="1" aria-label="Eén nagel meer">+</button></div><input type="hidden" name="art" value="0"></div>
      </div>
      <div class="field"><span class="field__lbl">Datum</span><p class="picked" data-picked>Kies een dag in de kalender.</p><input type="hidden" name="date"></div>
      <fieldset class="field"><legend>Tijd</legend><div class="slots" data-slots><p class="fine">Kies eerst een dag.</p></div></fieldset>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <label class="field"><span class="field__lbl">Wensen of inspiratie <small>(optioneel)</small></span><input name="notes" placeholder="Bijv. soft french, kort en squoval"></label>
      <div class="total"><div><span>Jouw nail date</span><p data-t-what></p><p data-t-when></p></div><b data-t-sum></b></div>
      <div class="preview"><span>Je bericht</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--ink btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Boek je nail date</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je boeking al ingevuld.' : 'Je boeking wordt gekopieerd en Instagram opent: plakken en versturen. Je afspraak staat vast zodra bbnails hem bevestigt.'}</p>
    </form>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo('logo--lg')}
  <p class="script foot__s">Nails with love</p>
  <p>Natural Nail Treatment · BIAB salon<br>${site.city}</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#prijzen">Prijzen</a><a href="#presson">Press-ons</a><a href="#boek">Boeken</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} bbnails.nl · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = {
  t: Object.fromEntries([...TREAT.map(([id, n, p]) => [id, { n, p }]), ['press', { n: 'BIAB Press-On pasafspraak', p: null }]]),
  rem: { rem: { n: 'Removal', p: 20 }, rem2: { n: 'Removal (niet door mij gezet)', p: 25 } },
  closed: site.closed, full: site.full, slots: site.slots, shapes: Object.fromEntries(SHAPES), colors: Object.fromEntries(COLORS.map(([v, l, c]) => [v, { l, c }])), paths: nailPath,
};
const index = `${head}
<body>
${nav}
<main id="main">
${hero}
${strip}
${prices}
${press}
${work}
${about}
${book}
</main>
${footer}
<a class="dock" data-dock href="#boek">${I.cal}<span>Boek je nail date</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="bb-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head}<body><main class="lost">${logo('logo--lg')}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--ink" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
