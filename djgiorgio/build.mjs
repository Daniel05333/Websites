// Bouwt ./public voor DJ Giorgio. Gebruik: npm run build
// Bron: Instagram @djgiorgio.official (bio + grid), zie bron/.
// CONCEPT: geboekte datums en opties in de kalender zijn een voorbeeld; prijzen staan niet in de bron (offerte op maat).
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = { instagram: 'djgiorgio.official' };
// Landen uit de bio ("PLAYED IN" + vlaggen), met coördinaten voor de globe
const LANDEN = [['nl', 'Nederland', '🇳🇱', 52.1, 5.3], ['de', 'Duitsland', '🇩🇪', 51.2, 10.4], ['be', 'België', '🇧🇪', 50.6, 4.6], ['fr', 'Frankrijk', '🇫🇷', 46.6, 2.4],
  ['ch', 'Zwitserland', '🇨🇭', 46.8, 8.2], ['at', 'Oostenrijk', '🇦🇹', 47.6, 14.1], ['it', 'Italië', '🇮🇹', 42.8, 12.5]];
// Sets: Weddings . Events . Clubs (bio). Wat je ziet in de video's: low fog, koude vonken, moving heads, kringdansen.
const SETS = [
  { id: 'wedding', n: 'Weddings', nl: 'Bruiloften', img: 'wedding-fog', lead: 'Van de binnenkomst tot de laatste plaat: één DJ die de hele avond leest.',
    flow: [['Binnenkomst', 'Jullie entree met de muziek die jullie kiezen, desgewenst met low fog of koude vonken.'], ['Diner', 'Rustige achtergrondmuziek, zodat gasten elkaar verstaan.'], ['Openingsdans', 'Jullie nummer, perfect getimed, met licht en effecten op het juiste moment.'], ['Feest', 'Open format: internationale hits en jullie eigen favorieten, van kringdans tot dansvloer vol.']],
    tags: ['Entree & openingsdans', 'Kringdansen', 'Eigen wensenlijst', 'Low fog & vonken op aanvraag'] },
  { id: 'event', n: 'Events', nl: 'Events & feesten', img: 'glowsticks', lead: 'Verjaardag, verloving, jubileum of bedrijfsfeest: de muziek past bij jouw gasten.',
    flow: [['Kennismaking', 'We bespreken de gasten, de sfeer en de muziek die je wel en niet wilt.'], ['Opbouw', 'Geluid en licht staan klaar voordat de eerste gast binnenkomt.'], ['Opwarmen', 'De sfeer bouwt op met muziek die past bij het moment.'], ['Piek', 'Als de dansvloer vol staat, gaat het tempo omhoog.']],
    tags: ['Alle leeftijden', 'Internationaal publiek', 'Licht op maat', 'Ook in het buitenland'] },
  { id: 'club', n: 'Clubs', nl: 'Clubs & party\'s', img: 'dj-purple', lead: 'Open-format sets voor clubs en party-avonden, van warm-up tot headline.',
    flow: [['Warm-up', 'De zaal vult zich, de energie bouwt rustig op.'], ['Prime time', 'Open format: de juiste plaat op het juiste moment, afgestemd op de zaal.'], ['Peak', 'Volle dansvloer, handen in de lucht.'], ['Afsluiten', 'Een afsluiter die blijft hangen.']],
    tags: ['Open format', 'Warm-up of headline', 'Party-concepten', 'Internationaal geboekt'] },
];
// Video-momenten (stills uit zijn reels)
const REELS = [['wedding-fog', 'wedding', 'Openingsdans met low fog'], ['sparks', 'wedding', 'Koude vonken op de dansvloer'], ['glowsticks', 'event', 'Glowsticks in de lucht'], ['dj-purple', 'club', 'Party-set'],
  ['line-dance', 'wedding', 'Kringdans'], ['flower-ceiling', 'wedding', 'Bruiloft onder bloemen'], ['dj-mic', 'event', 'Giorgio aan de microfoon'], ['crowd-laptop', 'wedding', 'Volle zaal'],
  ['white-suit', 'wedding', 'Bruidegom op de dansvloer'], ['dj-party', 'club', 'Party-avond'], ['bride-drum', 'wedding', 'Bruid met trommel'], ['switzerland', 'event', 'Onderweg naar Zwitserland'],
  ['booth-lights', 'event', 'Licht & DJ-booth'], ['dance-man', 'wedding', 'Dansen op het podium'], ['chandelier', 'wedding', 'Moving heads in de zaal'], ['green-dance', 'event', 'Feest tot het eind']];
const EXTRAS = [['licht', 'Lichtshow (moving heads)'], ['fog', 'Low fog voor de openingsdans'], ['vonken', 'Koude vonken'], ['ceremonie', 'Muziek bij ceremonie of diner']];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  play: S('<path fill="currentColor" d="M8 5.5v13l11-6.5Z"/>'),
  x: S(`<path d="M6 6l12 12M18 6 6 18" ${st}/>`),
  pin: S('<path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2Z"/>'),
  head: S(`<path d="M4 15v-3a8 8 0 0 1 16 0v3" ${st}/><rect x="3" y="14" width="4" height="6" rx="1.5" ${st}/><rect x="17" y="14" width="4" height="6" rx="1.5" ${st}/>`),
};
const brand = (cls = '') => `<span class="brand ${cls}"><span class="brand__dj">DJ</span><span class="brand__n">Giorgio</span></span>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#060608">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/big-shoulders.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top">${brand()}</a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#sets">Sets</a><a href="#videos">Video's</a><a href="#landen">Landen</a><a href="#datum">Datum checken</a></nav>
    <a class="btn btn--neon btn--sm" href="#datum">${I.cal}<span>Is mijn datum vrij?</span></a>
  </div>
</header>`;

const hero = `<section class="hero" id="top" data-hero aria-labelledby="hero-h">
  <div class="hero__bg" aria-hidden="true">${['wedding-fog', 'sparks', 'glowsticks', 'chandelier'].map((f, i) => `<img src="${img(f)}" alt="" width="640" height="${i ? 727 : 727}" class="hero__still${i ? '' : ' is-on'}">`).join('')}</div>
  <canvas class="beams" data-beams aria-hidden="true"></canvas>
  <div class="hero__stage" aria-hidden="true">
    <div class="deck" data-deck><div class="deck__platter"><div class="deck__ring"></div><div class="deck__label">${brand('brand--deck')}</div></div></div>
    <img class="hero__me" src="${img('portrait-point')}" alt="" width="640" height="747">
  </div>
  <div class="wrap hero__copy">
    <p class="kicker"><span class="live"></span>International DJ · All-round · Open format</p>
    <h1 class="hero__h" id="hero-h"><span class="hero__dj">DJ</span><span class="hero__name" data-text="Giorgio">Giorgio</span></h1>
    <p class="hero__lead">Weddings, events en clubs in heel Europa. <b>Bringing the right vibe to every event.</b></p>
    <div class="hero__cta"><a class="btn btn--neon" href="#datum">${I.cal}<span>Check direct je datum</span></a><a class="btn btn--line" href="#videos">${I.play}<span>Bekijk de sfeer</span></a></div>
    <div class="eq" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
  </div>
  <ul class="hero__flags" aria-label="Gedraaid in">${LANDEN.map(([c, n, f]) => `<li title="${n}"><span aria-hidden="true">${f}</span><span class="sr-only">${n}</span></li>`).join('')}</ul>
</section>`;

const marquee = `<div class="marq" aria-hidden="true"><div class="marq__in">${Array(2).fill(['Weddings', 'Events', 'Clubs', 'Open format', 'All-round', 'International'].map((w) => `<span>${w}</span><i>✦</i>`).join('')).join('')}</div></div>`;

const sets = `<section class="section sets" id="sets" aria-labelledby="sets-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Sets</p><h2 class="title" id="sets-h">Eén DJ, <span class="hl">drie werelden.</span></h2>
    <p class="lead">All-round en open format: Giorgio leest de zaal en draait wat jouw gasten op de dansvloer houdt. Zo ziet een avond eruit.</p></div>
    <div class="tabs" role="tablist" aria-label="Soort set">${SETS.map((s, i) => `<button role="tab" type="button" id="tab-${s.id}" aria-controls="pane-${s.id}" aria-selected="${!i}" data-set="${s.id}"><span class="tabs__n">0${i + 1}</span>${s.n}</button>`).join('')}</div>
    ${SETS.map((s, i) => `<div class="pane reveal" role="tabpanel" id="pane-${s.id}" aria-labelledby="tab-${s.id}" data-pane="${s.id}"${i ? ' data-off' : ''}>
      <figure class="pane__img" data-tilt><img src="${img(s.img)}" alt="${s.nl} met DJ Giorgio" width="640" height="727" loading="lazy"><figcaption>${s.n}</figcaption></figure>
      <div class="pane__body">
        <h3>${s.nl}</h3><p class="pane__lead">${s.lead}</p>
        <ol class="flow">${s.flow.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>
        <ul class="tags">${s.tags.map((t) => `<li>${t}</li>`).join('')}</ul>
        <a class="btn btn--neon" href="#datum" data-type="${s.id}">${I.cal}<span>Check je datum voor ${s.nl.toLowerCase()}</span></a>
      </div>
    </div>`).join('')}
  </div>
</section>`;

const videos = `<section class="section vids" id="videos" aria-labelledby="vids-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Video's</p><h2 class="title" id="vids-h">Voel de sfeer <span class="hl">voordat je boekt.</span></h2>
    <p class="lead">Momenten uit echte avonden: openingsdansen in de mist, koude vonken, kringdansen en party-sets. Sleep door de wand of gebruik de pijlen.</p></div>
  </div>
  <div class="wall" data-wall>
    <div class="wall__ring" data-ring>${REELS.map(([f, c, t], i) => `<button type="button" class="reel" data-reel="${i}" data-cat="${c}" style="--i:${i}" aria-label="Bekijk: ${t}"><img src="${img(f)}" alt="" width="640" height="727" loading="lazy"><span class="reel__play">${I.play}</span><span class="reel__t">${t}</span></button>`).join('')}</div>
  </div>
  <div class="wrap wall__ctrl"><button type="button" class="round" data-wall-prev aria-label="Vorige video">${I.arrowL}</button><p class="wall__now" data-wall-now aria-live="polite">${REELS[0][2]}</p><button type="button" class="round" data-wall-next aria-label="Volgende video">${I.arrow}</button></div>
  <dialog class="lb" data-lb aria-labelledby="lb-t"><div class="lb__in"><button type="button" class="lb__x round" data-lb-close aria-label="Sluiten">${I.x}</button><figure class="lb__fig"><img data-lb-img src="" alt="" width="640" height="727"><span class="lb__badge">${I.play}Reel</span></figure><div class="lb__side"><p class="eyebrow">Video</p><h3 id="lb-t" data-lb-t></h3><p class="fine">Op de live-site speelt hier de video zelf af. In dit concept bekijk je hem op Instagram.</p><a class="btn btn--neon" href="${ig}reels/" target="_blank" rel="noopener">${I.ig}<span>Bekijk op Instagram</span></a><a class="btn btn--line" href="#datum" data-lb-book><span>Dit wil ik ook: check mijn datum</span></a></div></div></dialog>
</section>`;

const landen = `<section class="section lands" id="landen" aria-labelledby="lands-h">
  <div class="wrap lands__grid">
    <div class="lands__copy reveal">
      <p class="eyebrow">International DJ</p><h2 class="title" id="lands-h">Gedraaid in <span class="hl">${LANDEN.length} landen.</span></h2>
      <p class="lead">Vanuit Nederland door heel Europa. Een bruiloft in Duitsland, een feest in Zwitserland of een event in Italië: Giorgio reist mee met zijn geluid en licht.</p>
      <ul class="lands__list">${LANDEN.map(([c, n, f], i) => `<li data-land="${c}" tabindex="0"><span class="lands__f" aria-hidden="true">${f}</span><span>${n}</span><span class="lands__i">0${i + 1}</span></li>`).join('')}</ul>
    </div>
    <div class="globe reveal" aria-hidden="true"><canvas data-globe></canvas><p class="globe__tag" data-globe-tag>Nederland</p></div>
  </div>
</section>`;

const datum = `<section class="section dt" id="datum" aria-labelledby="dt-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Datum & offerte</p><h2 class="title" id="dt-h">Is jouw datum <span class="hl">nog vrij?</span></h2>
    <p class="lead">Kies je datum en zie het meteen. Vrij? Vraag in één keer je offerte aan, zonder eerst te DM'en.</p></div>
    <div class="dt__grid">
      <div class="dt__cal">
        <div class="cal" data-cal>
          <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Vorige maand">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Volgende maand">${I.arrow}</button></div>
          <div class="cal__dow" aria-hidden="true">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => `<span>${x}</span>`).join('')}</div>
          <div class="cal__grid" data-cal-grid role="group" aria-label="Kies je datum"><p class="fine">De kalender laadt met JavaScript. Vul je datum hieronder in.</p></div>
          <ul class="cal__lg" aria-hidden="true"><li><i class="lg lg--free"></i>Vrij</li><li><i class="lg lg--opt"></i>In optie</li><li><i class="lg lg--full"></i>Geboekt</li></ul>
        </div>
        <div class="status" data-status aria-live="polite"><p class="status__k">Jouw datum</p><p class="status__d" data-status-d>Kies een datum</p><p class="status__s" data-status-s>Groen = vrij. Een datum in optie kan nog vrijkomen.</p></div>
        <p class="cal__ex">Concept: geboekte datums en opties zijn een voorbeeld tot de kalender gekoppeld is aan Giorgio's agenda.</p>
      </div>
      <form class="quote" data-quote novalidate>
        <fieldset class="field"><legend>Wat vier je?</legend><div class="types">${SETS.map((s, i) => `<label class="type"><input type="radio" name="type" value="${s.id}"${i ? '' : ' checked'}><span><b>${s.n}</b><small>${s.nl}</small></span></label>`).join('')}</div></fieldset>
        <div class="row"><label class="field"><span>Datum</span><input name="date" type="date" required min="2026-01-01" data-date-input></label><label class="field"><span>Plaats / land</span><input name="place" placeholder="Bijv. Rotterdam of Zürich" required></label></div>
        <div class="row"><label class="field"><span>Zaal of locatie <small>(als je die al weet)</small></span><input name="venue"></label><label class="field"><span>Tijden</span><span class="times"><input name="from" type="time" value="20:00" aria-label="Begintijd"><span aria-hidden="true">tot</span><input name="to" type="time" value="02:00" aria-label="Eindtijd"></span></label></div>
        <label class="field field--range"><span>Aantal gasten <b data-guests-out>250</b></span><input type="range" name="guests" min="25" max="1000" step="25" value="250" data-guests></label>
        <fieldset class="field"><legend>Extra's <small>(op aanvraag)</small></legend><div class="chips">${EXTRAS.map(([v, t]) => `<label class="chip"><input type="checkbox" name="extra" value="${v}"><span>${t}</span></label>`).join('')}</div></fieldset>
        <div class="row"><label class="field"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="field"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
        <label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="field"><span>Wensen <small>(muziek, talen, openingsdans, optioneel)</small></span><textarea name="wish" rows="3" placeholder="Bijv. Nederlandse, Arabische en internationale hits, openingsdans op ..."></textarea></label>
        <p class="error" data-error role="alert"></p>
        <button class="btn btn--neon btn--wide" type="submit">${I.arrow}<span>Vraag mijn offerte aan</span></button>
        <p class="fine">Je aanvraag gaat direct naar Giorgio. Je krijgt een offerte op maat, de prijs hangt af van datum, locatie, uren en extra's.</p>
      </form>
      <div class="sent" data-sent hidden tabindex="-1" aria-live="polite">
        <div class="sent__disc" aria-hidden="true"></div>
        <p class="eyebrow">Aanvraag ontvangen</p>
        <h3 class="sent__h">Top, <span data-s-name></span>!</h3>
        <p class="sent__ref">Aanvraagnummer <b data-s-ref></b></p>
        <dl class="sum" data-s-sum></dl>
        <p class="fine">Giorgio neemt contact met je op met een offerte. In de kalender staat jouw datum nu als aanvraag.</p>
        <button type="button" class="btn btn--line" data-again><span>Nog een datum aanvragen</span></button>
      </div>
    </div>
    <details class="backstage reveal" data-backstage><summary>${I.head}<span>Kijkje achter de schermen: zo komt een aanvraag binnen bij Giorgio</span></summary>
      <div class="backstage__in"><p class="fine">In de live-versie krijgt Giorgio elke aanvraag als melding en e-mail, met alles op een rij. Eén klik zet de datum in optie of op geboekt.</p><ul class="inbox" data-inbox><li class="inbox__empty">Nog geen aanvragen in deze demo. Doe er hierboven een.</li></ul></div>
    </details>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${brand('brand--lg')}
  <p class="foot__tag">Bringing the right vibe to every event</p>
  <p class="foot__flags" role="img" aria-label="Gedraaid in ${LANDEN.map((l) => l[1]).join(', ')}">${LANDEN.map((l) => `<span aria-hidden="true">${l[2]}</span>`).join('')}</p>
  <nav aria-label="Footer"><a href="#sets">Sets</a><a href="#videos">Video's</a><a href="#datum">Datum checken</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} DJ Giorgio · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = { lands: LANDEN.map(([c, n, , lat, lon]) => ({ c, n, lat, lon })), reels: REELS.map(([f, c, t]) => ({ f: img(f), c, t })), sets: Object.fromEntries(SETS.map((s) => [s.id, s.nl])), extras: Object.fromEntries(EXTRAS) };
const index = `${head('DJ Giorgio · International DJ voor weddings, events & clubs', 'DJ Giorgio: international all-round DJ, open format. Bruiloften, events en clubs in Nederland, Duitsland, België, Frankrijk, Zwitserland, Oostenrijk en Italië. Check direct of je datum vrij is en vraag een offerte aan.')}
<body>
${nav}
<main id="main">
${hero}
${marquee}
${sets}
${videos}
${landen}
${datum}
</main>
${footer}
<a class="dock" data-dock href="#datum">${I.cal}<span>Check je datum</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="dj-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · DJ Giorgio', 'Deze pagina bestaat niet.')}<body><main class="lost">${brand('brand--lg')}<h1 class="title">Deze plaat <span class="hl">bestaat niet.</span></h1><a class="btn btn--neon" href="/"><span>Terug naar de dansvloer</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
