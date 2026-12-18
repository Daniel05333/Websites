// Bouwt ./public voor SAIA beauty. Gebruik: npm run build
// Bron: Instagram @saia__beauty (bio, grid, highlights ACADEMY, PDRN, POLICIES), zie bron/.
// CONCEPT: prijzen staan nog niet in de bron (die staan op Lookster) -> price: null toont "prijs volgt".
// Vul een prijs in als getal (bijv. price: 95) en hij verschijnt overal: kaart, boeking, bevestiging.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = { instagram: 'saia__beauty', closed: [0], slots: ['09:30', '11:00', '12:30', '14:00', '15:30', '17:00'], full: ['2026-12-19', '2026-12-24', '2027-01-02'] };
const CATS = [['facials', 'Facials'], ['pmu', 'PMU'], ['brows', 'Brows']];
// Behandelingen uit de bio + grid. price/dur: null tot de Lookster-lijst erbij is.
const T = [
  { id: 'deepclean', cat: 'facials', n: 'Deepclean facial', img: 'peel', price: null, dur: null,
    s: 'Een diepe reiniging voor een frisse, heldere huid.',
    how: ['Huidanalyse en dubbele reiniging', 'Peeling en stoom om de poriën te openen', 'Onzuiverheden zorgvuldig verwijderen', 'Kalmerend masker en verzorging'],
    for: 'Onzuiverheden, mee-eters, een doffe of vette huid.' },
  { id: 'hydrafacial', cat: 'facials', n: 'Hydrafacial', img: 'hydrafacial', price: null, dur: null,
    s: 'Reinigen, exfoliëren en hydrateren in één behandeling.',
    how: ['Reinigen en zacht exfoliëren', 'Poriën leegzuigen met de hydra-techniek', 'Serums inmasseren voor vocht en glow', 'Afronden met bescherming'],
    for: 'Iedereen die direct een frisse, stralende huid wil.' },
  { id: 'pdrn', cat: 'facials', n: 'PDRN microneedling', img: 'pdrn-facial', price: null, dur: null, tag: 'Signature',
    s: 'Microneedling gecombineerd met PDRN, voor huidvernieuwing van binnenuit.',
    how: ['Reinigen en verdoven waar nodig', 'Microneedling met de pen', 'PDRN wordt in de huid gewerkt', 'Kalmerend masker en nazorgadvies'],
    for: 'Vergrote poriën, littekens, fijne lijntjes en rimpels.' },
  { id: 'microneedling', cat: 'facials', n: 'Microneedling', img: 'mask', price: null, dur: null,
    s: 'Fijne naaldjes zetten de huid aan tot eigen herstel.',
    how: ['Reinigen en voorbereiden', 'Microneedling met de pen', 'Serum en kalmerend masker', 'Nazorgadvies mee naar huis'],
    for: 'Huidtextuur, poriën, acnelittekens en fijne lijntjes.' },
  { id: 'skinbooster', cat: 'facials', n: 'Skinboosters', img: 'facial-calm', price: null, dur: null,
    s: 'Een intensieve vochtboost voor glow en een egale huid.',
    how: ['Huidanalyse en reiniging', 'De booster wordt in de huid gebracht', 'Kalmeren en beschermen', 'Advies voor de beste opbouw'],
    for: 'Een droge, vermoeide of doffe huid.' },
  { id: 'lipblush', cat: 'pmu', n: 'PMU lipblush', img: 'lipblush', price: null, dur: null,
    s: 'Semi-permanente kleur op de lippen: zachte blush, mooie contour.',
    how: ['Kleur en vorm samen kiezen', 'Verdoven voor comfort', 'Pigment laag voor laag inbrengen', 'Nazorg en een afspraak voor de touch-up'],
    for: 'Lippen met meer kleur en definitie, zonder lipstick.' },
  { id: 'ombre', cat: 'pmu', n: 'PMU ombre brows', img: 'brows-ombre', price: null, dur: null,
    s: 'Poederachtige brows: zacht aan het begin, voller naar de staart.',
    how: ['Brows meten en mappen op jouw gezicht', 'Kleur kiezen bij je haar en huid', 'Pigment inbrengen met de ombre-techniek', 'Nazorg en een afspraak voor de touch-up'],
    for: 'Elke ochtend perfecte brows, zonder potlood.' },
  { id: 'lamination', cat: 'brows', n: 'Brow lamination', img: 'brow-lam', price: null, dur: null,
    s: 'Je eigen haartjes in model gezet voor volle, strakke brows.',
    how: ['Brows meten en mappen', 'Haartjes in model zetten', 'Fixeren en verzorgen', 'Styling en eventueel kleur'],
    for: 'Volle, gekamde brows die weken in model blijven.' },
  { id: 'browstyling', cat: 'brows', n: 'Brow styling', img: 'brows-natural', price: null, dur: null,
    s: 'Mappen, epileren of waxen en verven: brows die bij je gezicht passen.',
    how: ['Brows meten en mappen', 'Vorm bijwerken', 'Verven indien gewenst', 'Afwerken en stylen'],
    for: 'Strakke, verzorgde brows in jouw vorm.' },
];
// Salonbeleid, letterlijk uit highlight POLICIES ("SAIA BEAUTY – Salonbeleid")
const POLICY = [
  ['Afspraken & annuleringen', ['Behandelingen vinden uitsluitend plaats op afspraak.', 'Annuleren of verzetten kan kosteloos tot 24 uur vóór de afspraak.', 'Bij annulering binnen 24 uur of bij een no-show wordt 50% van de kosten van de geboekte behandeling in rekening gebracht.', 'SAIA BEAUTY behoudt zich het recht voor om een aanbetaling te vragen bij het maken van een afspraak.']],
  ['Te laat komen', ['Kom op tijd zodat de behandeling optimaal kan worden uitgevoerd.', 'Bij meer dan 15 minuten te laat kan de behandeling worden ingekort of geannuleerd.', 'De volledige of gedeeltelijke behandelingskosten kunnen alsnog in rekening worden gebracht.']],
  ['Betaling', ['Betaling dient direct na afloop van de behandeling te worden voldaan.', 'Aanbetalingen worden niet gerestitueerd bij een te late annulering of no-show.', 'Cadeaubonnen zijn één jaar geldig vanaf de uitgiftedatum en zijn niet inwisselbaar voor contanten.']],
  ['Gezondheid & veiligheid', ['De klant is verplicht vóór de behandeling alle relevante medische informatie te verstrekken, waaronder allergieën, medicijngebruik, zwangerschap, huidproblemen of andere medische aandoeningen die van invloed kunnen zijn op de behandeling.', 'Indien deze informatie niet, onjuist of onvolledig wordt verstrekt, is SAIA BEAUTY niet verantwoordelijk voor eventuele gevolgen.', 'SAIA BEAUTY behoudt zich het recht voor om een behandeling te weigeren of uit te stellen wanneer dit vanuit gezondheid of veiligheid noodzakelijk wordt geacht.']],
  ['Allergieën & reacties', ['SAIA BEAUTY werkt uitsluitend met professionele producten en volgens de geldende hygiëne- en veiligheidsrichtlijnen.', 'Ondanks zorgvuldig handelen kan nooit volledig worden uitgesloten dat een allergische reactie, irritatie of overgevoeligheidsreactie ontstaat.', 'De klant begrijpt en accepteert dat iedere huid anders kan reageren op een behandeling of product.']],
  ['Nazorg', ['De klant is verantwoordelijk voor het opvolgen van de verstrekte nazorgadviezen.', 'Schade, infecties of een verminderd resultaat als gevolg van het niet opvolgen van deze instructies vallen onder verantwoordelijkheid van de klant.']],
  ['Resultaat & klachten', ['Iedere behandeling wordt zorgvuldig en professioneel uitgevoerd.', 'Omdat iedere huid en ieder lichaam anders reageert, kunnen resultaten per persoon verschillen. Er wordt geen garantie gegeven op een specifiek eindresultaat.', 'Bent u niet tevreden? Meld dit dan binnen 3 dagen na de behandeling, zodat samen naar een passende oplossing kan worden gekeken.', 'Indien een klacht gegrond blijkt, krijgt SAIA BEAUTY eerst de gelegenheid de behandeling kosteloos te herstellen indien dit redelijkerwijs mogelijk is.']],
  ['Geen geld-terug-garantie', ['Op uitgevoerde behandelingen wordt geen geld teruggegeven.', 'Betalingen worden niet gerestitueerd wanneer de behandeling correct is uitgevoerd.', 'Dit doet geen afbreuk aan de wettelijke rechten van de consument.']],
  ['Kinderen & begeleiding', ['Om rust en veiligheid in de salon te waarborgen verzoeken wij klanten zonder kinderen of extra begeleiding naar de afspraak te komen, tenzij vooraf anders is afgesproken.']],
  ['Productverkoop', ['Geopende of gebruikte producten kunnen vanwege hygiëne niet worden geretourneerd.', 'Ongeopende en onbeschadigde producten kunnen binnen de wettelijke termijn worden geretourneerd, mits voorzien van aankoopbewijs.']],
  ['Privacy', ['Persoonsgegevens worden uitsluitend gebruikt voor het uitvoeren van behandelingen, afspraken en administratie.', 'Gegevens worden vertrouwelijk behandeld en niet gedeeld met derden, tenzij de wet dit verplicht.']],
  ['Akkoord', ['Door het maken van een afspraak verklaart de klant: kennis te hebben genomen van dit salonbeleid; alle relevante medische informatie naar waarheid te hebben verstrekt; akkoord te gaan met de behandeling en de bijbehorende voorwaarden.']],
];
const WORK = [['hydra-steam', 'facials', 'Hydrafacial met stoom'], ['brows-eye', 'brows', 'Zachte, gestylede brows'], ['lipblush', 'pmu', 'PMU lipblush'], ['facial-band', 'facials', 'Na de facial'],
  ['brow-lam', 'brows', 'Brow lamination'], ['look-glow', 'facials', 'Glow'], ['brows-ombre', 'pmu', 'Brows close-up'], ['hydrafacial', 'facials', 'Hydrafacial'],
  ['brows-soft', 'brows', 'Brows na behandeling'], ['peel', 'facials', 'Deepclean facial'], ['look-curls', 'facials', 'Natural beauty'], ['brow-map', 'brows', 'Brow mapping'],
  ['facial-lashes', 'facials', 'Facial'], ['look-brows', 'brows', 'Brows & glow'], ['microneedling', 'facials', 'Facial met stoom']];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const price = (p) => (p == null ? '<span class="price price--tbd">prijs volgt</span>' : `<span class="price">€${p}</span>`);
const ig = `https://www.instagram.com/${site.instagram}/`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  down: S(`<path d="M12 4v12m-5-5 5 5 5-5M5 20h14" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
  gift: S(`<rect x="3.5" y="9" width="17" height="11" rx="1.5" ${st}/><path d="M2.5 9h19M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9Zm0 0c2-4 6-4 6-1.5S14 9 12 9Z" ${st}/>`),
};
const wordmark = (cls = '') => `<span class="wm ${cls}"><span class="wm__s">SA<span class="wm__i">i</span>A</span><span class="wm__b">Beauty</span></span>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f3ece2">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top">${wordmark()}</a>
    <nav class="nav__links" aria-label="Hoofdmenu">
      <a href="#behandelingen">Behandelingen</a><a href="#pdrn">PDRN</a><a href="#werk">Werk</a><a href="#beleid">Salonbeleid</a><a href="#academy" class="nav__ac">Academy</a>
    </nav>
    <a class="btn btn--gold btn--sm" href="#boeken">${I.cal}<span>Boek online</span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" data-hero aria-labelledby="hero-h">
  <div class="hero__stage" data-stage aria-hidden="true">
    <figure class="float f1" data-depth="70"><img src="${img('hydra-steam')}" alt="" width="640" height="732"></figure>
    <figure class="float f2" data-depth="120"><img src="${img('brows-eye')}" alt="" width="640" height="732"></figure>
    <figure class="float f3" data-depth="40"><img src="${img('lipblush')}" alt="" width="640" height="732"></figure>
    <figure class="float f4" data-depth="95"><img src="${img('facial-band')}" alt="" width="640" height="732"></figure>
    <div class="emboss" data-emboss>${Array.from({ length: 14 }, (_, i) => `<span class="emboss__l" style="--z:${i}">SA<span>i</span>A</span>`).join('')}<span class="emboss__top">SA<span>i</span>A</span><span class="emboss__b">Beauty</span></div>
    <canvas class="dust" data-dust></canvas>
  </div>
  <div class="wrap hero__copy">
    <p class="eyebrow">Facials · Brows · PMU · Academy</p>
    <h1 class="hero__h" id="hero-h">Elevate your <em>natural beauty.</em></h1>
    <p class="hero__lead">Van deepclean facial tot hydrafacial, van ombre brows tot lipblush. Kies je behandeling en boek je afspraak direct hier, zonder app en zonder DM.</p>
    <div class="hero__cta"><a class="btn btn--gold" href="#boeken">${I.cal}<span>Boek direct online</span></a><a class="btn btn--line" href="#academy"><span>SAIA Beauty Academy</span>${I.arrow}</a></div>
    <ul class="hero__usp"><li>${I.check}Direct bevestigd</li><li>${I.check}Kosteloos verzetten tot 24 uur</li><li>${I.check}In je eigen agenda</li></ul>
  </div>
</section>`;

const card = (t) => `<article class="tr reveal" data-cat="${t.cat}" data-tilt>
  <figure class="tr__img"><img src="${img(t.img)}" alt="${esc(t.n)} bij SAIA beauty" width="640" height="732" loading="lazy">${t.tag ? `<span class="tr__tag">${t.tag}</span>` : ''}</figure>
  <div class="tr__body">
    <div class="tr__top"><h3>${t.n}</h3>${price(t.price)}</div>
    <p>${t.s}</p>
    <p class="tr__for"><b>Ideaal voor</b> ${t.for}</p>
    <details class="tr__how"><summary>Zo gaat het</summary><ol>${t.how.map((h) => `<li>${h}</li>`).join('')}</ol></details>
    <a class="tr__book" href="#boeken" data-pick="${t.id}"><span>Boek ${t.n}</span>${I.arrow}</a>
  </div>
</article>`;
const treatments = `<section class="section tr-sec" id="behandelingen" aria-labelledby="tr-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Behandelingen</p><h2 class="title" id="tr-h">Van PMU tot hydrafacial, <em>helder uitgelegd.</em></h2>
    <p class="lead">Per behandeling zie je wat het is, voor wie het werkt en hoe de afspraak verloopt. Twijfel je? Kies de behandeling die het dichtst in de buurt komt en zet je vraag erbij.</p></div>
    <div class="tabs" role="tablist" aria-label="Soort behandeling"><button role="tab" type="button" aria-selected="true" data-tab="all">Alles</button>${CATS.map(([v, n]) => `<button role="tab" type="button" aria-selected="false" data-tab="${v}">${n}</button>`).join('')}</div>
    <div class="trs" data-trs>${T.map(card).join('')}</div>
  </div>
</section>`;

const pdrn = `<section class="section pd" id="pdrn" aria-labelledby="pd-h">
  <div class="wrap pd__grid">
    <div class="pd__vis reveal">
      <figure class="pd__img"><img src="${img('pdrn-bed')}" alt="Behandelstoel met PDRN microneedling-set klaar" width="900" height="1321" loading="lazy"></figure>
      <div class="orbit" data-orbit aria-hidden="true"><div class="orbit__ring">${['Vergrote poriën', 'Littekens', 'Fijne lijntjes & rimpels'].map((x, i) => `<span style="--i:${i}">${x}</span>`).join('')}</div><p class="orbit__c">The power of<b>PDRN</b></p></div>
    </div>
    <div class="pd__copy reveal">
      <p class="eyebrow">Signature treatment</p><h2 class="title" id="pd-h">PDRN <em>microneedling facial.</em></h2>
      <p class="lead">PDRN is een huidverbeterend ingrediënt dat met microneedling diep in de huid wordt gewerkt. Bij SAIA zet je er de huid mee aan tot vernieuwing.</p>
      <ul class="pd__list"><li><b>Vergrote poriën</b><span>verfijnen</span></li><li><b>Littekens</b><span>minder zichtbaar</span></li><li><b>Fijne lijntjes & rimpels</b><span>zachter</span></li></ul>
      <p class="fine">Resultaten verschillen per huid. Je krijgt vooraf advies en na afloop nazorginstructies mee.</p>
      <a class="btn btn--gold" href="#boeken" data-pick="pdrn">${I.cal}<span>Boek PDRN microneedling</span></a>
    </div>
  </div>
</section>`;

const work = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Werk</p><h2 class="title" id="wk-h">Resultaten <em>uit de salon.</em></h2></div>
    <div class="tabs tabs--sm" role="tablist" aria-label="Filter werk"><button role="tab" type="button" aria-selected="true" data-wtab="all">Alles</button>${CATS.map(([v, n]) => `<button role="tab" type="button" aria-selected="false" data-wtab="${v}">${n}</button>`).join('')}</div>
    <ul class="wks" data-wks>${WORK.map(([f, c, t], i) => `<li class="wks__i reveal" data-cat="${c}" style="--d:${i % 4}"><figure data-tilt><img src="${img(f)}" alt="${t}" width="640" height="732" loading="lazy"><figcaption>${t}</figcaption></figure></li>`).join('')}</ul>
    <p class="center"><a class="btn btn--line" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op @${site.instagram}</span></a></p>
  </div>
</section>`;

const steps = ['Behandeling', 'Dag & tijd', 'Gegevens', 'Bevestigen'];
const book = `<section class="section bk" id="boeken" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Online boeken</p><h2 class="title" id="bk-h">Je afspraak, <em>direct vast.</em></h2>
    <p class="lead">Kies je behandeling, je dag en je tijd. Na het bevestigen staat je afspraak meteen in de agenda en krijg je je bevestiging, zonder app, account of DM.</p></div>
    <div class="bk__grid">
      <form class="bk__form" data-book novalidate>
        <ol class="steps" data-steps>${steps.map((s, i) => `<li data-step-dot="${i}"${i ? '' : ' aria-current="step"'}><span>${i + 1}</span>${s}</li>`).join('')}</ol>
        <fieldset class="step" data-step="0"><legend class="step__h">1. Welke behandeling?</legend>
          ${CATS.map(([v, n]) => `<p class="grp">${n}</p><div class="opts">${T.filter((t) => t.cat === v).map((t) => `<label class="opt"><input type="radio" name="treat" value="${t.id}" required><span class="opt__n">${t.n}</span>${price(t.price)}</label>`).join('')}</div>`).join('')}
        </fieldset>
        <fieldset class="step" data-step="1"><legend class="step__h">2. Kies je dag en tijd</legend>
          <div class="cal" data-cal>
            <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
            <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => `<span>${x}</span>`).join('')}</div>
            <div class="cal__grid" data-cal-grid role="group" aria-label="Kies een dag"><p class="fine">De kalender laadt met JavaScript.</p></div>
            <ul class="cal__lg" aria-hidden="true"><li><i class="lg lg--free"></i>Tijden vrij</li><li><i class="lg lg--full"></i>Volgeboekt</li><li><i class="lg lg--pick"></i>Jouw dag</li></ul>
          </div>
          <p class="picked" data-picked aria-live="polite">Nog geen dag gekozen.</p>
          <div class="slots" data-slots role="group" aria-label="Kies een tijd"></div>
        </fieldset>
        <fieldset class="step" data-step="2"><legend class="step__h">3. Jouw gegevens</legend>
          <div class="row"><label class="field"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="field"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
          <label class="field"><span>E-mail <small>(voor je bevestiging)</small></span><input name="email" type="email" autocomplete="email" required></label>
          <label class="check"><input type="checkbox" name="first"><span>Dit is mijn eerste afspraak bij SAIA</span></label>
          <label class="field"><span>Medische info <small>(allergieën, medicijnen, zwangerschap, huidproblemen)</small></span><textarea name="medical" rows="2" placeholder="Niets bijzonders? Laat leeg."></textarea></label>
          <label class="field"><span>Opmerking <small>(optioneel)</small></span><input name="notes" placeholder="Bijv. gewenste kleur, vraag vooraf"></label>
        </fieldset>
        <fieldset class="step" data-step="3"><legend class="step__h">4. Controleer en bevestig</legend>
          <dl class="sum" data-sum></dl>
          <label class="check"><input type="checkbox" name="policy" required><span>Ik ga akkoord met het <a href="#beleid">salonbeleid</a>: kosteloos annuleren of verzetten tot 24 uur vooraf, daarna of bij no-show 50%.</span></label>
        </fieldset>
        <p class="error" data-error role="alert"></p>
        <div class="bk__nav"><button type="button" class="btn btn--line" data-prev>${I.arrowL}<span>Terug</span></button><button type="button" class="btn btn--dark" data-next><span>Verder</span>${I.arrow}</button><button type="submit" class="btn btn--gold" data-submit>${I.check}<span>Bevestig afspraak</span></button></div>
      </form>
      <div class="done" data-done hidden tabindex="-1" aria-live="polite">
        <div class="done__seal" aria-hidden="true">${I.check}</div>
        <p class="eyebrow">Afspraak bevestigd</p>
        <h3 class="done__h">Tot snel, <span data-d-name></span>.</h3>
        <p class="done__ref">Boekingsnummer <b data-d-ref></b></p>
        <dl class="sum" data-d-sum></dl>
        <div class="done__act"><button type="button" class="btn btn--gold" data-ics>${I.down}<span>Zet in je agenda</span></button><button type="button" class="btn btn--line" data-cancel><span>Annuleren</span></button><button type="button" class="btn btn--line" data-again><span>Nog een afspraak</span></button></div>
        <p class="fine">Je bevestiging komt per e-mail. Annuleren of verzetten is kosteloos tot 24 uur vooraf.</p>
      </div>
      <aside class="bk__side">
        <div class="ticket" data-ticket>
          <p class="ticket__k">Jouw afspraak</p>
          <p class="ticket__t" data-k-treat>Kies een behandeling</p>
          <p class="ticket__w" data-k-when>Dag en tijd nog open</p>
          <p class="ticket__p" data-k-price></p>
          <div class="ticket__wm">${wordmark()}</div>
        </div>
        <ul class="perks"><li>${I.check}<span><b>Direct vast</b> geen wachten op een reactie</span></li><li>${I.check}<span><b>Bevestiging per e-mail</b> en een agenda-bestand</span></li><li>${I.check}<span><b>Zelf annuleren</b> kosteloos tot 24 uur vooraf</span></li></ul>
        <p class="cal__ex">Concept: de agenda en bezette tijden zijn een voorbeeld. Geboekte tijden in deze demo blijven alleen in jouw browser.</p>
      </aside>
    </div>
    <details class="backstage reveal" data-backstage><summary>${I.spark}<span>Kijkje achter de schermen: zo komt een boeking binnen bij SAIA</span></summary>
      <div class="backstage__in"><p class="fine">In de live-versie zie je hier je dag-overzicht, met naam, behandeling en medische info, en krijg je een melding bij elke nieuwe boeking of aanmelding.</p><ul class="agenda" data-agenda><li class="agenda__empty">Nog geen boekingen in deze demo. Maak er hierboven een.</li></ul></div>
    </details>
  </div>
</section>`;

const policy = `<section class="section pol" id="beleid" aria-labelledby="pol-h">
  <div class="wrap pol__grid">
    <div class="pol__side reveal">
      <p class="eyebrow">Salonbeleid</p><h2 class="title" id="pol-h">Kwaliteit, hygiëne <em>en duidelijkheid.</em></h2>
      <p class="lead">Bij SAIA BEAUTY staan kwaliteit, hygiëne, veiligheid en klanttevredenheid centraal. Door een afspraak te maken ga je akkoord met deze salonvoorwaarden.</p>
      <ul class="keys"><li><b>24 u</b><span>kosteloos annuleren of verzetten</span></li><li><b>50%</b><span>bij annuleren binnen 24 uur of no-show</span></li><li><b>15 min</b><span>later kan inkorten of annuleren betekenen</span></li><li><b>1 jaar</b><span>geldigheid cadeaubon</span></li></ul>
      <figure class="gift"><img src="${img('cadeaubon')}" alt="SAIA cadeaubon in een box met zwart lint" width="640" height="730" loading="lazy"><figcaption>${I.gift}Cadeaubonnen zijn één jaar geldig vanaf de uitgiftedatum.</figcaption></figure>
    </div>
    <div class="pols">${POLICY.map(([h, items], i) => `<details class="pl"${i < 1 ? ' open' : ''}><summary><span class="pl__n">${String(i + 1).padStart(2, '0')}</span>${h}</summary><ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul></details>`).join('')}</div>
  </div>
</section>`;

// ---------- Academy (aparte pagina: #academy) ----------
const MONTHS = ['Januari 2027', 'Februari 2027', 'Maart 2027', 'April 2027', 'Mei 2027', 'Juni 2027'];
const academy = `<div class="view view--ac" id="academy" data-view="academy" aria-labelledby="ac-h" tabindex="-1">
  <section class="ac-hero">
    <div class="wrap ac-hero__grid">
      <div class="ac-hero__copy">
        <a class="back" href="#top">${I.arrowL}<span>Terug naar SAIA beauty</span></a>
        <p class="eyebrow eyebrow--l">SAIA Beauty Academy</p>
        <h1 class="ac-h" id="ac-h">Ready to become <em>your own boss.</em></h1>
        <p class="lead lead--l">Start het nieuwe jaar met jouw carrière als brow artist. In de 3-daagse Brow Artist opleiding leer je het vak, en je gaat naar huis met je eigen cursusmateriaal en certificaat.</p>
        <p class="ac-status"><span class="dot"></span>Alle cursusdagen van dit jaar zijn fully booked. De inschrijving voor 2027 is open.</p>
        <a class="btn btn--gold" href="#ac-aanmelden">${I.spark}<span>Meld je direct aan</span></a>
      </div>
      <div class="ac-hero__vis" data-cert-stage aria-hidden="true">
        <div class="cert" data-cert>
          <div class="cert__f"><p class="cert__k">SAIA Beauty</p><p class="cert__brand">Brow<br>Specialist</p><span class="cert__rule"></span><p class="cert__c">Certificaat</p><p class="cert__s">voor het behalen van de cursus</p><p class="cert__pill">Brow Specialist</p><p class="cert__name" data-cert-name>Jouw naam</p></div>
          <div class="cert__b"><img src="${img('academy-box')}" alt="" width="1000" height="755"></div>
        </div>
      </div>
    </div>
  </section>
  <section class="section ac">
    <div class="wrap">
      <div class="ac-cards">
        <article class="acc reveal"><p class="acc__n">3</p><h2>dagen</h2><p>De 3-daagse Brow Artist opleiding, gegeven door SAIA Beauty Academy.</p></article>
        <article class="acc reveal"><p class="acc__n">1</p><h2>cursusboek</h2><p>Exclusief, nieuw cursusmateriaal: Basisopleiding Brow Specialist.</p></article>
        <article class="acc reveal"><p class="acc__n">${I.spark}</p><h2>certificaat</h2><p>Na afronding ontvang je het certificaat Basisopleiding Brow Specialist.</p></article>
      </div>
      <div class="ac-grid">
        <div class="reveal">
          <p class="eyebrow">Wat je meekrijgt</p><h2 class="title">Alles voor je start <em>als brow artist.</em></h2>
          <ul class="incl">
            <li>${I.check}<span><b>Cursusboek Brow Specialist</b> om alles na te lezen, ook na de cursus</span></li>
            <li>${I.check}<span><b>Exclusief cursusmateriaal</b> van SAIA Beauty Academy</span></li>
            <li>${I.check}<span><b>Certificaat</b> Basisopleiding Brow Specialist</span></li>
            <li>${I.check}<span><b>In een SAIA-box</b> met lint, klaar om mee naar huis te nemen</span></li>
          </ul>
          <p class="fine">Programma per dag, investering en cursusdata worden aangevuld door SAIA.</p>
        </div>
        <figure class="ac-img reveal" data-tilt><img src="${img('academy-box')}" alt="Cursusboek Brow Specialist en certificaat in een zwarte SAIA-box" width="1000" height="755" loading="lazy"></figure>
      </div>
      <div class="ac-form-wrap" id="ac-aanmelden">
        <div class="head reveal"><p class="eyebrow">Aanmelden</p><h2 class="title">Meld je aan <em>voor 2027.</em></h2>
        <p class="lead">Kies je voorkeursmaand en laat je gegevens achter. Je plek op de lijst staat direct vast, SAIA neemt contact op met de cursusdata en de betaalinformatie.</p></div>
        <form class="ac-form" data-ac novalidate>
          <fieldset class="field"><legend>Voorkeursmaand</legend><div class="months">${MONTHS.map((m, i) => `<label class="mo"><input type="radio" name="month" value="${m}" required><span>${m.split(' ')[0]}<small>2027</small></span></label>`).join('')}</div></fieldset>
          <div class="row"><label class="field"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="field"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
          <label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label>
          <fieldset class="field"><legend>Ervaring</legend><div class="exp">${['Geen, ik begin net', 'Een beetje, ik oefen al', 'Ik werk al in de beauty'].map((e, i) => `<label class="chip"><input type="radio" name="exp" value="${e}"${i ? '' : ' checked'}><span>${e}</span></label>`).join('')}</div></fieldset>
          <label class="field"><span>Vraag of motivatie <small>(optioneel)</small></span><textarea name="q" rows="3"></textarea></label>
          <p class="error" data-ac-error role="alert"></p>
          <button class="btn btn--gold" type="submit">${I.spark}<span>Aanmelding versturen</span></button>
        </form>
        <div class="done done--ac" data-ac-done hidden tabindex="-1" aria-live="polite">
          <div class="done__seal" aria-hidden="true">${I.check}</div>
          <p class="eyebrow">Je staat op de lijst</p>
          <h3 class="done__h">Welkom bij de Academy, <span data-a-name></span>.</h3>
          <p class="done__ref">Aanmeldnummer <b data-a-ref></b></p>
          <p class="lead">Voorkeur: <b data-a-month></b>. SAIA neemt contact met je op met de data en de betaalinformatie.</p>
          <a class="btn btn--line" href="#top">${I.arrowL}<span>Terug naar SAIA beauty</span></a>
        </div>
      </div>
    </div>
  </section>
</div>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${wordmark('wm--lg')}
  <p class="foot__tag">Elevate your natural beauty</p>
  <nav aria-label="Footer"><a href="#behandelingen">Behandelingen</a><a href="#academy">Academy</a><a href="#beleid">Salonbeleid</a><a href="#boeken">Online boeken</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} SAIA beauty · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { t: Object.fromEntries(T.map((t) => [t.id, { n: t.n, p: t.price, cat: t.cat }])), closed: site.closed, slots: site.slots, fullDays: site.full };
const index = `${head('SAIA beauty · Facials, brows, PMU & Academy', 'SAIA beauty: deepclean facial, hydrafacial, PDRN microneedling, skinboosters, PMU lipblush en ombre brows. Boek direct online en meld je aan voor de SAIA Beauty Academy.')}
<body>
${nav}
<main id="main">
<div class="view" data-view="home">
${hero}
${treatments}
${pdrn}
${work}
${book}
${policy}
</div>
${academy}
</main>
${footer}
<a class="dock" data-dock href="#boeken">${I.cal}<span>Boek online</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="saia-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · SAIA beauty', 'Deze pagina bestaat niet.')}<body><main class="lost">${wordmark('wm--lg')}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--gold" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
