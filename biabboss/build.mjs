// Bouwt ./public voor BIAB BOSS nail studio. Gebruik: npm run build
// Bron: Instagram @biab_boss (bio, grid, highlights Prijslijst, BIAB Cursus, Voor & Na, Nail art), zie bron/.
// Prijzen letterlijk uit highlight "Prijslijst". Gellak staat in de bio maar niet in de prijslijst -> p: null ("prijs volgt").
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = { instagram: 'biab_boss', city: 'Enschede', closed: [0], slots: ['09:30', '11:30', '13:30', '15:30', '17:30'], full: ['2026-12-19', '2026-12-23', '2027-01-02'] };
// set: true = nieuwe set, dan telt de vraag "zit er nog product op je nagels?" mee.
const T = [
  { id: 'biab', n: 'BIAB treatment', p: 55, set: true, s: 'Builder in a bottle op je eigen nagels. Sterk, natuurlijk en met een mooie glans.' },
  { id: 'french', n: 'BIAB French / Nail art', p: 60, set: true, s: 'BIAB met een strakke french of nail art, zoals de swirls en lines uit de gallery.' },
  { id: 'tenen', n: 'BIAB tenen', p: 60, set: true, s: 'BIAB treatment voor je tenen, met alleen kleur of french.' },
  { id: 'russian', n: 'Russian manicure', p: 25, set: false, s: 'Een zorgvuldige manicure van je nagelriemen en nagelranden, voor een strak en verzorgd resultaat.' },
  { id: 'gellak', n: 'Gellak', p: null, set: true, s: 'Gellak in jouw kleur. Staat in de bio, de prijs volgt nog.' },
  { id: 'remove', n: 'Alleen product verwijderen', p: 10, set: false, s: 'Je product veilig verwijderen, zonder nieuwe set.' },
];
const REMOVAL = [['geen', 'Er zit niets op mijn nagels', 0, 'geen kosten'], ['eigen', 'Ja, gezet door Biab Boss', 0, 'gratis'], ['ander', 'Ja, gezet door een andere salon', 10, '+ €10']];
// Kleuren zoals ze in het werk op Instagram terugkomen. De echte "Colors"-highlight vult dit aan.
const COLORS = [
  ['milky', 'Milky white', '#f3ebe4'], ['sheer', 'Sheer pink', '#f0d2cc'], ['nude', 'Nude', '#e3bea9'], ['baby', 'Baby pink', '#f2c0c6'],
  ['lilac', 'Lilac milk', '#d8c8e0'], ['red', 'Classic red', '#9d1f2b'], ['glitter', 'Pink glitter', '#ead0c4'],
];
const SHAPES = [['almond', 'Almond'], ['square', 'Square'], ['round', 'Rond']];
const FRENCH = [['none', 'Geen french', ''], ['white', 'Witte french', '#fbfaf7'], ['red', 'Rode french', '#a01e2a']];
const WORK = [
  ['almond-milky', 'naturel', 'Milky almond'], ['swirl-french', 'french', 'Witte curved french'], ['art-gold-swirl', 'art', 'Gouden swirls'],
  ['red-french', 'french', 'Rode french'], ['almond-nude', 'naturel', 'Nude almond'], ['art-black-lines', 'art', 'Zwarte swirl en french'],
  ['color-french', 'french', 'Multicolor french'], ['line-art', 'art', 'Black line art'], ['glitter-french', 'french', 'Glitter french'],
  ['art-pink-lines', 'art', 'Roze diagonale french'], ['square-french', 'french', 'Square french'], ['glitter-short', 'naturel', 'Korte glitter'],
];
const WCATS = [['naturel', 'Naturel'], ['french', 'French'], ['art', 'Nail art']];
// Voorwaarden letterlijk uit de vastgezette post (alleen "het afspraak" -> "de afspraak").
const TERMS = [
  ['Afspraken', ['De klant moet verhindering voor een afspraak zo spoedig mogelijk, doch uiterlijk 24 uur voorafgaande aan de afspraak aan de salon melden. (Indien de klant deze verplichting niet nakomt, mag de salon 50% van het bedrag voor de afgesproken behandeling aan de klant berekenen.)',
    'Indien de klant meer dan vijftien minuten later dan de afgesproken tijd in de salon komt, wordt de afspraak geannuleerd en mag de salon het gehele bedrag rekenen.',
    'Bij het maken van een afspraak bij Biab Boss gaat u akkoord met deze annuleringsvoorwaarden. Mocht u verhinderd zijn dan kunt u zich afmelden, op de instagram pagina, via dm of via de annuleringslink in uw bevestigingsmail. Bij geen gehoor kunt u een dm achterlaten!']],
  ['Betaling', ['De klant dient direct na afloop van de behandeling de betaling van de behandeling en eventuele producten via contant of pin te voldoen. Het liefst contant!']],
  ['Salon regels', ['Kom alleen naar de afspraak om drukte te vermijden.']],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const eur = (p) => (p == null ? '<span class="price price--tbd">prijs volgt</span>' : `<span class="price">€${p}</span>`);
const ig = `https://www.instagram.com/${site.instagram}/`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  down: S(`<path d="M12 4v12m-5-5 5 5 5-5M5 20h14" ${st}/>`),
  flip: S(`<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
  heart: S('<path fill="currentColor" d="M12 20s-7.5-4.4-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.6 12 20 12 20Z"/>'),
  doc: S(`<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5" ${st}/>`),
};
const wordmark = (cls = '') => `<span class="wm ${cls}"><span class="wm__bb" aria-hidden="true"><span>B</span><span>B</span></span><span class="wm__t"><span class="wm__n">Biab Boss</span><span class="wm__s">nail studio</span></span></span>`;
// 3D-hand: vier vingers met BIAB-nagels. Kleur, vorm en french komen uit CSS-variabelen op [data-hand].
const LAYERS = Array.from({ length: 7 }, (_, i) => `<i style="--z:${i}"></i>`).join('');
const hand = (attrs = '', cls = '') => `<div class="hand ${cls}" ${attrs} aria-hidden="true"><div class="hand__in">${[0, 1, 2, 3].map((i) => `<span class="fing f${i}"><span class="nl">${LAYERS}<b class="nl__top"></b></span></span>`).join('')}<span class="palm"></span></div></div>`;
const look = 'style="--c:#f3ebe4;--tip:#fbfaf7"';

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f6efe8">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top"><img src="${img('logo')}" alt="" width="44" height="44">${wordmark()}</a>
    <nav class="nav__links" aria-label="Hoofdmenu">
      <a href="#prijzen">Prijzen & kleuren</a><a href="#werk">Werk</a><a href="#voor-na">Voor & na</a><a href="#cursus">BIAB cursus</a><a href="#voorwaarden">Voorwaarden</a>
    </nav>
    <a class="btn btn--rose btn--sm" href="#afspraak">${I.cal}<span>Afspraak maken</span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" data-hero aria-labelledby="hero-h">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">${site.city} · BIAB · Russian manicure · Gellak</p>
      <h1 class="hero__h" id="hero-h">Sterke nagels, <em>zachte glans.</em></h1>
      <p class="hero__lead">BIAB, french en nail art bij BIAB BOSS nail studio. Bekijk de prijzen, kies je kleur en maak direct je afspraak, zonder eerst te DM'en.</p>
      <div class="hero__cta"><a class="btn btn--rose" href="#afspraak">${I.cal}<span>Maak direct een afspraak</span></a><a class="btn btn--line" href="#prijzen"><span>Prijslijst & kleuren</span>${I.arrow}</a></div>
      <ul class="hero__usp"><li>${I.check}BIAB vanaf €55</li><li>${I.check}Direct bevestigd</li><li>${I.check}Contant of pin</li></ul>
    </div>
    <div class="hero__stage" data-stage>
      <div class="coin" data-depth="60" aria-hidden="true"><div class="coin__in">${Array.from({ length: 8 }, (_, i) => `<i style="--z:${i}"></i>`).join('')}<img src="${img('logo')}" alt="" width="360" height="360"></div></div>
      <figure class="float fl1" data-depth="110" aria-hidden="true"><img src="${img('art-gold-swirl')}" alt="" width="720" height="645"></figure>
      <figure class="float fl2" data-depth="80" aria-hidden="true"><img src="${img('almond-milky')}" alt="" width="640" height="869"></figure>
      ${hand(`data-hand="hero" ${look}`, 'hand--hero')}
      <p class="hero__look" data-hero-look aria-live="off">Milky white · almond</p>
    </div>
  </div>
</section>`;

const prices = `<section class="section pr" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Prijslijst & kleuren</p><h2 class="title" id="pr-h">Alles op <em>één plek.</em></h2>
    <p class="lead">Links wat het kost, rechts hoe het eruit kan zien. Kies je kleur, vorm en french, en neem je keuze in één klik mee naar je afspraak.</p></div>
    <div class="pr__grid">
      <div class="menu reveal" data-tilt-soft>
        <div class="menu__head"><img src="${img('logo')}" alt="BIAB BOSS nail studio logo" width="72" height="72"><p>Prijslijst</p></div>
        <ul class="menu__list">${T.map((t) => `<li><div><h3>${t.n}</h3><p>${t.s}</p></div>${eur(t.p)}</li>`).join('')}</ul>
        <div class="menu__set"><h3>Voor een nieuwe set</h3>
          <ul><li><span>Product verwijderen, door mij gezet</span><b>gratis</b></li><li><span>Product verwijderen, door een ander gezet</span><b>€10</b></li></ul></div>
        <div class="calc" data-calc>
          <p class="calc__h">Reken je prijs uit</p>
          <div class="calc__row"><label class="sel"><span>Behandeling</span><select name="calc-t">${T.filter((t) => t.set && t.p != null).map((t) => `<option value="${t.id}">${t.n}</option>`).join('')}</select></label>
          <label class="sel"><span>Zit er nog product op?</span><select name="calc-r">${[['geen', 'Nee'], ['eigen', 'Ja, door Biab Boss gezet'], ['ander', 'Ja, door een ander gezet']].map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label></div>
          <p class="calc__out"><span>Totaal</span><b data-calc-out>€55</b></p>
        </div>
      </div>
      <div class="studio reveal" data-studio>
        <div class="studio__vis">${hand(`data-hand="studio" ${look}`, 'hand--studio')}<p class="studio__name" data-studio-name>Milky white · almond</p></div>
        <fieldset class="pick"><legend>Kleur</legend><div class="sw">${COLORS.map(([v, n, c], i) => `<label class="sw__i" style="--sw:${c}"><input type="radio" name="s-color" value="${v}"${i ? '' : ' checked'}><span class="sw__dot${v === 'glitter' ? ' is-glitter' : ''}"></span><span class="sw__n">${n}</span></label>`).join('')}</div></fieldset>
        <div class="pick__row">
          <fieldset class="pick"><legend>Vorm</legend><div class="seg">${SHAPES.map(([v, n], i) => `<label><input type="radio" name="s-shape" value="${v}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('')}</div></fieldset>
          <fieldset class="pick"><legend>French</legend><div class="seg">${FRENCH.map(([v, n], i) => `<label><input type="radio" name="s-french" value="${v}"${i ? '' : ' checked'}><span>${n.replace(' french', '').replace('Geen', 'Geen')}</span></label>`).join('')}</div></fieldset>
        </div>
        <a class="btn btn--rose" href="#afspraak" data-take-look>${I.heart}<span>Boek met deze look</span></a>
        <p class="fine">Kleuren zoals ze in het werk op Instagram terugkomen. In de salon kies je uit de volledige kleurenwaaier.</p>
      </div>
    </div>
  </div>
</section>`;

const work = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Nail art & werk</p><h2 class="title" id="wk-h">Gezet in <em>de studio.</em></h2></div>
    <div class="tabs" role="tablist" aria-label="Filter werk"><button role="tab" type="button" aria-selected="true" data-wtab="all">Alles</button>${WCATS.map(([v, n]) => `<button role="tab" type="button" aria-selected="false" data-wtab="${v}">${n}</button>`).join('')}</div>
    <ul class="wks" data-wks>${WORK.map(([f, c, t], i) => `<li class="wks__i reveal" data-cat="${c}" style="--d:${i % 3}"><figure data-tilt><img src="${img(f)}" alt="${t}, gezet bij BIAB BOSS" width="640" height="732" loading="lazy"><figcaption>${t}</figcaption></figure></li>`).join('')}</ul>
    <p class="center"><a class="btn btn--line" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op @${site.instagram}</span></a></p>
  </div>
</section>`;

const PAIRS = [['voor-1', 'na-1', 'Haar eerste BIAB treatment', 'Uitgegroeide lila nagels werden een frisse, natuurlijke french. Trust the process.'],
  ['voor-2', 'na-2', 'Van afgebeten naar strak', 'Korte, afgebeten nagels kregen met BIAB sterkte en een nette french.']];
const beforeAfter = `<section class="section ba" id="voor-na" aria-labelledby="ba-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Voor & na</p><h2 class="title" id="ba-h">Trust <em>the process.</em></h2>
    <p class="lead">Draai de kaart om en zie het verschil. Echte klanten, zonder filter.</p></div>
    <div class="bas">${PAIRS.map(([v, n, h, p], i) => `<article class="bac reveal" style="--d:${i}">
      <button type="button" class="flip" data-flip aria-pressed="false"><span class="sr">Draai om: </span><span class="flip__in">
        <span class="flip__f"><img src="${img(v)}" alt="Voor: ${h}" width="720" height="${i ? 815 : 776}" loading="lazy"><span class="flip__tag">Voor</span></span>
        <span class="flip__b"><img src="${img(n)}" alt="Na: ${h}" width="720" height="${i ? 697 : 907}" loading="lazy"><span class="flip__tag flip__tag--na">Na</span></span>
      </span></button>
      <div class="bac__t"><h3>${h}</h3><p>${p}</p><span class="bac__hint">${I.flip}Tik op de foto</span></div>
    </article>`).join('')}</div>
  </div>
</section>`;

const MONTHS = ['Januari', 'Februari', 'Maart', 'April', 'Mei', 'Juni'];
const course = `<section class="section cu" id="cursus" aria-labelledby="cu-h">
  <div class="wrap cu__grid">
    <div class="cu__vis reveal" data-cert-stage>
      <div class="cert" data-cert aria-hidden="true">
        <div class="cert__f"><p class="cert__k">Certificate</p><p class="cert__o">of completion</p><span class="cert__rule"></span><p class="cert__s">Biab Clean Manicure cursus</p><p class="cert__name" data-cert-name>Jouw naam</p><div class="cert__seal">${wordmark()}</div></div>
      </div>
      <figure class="cu__post"><img src="${img('cursus-post')}" alt="Instagrampost: 1-daagse cursus, builder gel training voor beginners" width="640" height="871" loading="lazy"></figure>
    </div>
    <div class="cu__copy">
      <div class="reveal">
        <p class="eyebrow">BIAB cursus</p><h2 class="title" id="cu-h">Leer de BIAB <em>clean manicure.</em></h2>
        <p class="lead">Een 1-daagse cursus: builder gel training voor beginners. Je leert de techniek in de studio, met alle tips en tricks, en gaat naar huis met je certificate of completion.</p>
        <ul class="cu__facts"><li><b>1 dag</b><span>in de studio in ${site.city}</span></li><li><b>Beginners</b><span>geen ervaring nodig</span></li><li><b>Certificaat</b><span>certificate of completion</span></li></ul>
      </div>
      <form class="cu-form reveal" data-course novalidate>
        <p class="cu-form__h">Direct aanmelden</p>
        <fieldset class="field"><legend>Voorkeursmaand <small>(2027)</small></legend><div class="months">${MONTHS.map((m) => `<label class="mo"><input type="radio" name="month" value="${m} 2027" required><span>${m.slice(0, 3)}</span></label>`).join('')}</div></fieldset>
        <fieldset class="field"><legend>Voorkeursdag</legend><div class="chips">${['Doordeweeks', 'Zaterdag', 'Maakt niet uit'].map((d, i) => `<label class="chip"><input type="radio" name="day" value="${d}"${i === 2 ? ' checked' : ''}><span>${d}</span></label>`).join('')}</div></fieldset>
        <div class="row"><label class="field"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="field"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
        <label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label>
        <fieldset class="field"><legend>Ervaring</legend><div class="chips">${['Geen, ik begin net', 'Ik oefen al thuis', 'Ik werk al met gellak'].map((e, i) => `<label class="chip"><input type="radio" name="exp" value="${e}"${i ? '' : ' checked'}><span>${e}</span></label>`).join('')}</div></fieldset>
        <p class="error" data-course-error role="alert"></p>
        <button class="btn btn--rose" type="submit">${I.spark}<span>Meld me aan</span></button>
        <p class="fine">Je plek op de lijst staat direct vast. Je hoort de cursusdatum en de prijs voordat je iets betaalt.</p>
      </form>
      <div class="done done--cu" data-course-done hidden tabindex="-1" aria-live="polite">
        <div class="done__seal" aria-hidden="true">${I.check}</div>
        <p class="eyebrow">Je staat op de lijst</p>
        <h3 class="done__h">Welkom bij de cursus, <span data-c-name></span>.</h3>
        <p class="done__ref">Aanmeldnummer <b data-c-ref></b></p>
        <p class="lead">Voorkeur: <b data-c-month></b>. Je krijgt de cursusdatum en de prijs zo snel mogelijk.</p>
      </div>
    </div>
  </div>
</section>`;

const steps = ['Behandeling', 'Look', 'Dag & tijd', 'Gegevens', 'Bevestigen'];
const book = `<section class="section bk" id="afspraak" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Afspraak maken</p><h2 class="title" id="bk-h">Direct een afspraak, <em>geen DM nodig.</em></h2>
    <p class="lead">Kies je behandeling, je look en een vrije tijd. Na het bevestigen staat je afspraak vast en krijg je je bevestiging met annuleringslink.</p></div>
    <div class="bk__grid">
      <form class="bk__form" data-book novalidate>
        <ol class="steps" data-steps>${steps.map((s, i) => `<li data-step-dot="${i}"${i ? '' : ' aria-current="step"'}><span>${i + 1}</span><em>${s}</em></li>`).join('')}</ol>
        <fieldset class="step" data-step="0"><legend class="step__h">1. Welke behandeling?</legend>
          <div class="opts">${T.map((t) => `<label class="opt"><input type="radio" name="treat" value="${t.id}" required><span class="opt__n">${t.n}</span>${eur(t.p)}</label>`).join('')}</div>
          <fieldset class="field rem" data-rem><legend>Zit er nog product op je nagels?</legend><div class="chips">${REMOVAL.map(([v, n, , x], i) => `<label class="chip"><input type="radio" name="removal" value="${v}"${i ? '' : ' checked'}><span>${n} <small>${x}</small></span></label>`).join('')}</div></fieldset>
        </fieldset>
        <fieldset class="step" data-step="1"><legend class="step__h">2. Kies je look</legend>
          <div class="lk">
            <div class="lk__vis">${hand(`data-hand="book" ${look}`, 'hand--book')}</div>
            <div>
              <fieldset class="pick"><legend>Kleur</legend><div class="sw sw--sm">${COLORS.map(([v, n, c], i) => `<label class="sw__i" style="--sw:${c}"><input type="radio" name="color" value="${v}"${i ? '' : ' checked'}><span class="sw__dot${v === 'glitter' ? ' is-glitter' : ''}"></span><span class="sw__n">${n}</span></label>`).join('')}<label class="sw__i sw__i--salon"><input type="radio" name="color" value="salon"><span class="sw__dot"></span><span class="sw__n">Kies ik in de salon</span></label></div></fieldset>
              <fieldset class="pick"><legend>Vorm</legend><div class="seg">${SHAPES.map(([v, n], i) => `<label><input type="radio" name="shape" value="${v}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('')}</div></fieldset>
              <fieldset class="pick"><legend>French</legend><div class="seg">${FRENCH.map(([v, n], i) => `<label><input type="radio" name="french" value="${v}"${i ? '' : ' checked'}><span>${n.replace(' french', '')}</span></label>`).join('')}</div></fieldset>
            </div>
          </div>
          <label class="field"><span>Inspiratie of nail art-wens <small>(optioneel)</small></span><input name="art" placeholder="Bijv. gouden swirls zoals in de gallery"></label>
        </fieldset>
        <fieldset class="step" data-step="2"><legend class="step__h">3. Kies je dag en tijd</legend>
          <div class="cal" data-cal>
            <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
            <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => `<span>${x}</span>`).join('')}</div>
            <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een dag"><p class="fine">De kalender laadt met JavaScript.</p></div>
            <ul class="cal__lg" aria-hidden="true"><li><i class="lg lg--free"></i>Tijden vrij</li><li><i class="lg lg--full"></i>Vol of gesloten</li><li><i class="lg lg--pick"></i>Jouw dag</li></ul>
          </div>
          <p class="picked" data-picked aria-live="polite">Nog geen dag gekozen.</p>
          <div class="slots" data-slots role="group" aria-label="Kies een tijd"></div>
          <label class="field wish"><span>Past geen enkele tijd? <small>(optioneel)</small></span><input name="wish" placeholder="Laat je voorkeur achter, bijv. liever 's avonds"></label>
        </fieldset>
        <fieldset class="step" data-step="3"><legend class="step__h">4. Jouw gegevens</legend>
          <div class="row"><label class="field"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="field"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
          <label class="field"><span>E-mail <small>(voor je bevestiging en annuleringslink)</small></span><input name="email" type="email" autocomplete="email" required></label>
          <label class="check"><input type="checkbox" name="first"><span>Dit is mijn eerste BIAB treatment</span></label>
        </fieldset>
        <fieldset class="step" data-step="4"><legend class="step__h">5. Controleer en bevestig</legend>
          <dl class="sum" data-sum></dl>
          <ul class="rules"><li>${I.check}Betalen direct na afloop, contant of pin (liefst contant)</li><li>${I.check}Kom alleen naar de afspraak om drukte te vermijden</li></ul>
          <label class="check"><input type="checkbox" name="terms" required><span>Ik ga akkoord met de <a href="#voorwaarden">voorwaarden</a>: afmelden uiterlijk 24 uur vooraf, anders 50%. Meer dan 15 minuten te laat betekent geannuleerd en het hele bedrag.</span></label>
        </fieldset>
        <p class="error" data-error role="alert"></p>
        <div class="bk__nav"><button type="button" class="btn btn--line" data-prev>${I.arrowL}<span>Terug</span></button><button type="button" class="btn btn--dark" data-next><span>Verder</span>${I.arrow}</button><button type="submit" class="btn btn--rose" data-submit>${I.check}<span>Bevestig afspraak</span></button></div>
      </form>
      <div class="done" data-done hidden tabindex="-1" aria-live="polite">
        <div class="done__seal" aria-hidden="true">${I.check}</div>
        <p class="eyebrow">Afspraak bevestigd</p>
        <h3 class="done__h">Tot snel, <span data-d-name></span>.</h3>
        <p class="done__ref">Afspraaknummer <b data-d-ref></b></p>
        <dl class="sum" data-d-sum></dl>
        <div class="done__act"><button type="button" class="btn btn--rose" data-ics>${I.down}<span>Zet in je agenda</span></button><button type="button" class="btn btn--line" data-cancel><span>Afmelden</span></button><button type="button" class="btn btn--line" data-again><span>Nog een afspraak</span></button></div>
        <p class="fine">Je bevestiging komt per e-mail, met een annuleringslink. Afmelden kan kosteloos tot 24 uur vooraf.</p>
      </div>
      <aside class="bk__side">
        <div class="ticket" data-ticket>
          <p class="ticket__k">Jouw afspraak</p>
          <p class="ticket__t" data-k-treat>Kies een behandeling</p>
          <p class="ticket__l" data-k-look>Milky white · almond</p>
          <p class="ticket__w" data-k-when>Dag en tijd nog open</p>
          <p class="ticket__p" data-k-price></p>
          <img class="ticket__logo" src="${img('logo')}" alt="" width="64" height="64">
        </div>
        <ul class="perks"><li>${I.check}<span><b>Direct vast</b> geen DM en geen wachten op antwoord</span></li><li>${I.check}<span><b>Bevestiging per e-mail</b> met agenda-bestand en annuleringslink</span></li><li>${I.check}<span><b>Prijs vooraf</b> inclusief eventueel verwijderen</span></li></ul>
        <p class="cal__ex">Concept: de agenda en bezette tijden zijn een voorbeeld. Geboekte tijden in deze demo blijven alleen in jouw browser.</p>
      </aside>
    </div>
    <details class="backstage reveal" data-backstage><summary>${I.spark}<span>Kijkje achter de schermen: zo komt een afspraak binnen bij Biab Boss</span></summary>
      <div class="backstage__in"><p class="fine">In de live-versie zie je hier je dagoverzicht met naam, behandeling, kleur en vorm, en krijg je een melding bij elke nieuwe afspraak of cursus-aanmelding.</p><ul class="agenda" data-agenda><li class="agenda__empty">Nog geen afspraken in deze demo. Maak er hierboven een.</li></ul></div>
    </details>
  </div>
</section>`;

const terms = `<div class="view view--vw" id="voorwaarden" data-view="voorwaarden" aria-labelledby="vw-h" tabindex="-1">
  <section class="vw-hero">
    <div class="wrap">
      <a class="back" href="#top">${I.arrowL}<span>Terug naar Biab Boss</span></a>
      <p class="eyebrow">Biab Boss nail studio</p>
      <h1 class="vw-h" id="vw-h">Voor<em>waarden.</em></h1>
      <p class="lead">Bij het maken van een afspraak bij Biab Boss ga je akkoord met deze voorwaarden. Kort samengevat:</p>
      <ul class="keys"><li><b>24 u</b><span>vooraf afmelden, anders 50%</span></li><li><b>15 min</b><span>te laat: geannuleerd, hele bedrag</span></li><li><b>Contant</b><span>of pin, direct na afloop</span></li><li><b>Alleen</b><span>komen, om drukte te vermijden</span></li></ul>
    </div>
  </section>
  <section class="section vw">
    <div class="wrap vw__grid">
      <nav class="vw__toc" aria-label="Onderdelen">${TERMS.map(([h], i) => `<a href="#vw-${i}"><span>${String(i + 1).padStart(2, '0')}</span>${h}</a>`).join('')}</nav>
      <div class="vw__body">${TERMS.map(([h, ps], i) => `<article class="vw__a" id="vw-${i}"><h2><span>${String(i + 1).padStart(2, '0')}</span>${h}</h2>${ps.map((p) => `<p>${p}</p>`).join('')}</article>`).join('')}
        <article class="vw__a vw__a--note"><h2><span>${I.heart}</span>Andere tijd?</h2><p>Bij andere gewenste tijden of voorkeur voor een afspraak: laat je wens achter bij het maken van je afspraak, of stuur een DM.</p></article>
        <div class="vw__cta"><a class="btn btn--rose" href="#afspraak">${I.cal}<span>Akkoord, afspraak maken</span></a><button type="button" class="btn btn--line" data-print>${I.doc}<span>Print of bewaar als pdf</span></button></div>
      </div>
    </div>
  </section>
</div>`;

const footer = `<footer class="foot"><div class="wrap foot__in"><img src="${img('logo')}" alt="BIAB BOSS nail studio" width="110" height="110">
  <p class="foot__tag">Biab · Russian manicure · Gellak · ${site.city}</p>
  <nav aria-label="Footer"><a href="#prijzen">Prijzen & kleuren</a><a href="#cursus">BIAB cursus</a><a href="#voorwaarden">Voorwaarden</a><a href="#afspraak">Afspraak maken</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} BIAB BOSS nail studio · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = {
  t: Object.fromEntries(T.map((t) => [t.id, { n: t.n, p: t.p, set: t.set }])),
  rem: Object.fromEntries(REMOVAL.map(([v, n, p]) => [v, { n, p }])),
  colors: Object.fromEntries(COLORS.map(([v, n, c]) => [v, { n, c }])),
  shapes: Object.fromEntries(SHAPES), french: Object.fromEntries(FRENCH.map(([v, n, c]) => [v, { n, c }])),
  closed: site.closed, slots: site.slots, fullDays: site.full,
};
const index = `${head('BIAB BOSS nail studio · BIAB & Russian manicure in Enschede', 'BIAB BOSS nail studio in Enschede: BIAB treatment, french en nail art, Russian manicure en gellak. Bekijk prijzen en kleuren, maak direct een afspraak en meld je aan voor de BIAB cursus.')}
<body>
${nav}
<main id="main">
<div class="view" data-view="home">
${hero}
${prices}
${work}
${beforeAfter}
${course}
${book}
</div>
${terms}
</main>
${footer}
<a class="dock" data-dock href="#afspraak">${I.cal}<span>Afspraak maken</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="bb-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · BIAB BOSS', 'Deze pagina bestaat niet.')}<body><main class="lost"><img src="${img('logo')}" alt="BIAB BOSS nail studio" width="140" height="140"><h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--rose" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
