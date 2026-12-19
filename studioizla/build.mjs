// Bouwt ./public voor Studio Izla. Gebruik: npm run build
// Bron: Instagram @studioizla (bio, grid, highlights "Pricelist" en "Houserules"), zie bron/.
// Prijzen en huisregels staan letterlijk zoals in de highlights.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = { instagram: 'studioizla', place: 'Hengelo (Ov.)' };
// VOORBEELD: openingstijden en behandelduur staan niet in de bron. De huisregels noemen gemiddeld 1,5 tot 3,5 uur.
const SLOTS = { 1: ['17:30'], 2: ['17:30'], 4: ['17:30'], 5: ['17:30'], 6: ['09:30', '13:30'] }; // 0 = zondag
const TREATS = [
  { id: 'natural', n: 'Natural nail treatment', p: 30, m: 120, img: 'pink-short', d: 'Je eigen nagels verstevigd met builder gel: een sterke, natuurlijke laag zonder verlenging. Mooi glanzend, en je nagels kunnen eronder doorgroeien.' },
  { id: 'french', n: 'Natural nail treatment + French tip', p: 35, m: 150, img: 'french-long', d: 'De builder-gel-behandeling met een strakke French tip: klassiek wit, of in een kleur zoals burgundy.' },
  { id: 'gellac', n: 'Natural nail treatment + Gellac', p: 35, m: 150, img: 'cat-eye', d: 'De builder-gel-behandeling met een kleur gellak naar keuze.', note: 'Incl cateye lakjes' },
  { id: 'chrome', n: 'Natural nail treatment + Chrome design', p: 35, m: 150, img: 'bow-art', d: 'De builder-gel-behandeling met een chrome finish: parelmoer, glazed of metallic.' },
];
const EXTRA = [
  { id: 'removal', n: 'Verwijdering product', p: 15, m: 30, note: 'Dit geldt zowel voor mijn eigen producten als producten van anderen' },
  { id: 'sticker', n: 'Stickers', p: 0.5, m: 0, per: 'p.n.' },
];
const RULES = [
  { t: 'Op tijd komen', d: 'Bij 15 minuten of meer vertraging kan de afspraak helaas niet doorgaan.', i: 'clock' },
  { t: 'No-show', d: 'Bij het niet verschijnen op je afspraak wordt €15 in rekening gebracht.', i: 'x' },
  { t: 'Annuleren', d: 'Kosteloos annuleren kan tot 24 uur vóór je afspraak. Bij annulering binnen 24 uur wordt 50% van de behandeling in rekening gebracht.', i: 'cal' },
  { t: 'Behandeltijd', d: 'Houd rekening met voldoende tijd voor je afspraak. Afhankelijk van de behandeling duurt deze gemiddeld 1,5 tot 3,5 uur.', i: 'hour' },
  { t: 'Oude set', d: 'Heb je nog product van een vorige set op je nagels? Geef dit vooraf aan bij het boeken, zodat hier voldoende tijd voor ingepland kan worden.', i: 'layers' },
  { t: 'BIAB & medicatie', d: 'Medicatie en hormonale veranderingen kunnen de hechting en houdbaarheid van BIAB beïnvloeden. Houd hier rekening mee.', i: 'drop' },
  { t: 'Garantie & reparaties', d: 'Op iedere set geldt een garantie van 5 dagen na de behandeling. De garantie vervalt bij schade door verkeerd gebruik, zoals het gebruiken als gereedschap, het zelf lostrekken of schoonmaken zonder handschoenen. Na de garantieperiode bedragen reparaties €5 per nagel.', i: 'shield' },
];
const GALLERY = [
  ['pink-short', 'Soft pink, kort en rond'], ['burgundy-short', 'Deep burgundy'], ['french-long', 'Milky French'], ['lilac-before', 'Lila: 4 weken zonder lifting'],
  ['bow-art', 'Chrome met strikje'], ['burgundy-french', 'Burgundy French'], ['nude-art', 'Nude met lijntjes-art'], ['dark-short', 'Chocolate, kort'],
  ['nude-sweater', 'Natural nude'], ['cat-eye', 'Cat eye'], ['swatch-milky', 'Kleurenkaart: milky & roze'], ['glitter-swatch', 'Kleurenkaart: glitter'],
];
const TIPS = [['gold', 'Chrome goud'], ['frenchw', 'Burgundy French'], ['pearl', 'Parels'], ['pink', 'Soft pink'], ['flower', 'Bloem'], ['bow', 'Rood strikje'], ['snow', 'Sneeuwvlok'], ['leo', 'Luipaard']];

const img = (n) => `/assets/img/${n}.webp`;
const eur = (p) => (Number.isInteger(p) ? `€${p}` : `€${p.toFixed(2).replace('.', ',')}`);
const ig = `https://www.instagram.com/${site.instagram}/`;
const dm = `https://ig.me/m/${site.instagram}`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  pin: S(`<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" ${st}/><circle cx="12" cy="9.5" r="2.5" ${st}/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  clock: S(`<circle cx="12" cy="12" r="8.5" ${st}/><path d="M12 7.5V12l3 2" ${st}/>`),
  x: S(`<circle cx="12" cy="12" r="8.5" ${st}/><path d="m9 9 6 6m0-6-6 6" ${st}/>`),
  hour: S(`<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9" ${st}/>`),
  layers: S(`<path d="m12 4 8.5 4.5L12 13 3.5 8.5Z" ${st}/><path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" ${st}/>`),
  drop: S(`<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z" ${st}/>`),
  shield: S(`<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6Z" ${st}/><path d="m8.8 12 2.3 2.3 4.2-4.6" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  minus: S(`<path d="M5 12h14" ${st}/>`), plus: S(`<path d="M12 5v14M5 12h14" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
  award: S(`<circle cx="12" cy="9" r="5.5" ${st}/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" ${st}/>`),
};
const mono = (cls = '') => `<span class="mono ${cls}" aria-hidden="true"><span class="mono__s">S</span><span class="mono__i"></span></span>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#efebe9">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/bodoni-moda.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top"><img src="${img('logo')}" alt="Studio Izla" width="46" height="46"><span>Studio Izla</span></a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#behandelingen">Behandelingen</a><a href="#werk">Werk</a><a href="#huisregels">Huisregels</a></nav>
    <a class="btn btn--wine btn--sm" href="#boeken">${I.cal}<span>Plan <span class="hide-xs">je afspraak</span></span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">Nagelstudio · ${site.place}</p>
      <h1 class="hero__h" id="hero-h"><span class="hero__w">Studio Izla</span><em>sterke nagels, zacht en stijlvol.</em></h1>
      <p class="hero__lead">Builder gel op je eigen nagels: natuurlijk, sterk en verzorgd. Met French tip, gellak met cateye of een chrome design. Kies je behandeling en plan direct je afspraak in de agenda, zonder eerst te DM'en.</p>
      <div class="hero__cta"><a class="btn btn--wine" href="#boeken">${I.cal}<span>Plan je afspraak</span></a><a class="btn btn--line" href="#behandelingen"><span>Behandelingen &amp; prijzen</span>${I.arrow}</a></div>
      <p class="badge-line">${I.award}<span>Certified in Builder Gel</span></p>
    </div>
    <div class="stage" aria-hidden="true">
      <div class="stage__tilt" data-tilt>
        <div class="seal"><div class="seal__spin">${Array.from({ length: 9 }, (_, i) => `<span class="seal__l" style="--z:${i}"></span>`).join('')}<img class="seal__f" src="${img('logo')}" alt="" width="400" height="400"><span class="seal__b">${mono()}</span></div></div>
        <div class="fan">${TIPS.map(([c], i) => `<span class="tip tip--${c}" style="--i:${i};--n:${TIPS.length}"></span>`).join('')}</div>
      </div>
    </div>
  </div>
  <div class="ribbon" aria-hidden="true"><div class="ribbon__t">${Array.from({ length: 2 }, () => ['Builder gel', 'French tip', 'Gellac', 'Cateye', 'Chrome design', 'Nail art', 'Hengelo'].map((w) => `<span>${w}</span>${I.spark}`).join('')).join('')}</div></div>
</section>`;

const treatments = `<section class="section treats" id="behandelingen" aria-labelledby="tr-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Behandelingen</p><h2 class="title" id="tr-h">Prijzen <em>&amp; uitleg</em></h2>
      <p class="lead">Elke behandeling begint met de natural nail treatment: je eigen nagels verzorgd en verstevigd met builder gel. Daarna kies je wat erbij komt.</p></div>
    <div class="treats__grid">
      <ul class="tcards">${TREATS.map((t, i) => `
        <li class="tcard reveal" style="--i:${i}" data-tilt>
          <figure class="tcard__img"><img src="${img(t.img)}" alt="" width="620" height="700" loading="lazy"></figure>
          <div class="tcard__body"><h3>${t.n}</h3><p>${t.d}</p>${t.note ? `<p class="tcard__note">${t.note}</p>` : ''}
            <p class="tcard__foot"><b>${eur(t.p)}</b><button type="button" class="btn btn--wine btn--sm" data-pick="${t.id}">${I.cal}<span>Plan dit</span></button></p></div>
        </li>`).join('')}
      </ul>
      <aside class="arch reveal" aria-labelledby="pl-h" data-tilt>
        <div class="arch__in">
          <img class="arch__logo" src="${img('logo')}" alt="" width="400" height="400" loading="lazy">
          <h3 class="arch__h" id="pl-h">Price list</h3>
          <ul class="pl">${[...TREATS, ...EXTRA].map((t) => `<li><span>${t.n.toUpperCase()}${t.note ? `<small>${t.note}</small>` : ''}</span><b>${eur(t.p)}${t.per ? ` ${t.per}` : ''}</b></li>`).join('')}</ul>
          <p class="arch__sign">Studio Izla</p>
        </div>
      </aside>
    </div>
  </div>
</section>`;

const work = `<section class="section work" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="work__top">
      <div class="reveal"><p class="eyebrow eyebrow--l">Werk</p><h2 class="title title--l" id="wk-h">Klein begonnen, <em>met veel liefde.</em></h2>
        <p class="lead lead--l">Van soft pink en milky French tot burgundy, cat eye en chrome met een strikje. Nail art en stickers kun je toevoegen: stickers kosten €0,50 per nagel.</p></div>
      <figure class="artcard reveal" data-tilt><img src="${img('art-fan')}" alt="Acht nageltips met nail art: chrome goud, French, parels, soft pink, bloem, rood strikje, sneeuwvlok en luipaard" width="1100" height="793" loading="lazy"><figcaption>Een aantal nail art designs</figcaption></figure>
    </div>
    <ul class="gal">${GALLERY.map(([g, t], i) => `<li class="gal__i reveal" style="--i:${i % 4}"><figure><img src="${img(g)}" alt="${t}" width="620" height="720" loading="lazy"><figcaption>${t}</figcaption></figure></li>`).join('')}</ul>
    <p class="center"><a class="btn btn--blush" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op Instagram</span></a></p>
  </div>
</section>`;

const rules = `<section class="section rules" id="huisregels" aria-labelledby="hr-h">
  <div class="wrap">
    <div class="rules__card reveal">
      <div class="rules__head"><h2 class="rules__h" id="hr-h">Houserules</h2><p>Alle huisregels op één plek. Fijn voor jou en voor de agenda.</p>
        <svg class="rules__wave" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h400v14C330 44 250 4 170 22 100 38 40 40 0 24Z"/></svg></div>
      <dl class="sumstrip"><div><dt>Kosteloos annuleren</dt><dd>tot 24 uur</dd></div><div><dt>No-show</dt><dd>€15</dd></div><div><dt>Garantie</dt><dd>5 dagen</dd></div><div><dt>Reparatie daarna</dt><dd>€5 p.n.</dd></div></dl>
      <ol class="rlist">${RULES.map((r, i) => `<li class="rule" style="--i:${i}">${I[r.i]}<div><h3>${r.t}</h3><p>${r.d}</p></div></li>`).join('')}</ol>
    </div>
  </div>
</section>`;

const book = `<section class="section book" id="boeken" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Afspraak</p><h2 class="title" id="bk-h">Plan je afspraak, <em>direct online.</em></h2>
      <p class="lead">Kies je behandeling, zie meteen prijs en duur, en pak een vrije plek in de agenda. Je afspraak staat direct vast, zonder eerst te DM'en.</p></div>
    <p class="nojs-only fine">Online plannen werkt met JavaScript. Je kunt ook een <a href="${dm}">DM sturen op Instagram</a>.</p>
    <div class="book__grid" data-bookwrap>
      <form class="bform" id="bf" novalidate data-book>
        <fieldset class="field"><legend><span class="step">1</span>Behandeling</legend>
          <div class="opts">${TREATS.map((t) => `<label class="opt"><input type="radio" name="treat" value="${t.id}"><span><b>${t.n.replace('Natural nail treatment', 'Natural nails')}</b><small>${t.note ? `${t.note} · ` : ''}± ${String(t.m / 60).replace('.', ',')} uur</small><em>${eur(t.p)}</em></span></label>`).join('')}</div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">2</span>Extra's</legend>
          <label class="opt opt--chk"><input type="checkbox" name="removal"><span><b>Ik heb nog product van een vorige set</b><small>Verwijdering product · ook van een andere salon · +30 min</small><em>+€15</em></span></label>
          <div class="qty"><span class="qty__l" id="st-l"><b>Stickers</b> <small>€0,50 per nagel</small></span><div class="qty__c" role="group" aria-labelledby="st-l"><button type="button" class="round" data-st="-1" aria-label="Eén sticker minder">${I.minus}</button><output data-st-out aria-live="polite">0</output><button type="button" class="round" data-st="1" aria-label="Eén sticker meer">${I.plus}</button></div><input type="hidden" name="stickers" value="0"></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">3</span>Dag en tijd</legend>
          <div class="days" data-days role="radiogroup" aria-label="Kies een dag"></div>
          <div class="days__nav"><button type="button" class="round" data-wk="-1" aria-label="Vorige week">${I.arrowL}</button><span data-wk-l aria-live="polite"></span><button type="button" class="round" data-wk="1" aria-label="Volgende week">${I.arrow}</button></div>
          <div class="slots" data-slots role="radiogroup" aria-label="Kies een tijd"></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">4</span>Jouw gegevens</legend>
          <div class="row"><label class="sub"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="sub"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
          <div class="row"><label class="sub"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label><label class="sub"><span>Wens of inspiratie <small>(optioneel)</small></span><input name="note" placeholder="bijv. soft pink, kort"></label></div>
          <label class="chk chk--rules"><input type="checkbox" name="rules" required><span>Ik heb de <a href="#huisregels">huisregels</a> gelezen en ga akkoord.</span></label>
        </fieldset>
      </form>
      <aside class="side" aria-label="Je afspraak">
        <div class="appt" data-tilt>
          <div class="appt__top"><img src="${img('logo')}" alt="" width="54" height="54"><span>Afspraak</span></div>
          <p class="appt__t" data-a-treat>Kies een behandeling</p><p class="appt__x" data-a-extras></p>
          <div class="appt__when"><div><span>Datum</span><b data-a-date>–</b></div><div><span>Tijd</span><b data-a-time>–</b></div><div><span>Duur</span><b data-a-dur>–</b></div></div>
          <p class="appt__tot"><span>Totaal</span><b data-total>€0</b></p>
          <p class="appt__place">${I.pin}${site.place}</p>
        </div>
        <p class="err" data-error role="alert"></p>
        <button class="btn btn--wine btn--full" type="submit" form="bf" data-send>${I.check}<span>Bevestig mijn afspraak</span></button>
        <p class="fine">Betalen doe je in de studio. Kosteloos annuleren kan tot 24 uur vóór je afspraak.</p>
      </aside>
    </div>
    <div class="done" data-done hidden tabindex="-1">
      <div class="done__seal">${I.check}</div><p class="eyebrow">Afspraak bevestigd</p>
      <h3 class="title done__h">Tot dan, <em data-d-name></em>!</h3><p>Afspraaknummer <b data-d-ref></b></p>
      <dl class="done__sum" data-d-sum></dl>
      <p class="fine">Je krijgt een bevestiging per e-mail met het adres, en de dag ervoor een herinnering.</p>
      <div class="done__btns"><button type="button" class="btn btn--wine" data-ics>${I.cal}<span>Zet in mijn agenda</span></button><button type="button" class="btn btn--line" data-cancel><span>Afspraak annuleren</span></button><button type="button" class="btn btn--line" data-again><span>Nog een afspraak</span></button></div>
    </div>
    <details class="backstage reveal" data-backstage><summary>${I.spark}<span>Kijkje achter de schermen: zo ziet Studio Izla de agenda</span></summary>
      <div class="backstage__in"><p class="fine">In de live-versie ziet Studio Izla hier elke afspraak, met de behandeling, of er nog een oude set af moet, en de contactgegevens.</p><ul class="inbox" data-inbox><li class="inbox__empty">Nog geen afspraken in deze demo. Plan hierboven een afspraak.</li></ul></div>
    </details>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in"><img src="${img('logo')}" alt="Studio Izla logo" width="120" height="120">
  <p class="foot__tag">Certified in Builder Gel · ${site.place}</p>
  <nav aria-label="Contact"><a href="#boeken">${I.cal}Plan je afspraak</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a><a href="#huisregels">${I.shield}Huisregels</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Studio Izla · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { slots: SLOTS, place: site.place, items: Object.fromEntries([...TREATS, ...EXTRA].map((t) => [t.id, { n: t.n, p: t.p, m: t.m }])) };
const index = `${head('Studio Izla · Builder gel, French, gellak en chrome in Hengelo', 'Studio Izla, nagelstudio in Hengelo (Ov.), certified in Builder Gel. Natural nail treatment, French tip, gellak met cateye en chrome design. Bekijk de prijzen en huisregels en plan direct online je afspraak.')}
<body>
${nav}
<main id="main">
${hero}
${treatments}
${work}
${rules}
${book}
</main>
${footer}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="si-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · Studio Izla', 'Deze pagina bestaat niet.')}<body><main class="lost"><img src="${img('logo')}" alt="Studio Izla logo" width="160" height="160"><h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--wine" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
