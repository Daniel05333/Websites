// Bouwt ./public voor Oh My Nails. Gebruik: npm run build
// Bron: Instagram @ohmynailsnl (bio, grid) en de prijslijst onder Bedrijfsinfo, zie bron/.
// Prijzen staan letterlijk zoals op de prijslijst.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = { instagram: 'ohmynailsnl', wa: '31616532861', telNice: '06 16 53 28 61', address: 'Zonstraat 36, Enschede', since: 2014 };
const HANDEN = [
  { id: 'acryl-new', n: 'Nieuwe set acryl', p: 55, cat: 'acryl' },
  { id: 'hardgel-new', n: 'Nieuwe set hardgel', p: 60, cat: 'hardgel' },
  { id: 'biab-new', n: 'Nieuwe set biab', p: 50, cat: 'biab' },
  { id: 'acryl-fill', n: 'Bijvullen acryl', p: 50, cat: 'acryl' },
  { id: 'hardgel-fill', n: 'Bijvullen hardgel', p: 55, cat: 'hardgel' },
  { id: 'japanese-mani', n: 'Japanese Manicure', p: 40, d: 'Natuurlijke glans voor de nagels incl. Manicure + Massage met verzorgende creme' },
  { id: 'handspa', n: 'Handspa', p: 35, d: 'Handbadje met heerlijke scrub en masker incl. Manicure + Massage met verzorgende creme' },
];
const VOETEN = [
  { id: 'biab-feet', n: 'Biab', p: 50, cat: 'biab', full: 'Biab (voeten)' },
  { id: 'gellak-feet', n: 'Gellak', p: 45, full: 'Gellak (voeten)' },
  { id: 'japanese-pedi', n: 'Japanese Pedicure', p: 50, d: 'Natuurlijke glans voor de teennagels incl. Pedicure + Massage met verzorgende creme' },
  { id: 'voetspa-30', n: 'Voetspa 30 min', p: 40, cat: 'voetspa', d: 'Ontspannende voetspa op bed met waterval incl. Reiniging, Scrub, Voet massage en verzorgende creme' },
  { id: 'voetspa-60', n: 'Voetspa deluxe 60 min', p: 55, cat: 'voetspa', d: 'Ontspannende voetspa op bed met waterval incl. Reiniging, Scrub, Masker, Voet en Kuit massage en verzorgende creme' },
];
const EXTRAS = [
  { id: 'french', n: '+ French tip', p: 10 }, { id: 'babyboom', n: '+ Babyboom', p: 10 }, { id: 'gellak', n: '+ Gellak', p: 10 },
  { id: 'vorm', n: 'Vorm correctie', p: 5 }, { id: 'versiering', n: 'Versiering per nagel', p: 2, per: true }, { id: 'verwijderen', n: 'Nagels verwijderen', p: 15 },
];
const CATS = [
  { id: 'acryl', n: 'Acryl', s: 'Sterk, strak en in elke vorm en lengte: van kort en square tot lang almond.', img: 'french-classic', rows: ['acryl-new', 'acryl-fill'] },
  { id: 'biab', n: 'BIAB', s: 'Builder in a bottle: versteviging van je eigen nagel met een natuurlijke, milky look.', img: 'milky-pink', rows: ['biab-new', 'biab-feet'] },
  { id: 'hardgel', n: 'Hardgel', s: 'Duurzame verlenging met een glasheldere finish, mooi voor babyboom en french.', img: 'babyboom-almond', rows: ['hardgel-new', 'hardgel-fill'] },
  { id: 'voetspa', n: 'Voetspa', s: 'Op bed met waterval: reinigen, scrubben en masseren. Deluxe met masker en kuitmassage.', img: 'handspa', rows: ['voetspa-30', 'voetspa-60'] },
];
const ALL = Object.fromEntries([...HANDEN, ...VOETEN].map((t) => [t.id, t]));
const GALLERY = [
  ['milky-almond', 'milky'], ['french-feather', 'french'], ['red-phone', 'kleur'], ['babyboom-square', 'milky'], ['dots-art', 'art'], ['nude-jeans', 'milky'],
  ['chrome-french', 'art'], ['magenta-almond', 'kleur'], ['micro-french', 'french'], ['gold-foil', 'art'], ['milky-gold', 'milky'], ['coral', 'kleur'],
  ['color-french', 'french'], ['brown', 'kleur'], ['heart-art', 'art'], ['pink-french', 'french'], ['milky-long', 'milky'], ['neon-stars', 'art'],
  ['french-square', 'french'], ['pink-almond', 'kleur'], ['babyboom-tattoo', 'milky'], ['rainbow-french', 'french'], ['red-foam', 'kleur'], ['milky-lace', 'milky'],
];
const FILTERS = [['all', 'Alles'], ['milky', 'Milky & babyboom'], ['french', 'French'], ['kleur', 'Kleur'], ['art', 'Nail art']];
const TIPS = [['milky', 'Milky white'], ['babyboom', 'Babyboom'], ['french', 'French'], ['nude', 'Nude'], ['red', 'Cherry red'], ['chrome', 'Chrome french'], ['foil', 'Gold foil']];
const YEARS = new Date().getFullYear() - site.since;

const img = (n) => `/assets/img/${n}.webp`;
const eur = (p) => `€${p},-`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const wa = `https://wa.me/${site.wa}`;
const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address)}`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  wa: S(`<path d="M4 20l1.2-4A8 8 0 1 1 8 18.8Z" ${st}/><path d="M9 9.5c.3 2 2 3.8 4.4 4.6l1.2-1.2 1.9.9c-.2 1.1-1 1.7-2 1.7C11 15.5 8.4 13 8.4 10.5c0-1 .6-1.8 1.7-2l.9 1.9Z" fill="currentColor"/>`),
  pin: S(`<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" ${st}/><circle cx="12" cy="9.5" r="2.5" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
  minus: S(`<path d="M5 12h14" ${st}/>`), plus: S(`<path d="M12 5v14M5 12h14" ${st}/>`),
};
const logo = (cls = '') => `<span class="logo ${cls}"><span class="logo__w">O<small>h</small> M<small>y</small> <b>Nails</b></span><span class="logo__s">Acryl | Hardgel | Voetspa</span></span>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0e0e0f">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/cormorant-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top">${logo('logo--sm')}</a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#behandelingen">Behandelingen</a><a href="#prijzen">Prijslijst</a><a href="#werk">Resultaten</a></nav>
    <a class="btn btn--dark btn--sm" href="#afspraak">${I.wa}<span>Afspraak maken</span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">Nagelstudio · Zonstraat 36, Enschede</p>
      <h1 class="hero__h" id="hero-h"><span class="hero__logo" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => `<span class="emb" style="--z:${i}">O<small>h</small> M<small>y</small> <b>Nails</b></span>`).join('')}<span class="emb emb--top">O<small>h</small> M<small>y</small> <b>Nails</b></span></span><span class="sr">Oh My Nails</span><span class="hero__s">Acryl | Biab | Hardgel | Voetspa</span></h1>
      <p class="hero__lead">Nail artist sinds ${site.since}. Strakke sets in acryl, BIAB en hardgel, en een voetspa op bed met waterval. Kies je behandeling, zie direct de prijs en stuur je afspraak in één tik via WhatsApp.</p>
      <div class="hero__cta"><a class="btn btn--dark" href="#afspraak">${I.wa}<span>Maak een afspraak</span></a><a class="btn btn--line" href="#prijzen"><span>Bekijk de prijslijst</span>${I.arrow}</a></div>
    </div>
    <div class="fan-stage" aria-hidden="true">
      <div class="fan" data-fan>${TIPS.map(([k], i) => `<span class="tip tip--${k}" style="--i:${i - 3}"><i></i></span>`).join('')}</div>
      <div class="badge"><svg viewBox="0 0 200 200"><defs><path id="circ" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"/></defs><text><textPath href="#circ">NAIL ARTIST · SINCE ${site.since} · NAIL ARTIST · SINCE ${site.since} ·</textPath></text></svg><span class="badge__n">${YEARS}<small>jaar</small></span></div>
      <ul class="fan__lg">${TIPS.map(([k, n]) => `<li><i class="dot dot--${k}"></i>${n}</li>`).join('')}</ul>
    </div>
  </div>
  <div class="marquee" aria-hidden="true"><div class="marquee__in">${Array.from({ length: 2 }, () => '<span>Acryl</span><span>Biab</span><span>Hardgel</span><span>Voetspa</span><span>Japanese manicure</span><span>Handspa</span><span>French</span><span>Babyboom</span>').join('')}</div></div>
</section>`;

const cats = `<section class="section bh" id="behandelingen" aria-labelledby="bh-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Behandelingen</p><h2 class="title" id="bh-h">Acryl, BIAB, hardgel <em>en voetspa.</em></h2>
    <p class="lead">Vier specialiteiten, elk met een eigen prijs. Tik op "Plan dit" en je afspraak staat al half klaar.</p></div>
    <ul class="cats">${CATS.map((c, i) => `<li class="cat reveal" style="--d:${i}" id="cat-${c.id}">
      <div class="cat__card" data-tilt>
        <figure><img src="${img(c.img)}" alt="${c.n} bij Oh My Nails" width="560" height="740" loading="lazy"></figure>
        <div class="cat__b"><p class="cat__no">0${i + 1}</p><h3>${c.n}</h3><p>${c.s}</p>
          <dl class="cat__p">${c.rows.map((r) => `<div><dt>${ALL[r].full ?? ALL[r].n}</dt><dd>${eur(ALL[r].p)}</dd></div>`).join('')}</dl>
          <a class="btn btn--line btn--sm" href="#afspraak" data-plan="${c.rows[0]}">${I.wa}<span>Plan dit</span></a></div>
      </div></li>`).join('')}</ul>
  </div>
</section>`;

const row = (t) => `<li><div class="pl__r"><span class="pl__n">${t.n}</span><span class="pl__dots" aria-hidden="true"></span><span class="pl__p">${eur(t.p)}</span></div>${t.d ? `<p class="pl__d">${t.d}</p>` : ''}</li>`;
const prices = `<section class="section pl" id="prijzen" aria-labelledby="pl-h">
  <div class="wrap pl__grid">
    <div class="pl__copy reveal"><p class="eyebrow eyebrow--l">Prijslijst</p><h2 class="title title--l" id="pl-h">Alles op <em>één kaart.</em></h2>
    <p class="lead lead--l">Dezelfde prijzen als in de studio. Geen verrassingen achteraf: wat je hier ziet, is wat je betaalt.</p>
    <a class="btn btn--light" href="#afspraak">${I.wa}<span>Stel je afspraak samen</span></a></div>
    <div class="menu-stage"><article class="menu" data-tilt>
      <header class="menu__h">${logo('logo--md')}</header>
      <h3 class="menu__t"><span>Handen</span></h3><ul class="pl__list">${HANDEN.map(row).join('')}</ul>
      <h3 class="menu__t"><span>Voeten</span></h3><ul class="pl__list">${VOETEN.map(row).join('')}</ul>
      <h3 class="menu__t"><span>Extra's</span></h3><ul class="pl__list">${EXTRAS.map(row).join('')}</ul>
    </article></div>
  </div>
</section>`;

const work = `<section class="section wk" id="werk" aria-labelledby="wk-h">
  <div class="wrap">
    <div class="since reveal">
      <p class="since__y" aria-hidden="true"><span>20</span><span>14</span></p>
      <div><p class="eyebrow">Ervaring</p><h2 class="title" id="wk-h">Nail artist <em>sinds ${site.since}.</em></h2>
      <p class="lead">Al ${YEARS} jaar zet Oh My Nails sets neer die strak blijven. Van milky BIAB en babyboom tot French, kleur en nail art: dit is het werk.</p>
      <ul class="since__s"><li><b data-count="${YEARS}">${YEARS}</b><span>jaar ervaring</span></li><li><b>4</b><span>specialiteiten</span></li><li><b>${GALLERY.length}</b><span>resultaten hieronder</span></li></ul></div>
    </div>
    <div class="tabs" role="tablist" aria-label="Filter resultaten">${FILTERS.map(([v, n], i) => `<button role="tab" type="button" aria-selected="${i ? 'false' : 'true'}" data-filter="${v}">${n}</button>`).join('')}</div>
    <ul class="wks" data-wks>${GALLERY.map(([g, t], i) => `<li class="wki reveal" data-tag="${t}" style="--d:${i % 4}"><figure data-tilt><img src="${img(g)}" alt="${FILTERS.find(([v]) => v === t)[1]}-nagels door Oh My Nails" width="560" height="740" loading="lazy"><figcaption>${FILTERS.find(([v]) => v === t)[1]}</figcaption></figure></li>`).join('')}</ul>
    <div class="proces reveal"><p class="eyebrow">Zo werk ik</p><ul>${[['proces-acryl', 'Acryl modelleren'], ['proces-gel', 'Hygiënisch, met handschoenen'], ['handspa', 'Spa met scrub en masker']].map(([g, n]) => `<li><figure><img src="${img(g)}" alt="${n}" width="560" height="740" loading="lazy"></figure><p>${n}</p></li>`).join('')}</ul></div>
    <p class="center"><a class="btn btn--line" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op @${site.instagram}</span></a></p>
  </div>
</section>`;

const opt = (t, name, type = 'radio') => `<label class="opt"><input type="${type}" name="${name}" value="${t.id}" data-price="${t.p}"><span><b>${t.full ?? t.n}</b><em>${type === 'checkbox' ? '+' : ''}${eur(t.p)}${t.per ? ' p/nagel' : ''}</em></span></label>`;
const book = `<section class="section bk" id="afspraak" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Afspraak</p><h2 class="title" id="bk-h">Stel je afspraak samen, <em>verstuur via WhatsApp.</em></h2>
    <p class="lead">Kies je behandeling en extra's, je voorkeursdag en dagdeel. Je ziet direct de prijs en je bericht. Eén tik en het staat in de WhatsApp van Oh My Nails.</p></div>
    <div class="bk__grid">
      <form class="bf" data-book action="${wa}" target="_blank" novalidate>
        <fieldset class="field"><legend><span class="step">1</span>Behandeling</legend>
          <p class="grp">Handen</p><div class="opts">${HANDEN.map((t) => opt(t, 'treat')).join('')}</div>
          <p class="grp">Voeten</p><div class="opts">${VOETEN.map((t) => opt(t, 'treat')).join('')}</div></fieldset>
        <fieldset class="field"><legend><span class="step">2</span>Extra's <small>(optioneel)</small></legend>
          <div class="opts opts--x">${EXTRAS.filter((x) => !x.per).map((t) => opt(t, 'extra', 'checkbox')).join('')}
          <div class="qty"><span class="qty__l" id="vs-l"><b>Versiering</b> <em>€2,- per nagel</em></span><div class="qty__c" role="group" aria-labelledby="vs-l"><button type="button" class="round" data-vs="-1" aria-label="Eén nagel minder">${I.minus}</button><output data-vs-out aria-live="polite">0</output><button type="button" class="round" data-vs="1" aria-label="Eén nagel meer">${I.plus}</button></div><input type="hidden" name="versiering" value="0"></div></div></fieldset>
        <fieldset class="field"><legend><span class="step">3</span>Wanneer</legend>
          <div class="row"><label class="sub"><span>Voorkeursdag</span><input type="date" name="date" data-date></label>
          <div class="sub"><span id="dd-l">Dagdeel</span><div class="chips" role="radiogroup" aria-labelledby="dd-l">${['Ochtend', 'Middag', 'Avond', 'Maakt niet uit'].map((d, i) => `<label class="chip"><input type="radio" name="part" value="${d}"${i === 3 ? ' checked' : ''}><span>${d}</span></label>`).join('')}</div></div></div>
          <label class="chk"><input type="checkbox" name="asap"><span>Zo snel mogelijk, dag maakt niet uit</span></label></fieldset>
        <fieldset class="field"><legend><span class="step">4</span>Jij</legend>
          <div class="row"><label class="sub"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="sub"><span>Opmerking <small>(optioneel)</small></span><input name="note" placeholder="bijv. kort square, nude"></label></div>
          <label class="chk"><input type="checkbox" name="first"><span>Ik kom voor het eerst</span></label></fieldset>
        <p class="error" data-error role="alert"></p>
        <noscript><p class="fine">Zonder JavaScript opent de knop gewoon WhatsApp. Typ dan zelf je behandeling en voorkeursdag.</p></noscript>
      </form>
      <aside class="phone-stage" aria-label="Je afspraak en bericht">
        <div class="phone" data-phone>
          <div class="phone__top"><img src="${img('logo')}" alt="" width="40" height="40"><div><b>Oh My Nails</b><small>WhatsApp · ${site.telNice}</small></div></div>
          <div class="phone__chat"><p class="bubble" data-bubble>Hoi Oh My Nails! Ik wil graag een afspraak maken.</p><p class="phone__meta">Bericht wordt verstuurd vanuit jouw WhatsApp</p></div>
        </div>
        <div class="total"><p><span>Totaal</span><b data-total>€0,-</b></p><p class="total__s" data-total-s>Kies een behandeling</p></div>
        <button class="btn btn--wa btn--wide" type="submit" form="bf" data-send>${I.wa}<span>Verstuur via WhatsApp</span></button>
        <a class="btn btn--wa btn--wide nojs-only" href="${wa}" target="_blank" rel="noopener">${I.wa}<span>Open WhatsApp</span></a>
        <p class="fine">Oh My Nails bevestigt je tijd in WhatsApp. Afspraak verzetten? Stuur gewoon een berichtje terug.</p>
      </aside>
    </div>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in"><img src="${img('logo')}" alt="Oh My Nails logo" width="130" height="130">
  <p class="foot__tag">Nail artist since ${site.since}</p>
  <nav aria-label="Contact"><a href="${maps}" target="_blank" rel="noopener">${I.pin}${site.address}</a><a href="${wa}" target="_blank" rel="noopener">${I.wa}${site.telNice}</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Oh My Nails · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { wa: site.wa, items: Object.fromEntries([...HANDEN, ...VOETEN, ...EXTRAS].map((t) => [t.id, { n: t.full ?? t.n.replace(/^\+ /, ''), p: t.p }])) };
const index = `${head('Oh My Nails · Acryl, BIAB, hardgel en voetspa in Enschede', 'Oh My Nails, nagelstudio aan de Zonstraat 36 in Enschede. Nail artist sinds 2014: acryl, BIAB, hardgel en voetspa. Bekijk de prijzen en maak direct een afspraak via WhatsApp.')}
<body>
${nav}
<main id="main">
${hero}
${cats}
${prices}
${work}
${book}
</main>
${footer}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="om-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index.replace('data-book action', 'id="bf" data-book action'));
await writeFile('public/404.html', `${head('Pagina niet gevonden · Oh My Nails', 'Deze pagina bestaat niet.')}<body><main class="lost">${logo('logo--lg')}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--dark" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
