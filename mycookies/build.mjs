// Bouwt ./public voor mycookies.nl. Gebruik: npm run build
// Bron: Instagram @mycookies.nl (bio, grid, highlights "!!" en "Cookies"), zie bron/.
// Smaaknamen staan zo op het bord in de highlight "Cookies"; de uitleg beschrijft wat op de foto's te zien is.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = { instagram: 'mycookies.nl', tiktok: 'mycookies.nl', email: 'mycookies.nl@outlook.com' };
// VOORBEELD: prijs, verzendkosten en bakdag staan niet in de screenshots (zie de highlight "Prijs & Info").
const PRICE = 3.5;          // per cookie
const SHIP = 6.95;          // verzendkosten
const FREE_FROM = 12;       // gratis verzending vanaf zoveel cookies
const MIN = 4;              // minimale bestelling
const BAKE = { day: 4, deadline: 2 }; // bakdag donderdag, bestellen tot en met dinsdag 23:59 (0 = zondag)

const COOKIES = [
  { id: 'biscoff', n: 'Biscoff', img: 'c-biscoff', d: 'Cookie met Lotus Biscoff-crème, een hele Biscoff-koek bovenop en een drizzle van karamelchocolade.', tags: ['karamel', 'speculoos'] },
  { id: 'oreo', n: 'Oreo', img: 'c-oreo', d: 'Donkere cookie vol Oreo-kruimels, met een hele Oreo bovenop en strepen witte chocolade.', tags: ['cookies & cream'] },
  { id: 'brownie', n: 'Brownie', img: 'c-brownie', d: 'Fudgy chocoladecookie met pure chocoladedruppels en een drizzle van melkchocolade.', tags: ['extra chocolade'] },
  { id: 'raspberry', n: 'Raspberry', img: 'c-raspberry', d: 'Roze cookie met witte chocolade en een dot witte chocolade met gevriesdroogde framboos.', tags: ['fruitig'] },
  { id: 'mm', n: 'M&M', img: 'c-mm', d: 'Klassiek boterdeeg, rondom vol gekleurde M&M’s. De favoriet van iedereen die kleur wil.', tags: ['kleurrijk'] },
  { id: 'choc', n: 'Chocolate chip', img: 'c-choc', d: 'De klassieker: goudbruin en zacht van binnen, met stukjes en hele knopen melkchocolade.', tags: ['klassiek'] },
  { id: 'broockie', n: 'Broockie', img: 'c-broockie', d: 'Half brownie, half cookie in één. Gemarmerd deeg met pure en melkchocolade.', tags: ['brownie × cookie'] },
];
const GALLERY = [
  ['g-board', 'Biscoff, Oreo en Brownie op één plank'], ['g-batch', 'Een bakdag vol smaken'], ['g-drizzle', 'Drizzle erop, vlak voor het inpakken'],
  ['g-crumble', 'Een Oreo-cookie, doormidden'], ['g-plate', 'Brownie, M&M en chocolate chip'], ['g-dish', 'Vers uit de oven'],
  ['g-tray', 'Afkoelen op bakpapier'], ['g-boxes', 'Ingepakt in de mycookies.nl-doos'],
];

const eur = (p) => `€${p.toFixed(2).replace('.', ',')}`;
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const tt = `https://www.tiktok.com/@${site.tiktok}`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  tt: S(`<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2 4.2 5 4.5" ${st}/>`),
  mail: S(`<rect x="3" y="5" width="18" height="14" rx="2" ${st}/><path d="m4 7 8 6 8-6" ${st}/>`),
  box: S(`<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5Z M3.5 7.5 12 12l8.5-4.5M12 12v9" ${st}/>`),
  truck: S(`<path d="M2.5 6h11v10h-11zM13.5 9.5h4l3 3.5V16h-7" ${st}/><circle cx="6.5" cy="17.5" r="1.8" ${st}/><circle cx="17" cy="17.5" r="1.8" ${st}/>`),
  oven: S(`<rect x="3" y="4" width="18" height="16" rx="2" ${st}/><rect x="6" y="9" width="12" height="8" rx="1" ${st}/><path d="M7 6.5h1M10 6.5h1" ${st}/>`),
  heart: S(`<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  minus: S(`<path d="M5 12h14" ${st}/>`), plus: S(`<path d="M12 5v14M5 12h14" ${st}/>`),
  bag: S(`<path d="M5 8h14l-1 12H6Z" ${st}/><path d="M9 8V6.5a3 3 0 0 1 6 0V8" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
};
const logo = (cls = '') => `<span class="logo ${cls}"><span class="logo__w">mycookies<span>.nl</span></span><span class="logo__s">Homemade cookies</span></span>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f3eadb">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/fraunces-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top"><img src="${img('logo')}" alt="mycookies.nl" width="44" height="44">${logo('logo--sm')}</a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#cookies">Cookies</a><a href="#bakdag">Bakdag</a><a href="#verzending">Verzending</a></nav>
    <a class="btn btn--choc btn--sm" href="#bestellen">${I.bag}<span>Bestel <span class="hide-xs">je box</span></span><b class="nav__n" data-count hidden>0</b></a>
  </div>
</header>`;

// hero: draaiende 3D-cookie met dikte, cookies in een baan eromheen en het stickerlogo
const orbit = ['c-oreo', 'c-mm', 'c-raspberry', 'c-brownie', 'c-choc', 'c-broockie'];
const hero = `<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">Bakkerij · Homemade cookies</p>
      <h1 class="hero__h" id="hero-h">Versgebakken cookies, <em>tot aan je deur.</em></h1>
      <p class="hero__lead">Dikke, zachte cookies, met de hand gemaakt en vers gebakken op bakdag. Ieder apart verpakt met onze sticker en verzonden door heel Nederland. Stel je box samen en bestel direct, zonder eerst te DM'en.</p>
      <div class="hero__cta"><a class="btn btn--choc" href="#bestellen">${I.bag}<span>Stel je box samen</span></a><a class="btn btn--line" href="#cookies"><span>Bekijk de cookies</span>${I.arrow}</a></div>
      <ul class="hero__facts"><li><b>${COOKIES.length}</b><span>smaken</span></li><li><b>NL</b><span>verzending door heel Nederland</span></li><li><b>0</b><span>DM's nodig om te bestellen</span></li></ul>
    </div>
    <div class="stage" aria-hidden="true">
      <div class="stage__tilt" data-tilt>
        <div class="orbit">${orbit.map((c, i) => `<span class="orbit__c" style="--i:${i};--n:${orbit.length}"><img src="${img(c)}" alt="" width="160" height="160"></span>`).join('')}</div>
        <div class="coin"><div class="coin__spin">${Array.from({ length: 10 }, (_, i) => `<span class="coin__l" style="--z:${i}"></span>`).join('')}<img class="coin__f" src="${img('c-biscoff')}" alt="" width="520" height="520"><img class="coin__b" src="${img('c-choc')}" alt="" width="520" height="520"></div></div>
        <div class="seal"><img src="${img('logo')}" alt="" width="180" height="180"><svg viewBox="0 0 200 200"><defs><path id="sc" d="M100,100 m-84,0 a84,84 0 1,1 168,0 a84,84 0 1,1 -168,0"/></defs><text><textPath href="#sc">VERS GEBAKKEN · HOMEMADE · HEEL NEDERLAND · </textPath></text></svg></div>
        <span class="crumb" style="--x:12%;--y:18%;--d:0s"></span><span class="crumb" style="--x:86%;--y:30%;--d:-2s"></span><span class="crumb" style="--x:20%;--y:82%;--d:-4s"></span><span class="crumb" style="--x:78%;--y:88%;--d:-1s"></span>
      </div>
    </div>
  </div>
  <div class="marquee" aria-hidden="true"><div class="marquee__t">${[...COOKIES, ...COOKIES].map((c) => `<span>${c.n}</span>${I.spark}`).join('')}</div></div>
</section>`;

const cookies = `<section class="section cookies" id="cookies" aria-labelledby="ck-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Het menu</p><h2 class="title" id="ck-h">Al onze cookies, <em>met uitleg.</em></h2>
      <p class="lead">Elke cookie kost ${eur(PRICE)}. Kies er minimaal ${MIN}, mix zoveel smaken als je wilt, en vanaf ${FREE_FROM} cookies verzenden we gratis.</p></div>
    <ul class="menu">${COOKIES.map((c, i) => `
      <li class="ck reveal" style="--i:${i}">
        <div class="ck__disc" data-tilt><img src="${img(c.img)}" alt="${c.n} cookie van bovenaf" width="520" height="520" loading="lazy"><span class="ck__shine"></span></div>
        <div class="ck__body"><h3 class="ck__n">${c.n}</h3><p class="ck__d">${c.d}</p>
          <p class="ck__meta"><span class="ck__p">${eur(PRICE)}</span><span class="ck__t">${c.tags.join(' · ')}</span></p>
          <button type="button" class="btn btn--choc btn--sm ck__add" data-add="${c.id}">${I.plus}<span>In mijn box</span></button></div>
      </li>`).join('')}
      <li class="ck ck--mix reveal" style="--i:${COOKIES.length}"><img src="${img('plate-names')}" alt="Alle smaken op één houten plank, met naambordjes" width="900" height="997" loading="lazy">
        <div class="ck__body"><h3 class="ck__n">Kun je niet kiezen?</h3><p class="ck__d">Neem ze allemaal: één van elke smaak, ${COOKIES.length} cookies in één doos.</p>
          <p class="ck__meta"><span class="ck__p">${eur(PRICE * COOKIES.length)}</span><span class="ck__t">+ verzending</span></p>
          <button type="button" class="btn btn--cream btn--sm ck__add" data-mix="${COOKIES.length}">${I.box}<span>Alle smaken in mijn box</span></button></div></li>
    </ul>
  </div>
</section>`;

const bakdag = `<section class="section bake" id="bakdag" aria-labelledby="bk-h">
  <div class="wrap bake__grid">
    <div class="bake__copy reveal"><p class="eyebrow eyebrow--l">Zo werken we</p><h2 class="title title--l" id="bk-h">Alles draait <em>om bakdag.</em></h2>
      <p class="lead lead--l">De dag ervoor rollen we het deeg: bolletjes met witte chocolade, roze framboosdeeg en dubbele chocolade. Op bakdag gaat alles de oven in, krijgt elke cookie zijn topping en drizzle, en gaat hij na het afkoelen apart verpakt met sticker in de doos.</p>
      <ol class="bake__steps"><li>${I.heart}<span><b>Deeg rollen</b>met de hand, per smaak</span></li><li>${I.oven}<span><b>Bakken &amp; afmaken</b>topping en drizzle erop</span></li><li>${I.box}<span><b>Inpakken</b>per cookie, met sticker</span></li></ol></div>
    <div class="polas reveal">
      <figure class="pola pola--a"><img src="${img('dough')}" alt="Deegbolletjes met witte chocolade, klaar voor bakdag" width="900" height="1192" loading="lazy"><figcaption>de avond ervoor</figcaption></figure>
      <figure class="pola pola--b"><img src="${img('orders-day')}" alt="Een bakdag vol Biscoff-, Oreo-, framboos- en M&amp;M-cookies op bakpapier" width="900" height="1340" loading="lazy"><figcaption>orders of today</figcaption></figure>
      <figure class="pola pola--c"><img src="${img('orders-boxes')}" alt="Dozen vol apart verpakte cookies met mycookies.nl-stickers" width="900" height="1227" loading="lazy"><figcaption>klaar voor verzending</figcaption></figure>
    </div>
  </div>
  <div class="wrap"><ul class="grid">${GALLERY.map(([g, t], i) => `<li class="grid__i reveal" style="--i:${i}"><figure><img src="${img(g)}" alt="${t}" width="560" height="620" loading="lazy"><figcaption>${t}</figcaption></figure></li>`).join('')}</ul>
  <p class="center"><a class="btn btn--cream" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op Instagram</span></a></p></div>
</section>`;

const ship = `<section class="section ship" id="verzending" aria-labelledby="sh-h">
  <div class="wrap ship__grid">
    <div class="parcel" aria-hidden="true"><div class="parcel__tilt" data-tilt><div class="cube">
      <span class="cube__f cube__f--front"><img src="${img('logo')}" alt="" width="120" height="120"></span><span class="cube__f cube__f--back"></span>
      <span class="cube__f cube__f--right"><i>FRAGILE · COOKIES</i></span><span class="cube__f cube__f--left"></span>
      <span class="cube__f cube__f--top"><i class="tape"></i></span><span class="cube__f cube__f--bottom"></span></div>
      <span class="parcel__shadow"></span></div></div>
    <div class="reveal"><p class="eyebrow">Verzending</p><h2 class="title" id="sh-h">Door heel Nederland, <em>vers uit de oven.</em></h2>
      <p class="lead">We bakken op bestelling. Bestel je vóór ${['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][BAKE.deadline]} 23:59, dan zit je cookie in de bak van ${['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][BAKE.day]} en gaat hij dezelfde dag op de post.</p>
      <ol class="route">
        <li><span class="route__n">1</span><div><b>Bestel online</b><p>Kies je smaken en je bakdag. Je krijgt meteen een bevestiging met bestelnummer.</p></div></li>
        <li><span class="route__n">2</span><div><b>Vers gebakken op bakdag</b><p>Niets ligt op voorraad: jouw cookies worden die dag gebakken.</p></div></li>
        <li><span class="route__n">3</span><div><b>Apart verpakt, stevig in de doos</b><p>Elke cookie zit los in een zakje met onze sticker, in een witte mycookies.nl-doos.</p></div></li>
        <li><span class="route__n">4</span><div><b>De dag erna in huis</b><p>Overal in Nederland. Je krijgt een mail zodra je doos onderweg is.</p></div></li>
      </ol>
      <dl class="facts"><div><dt>${I.truck}Verzendkosten</dt><dd>${eur(SHIP)}</dd></div><div><dt>${I.heart}Gratis verzending</dt><dd>vanaf ${FREE_FROM} cookies</dd></div><div><dt>${I.box}Minimaal</dt><dd>${MIN} cookies per doos</dd></div></dl>
      <p class="fine note">Concept: prijzen, verzendkosten en bakdag zijn voorbeelden tot mycookies.nl ze invult.</p>
    </div>
  </div>
</section>`;

const order = `<section class="section order" id="bestellen" aria-labelledby="or-h">
  <div class="wrap">
    <div class="head reveal"><p class="eyebrow">Bestellen</p><h2 class="title" id="or-h">Stel je box samen, <em>wij bakken hem.</em></h2>
      <p class="lead">Direct bestellen, zonder eerst te DM'en: kies je cookies en bakdag, vul je adres in en je bestelling staat vast.</p></div>
    <p class="nojs-only fine">Bestellen werkt met JavaScript. Liever mailen? <a href="mailto:${site.email}">${site.email}</a></p>
    <div class="order__grid" data-order>
      <form class="order__form" id="of" novalidate>
        <fieldset class="field"><legend><span class="step">1</span>Vul je box</legend>
          <ul class="pick">${COOKIES.map((c) => `<li class="pick__i"><img src="${img(c.img)}" alt="" width="64" height="64" loading="lazy"><span class="pick__n" id="pk-${c.id}"><b>${c.n}</b><small>${eur(PRICE)}</small></span>
            <span class="qty" role="group" aria-labelledby="pk-${c.id}"><button type="button" class="round" data-q="${c.id}" data-d="-1" aria-label="Eén ${c.n} minder" disabled>${I.minus}</button><output data-qo="${c.id}" aria-live="polite">0</output><button type="button" class="round" data-q="${c.id}" data-d="1" aria-label="Eén ${c.n} meer">${I.plus}</button></span></li>`).join('')}
          </ul>
          <div class="quick"><span class="fine">Snel kiezen:</span><button type="button" class="chip" data-mix="4">Proefbox · 4 mix</button><button type="button" class="chip" data-mix="7">Alle ${COOKIES.length} smaken</button><button type="button" class="chip" data-mix="12">Feestbox · 12 mix</button><button type="button" class="chip chip--ghost" data-mix="0">Leegmaken</button></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">2</span>Kies je bakdag</legend>
          <div class="bdays" data-bdays role="radiogroup" aria-label="Kies een bakdag"></div>
          <p class="fine">Bestellen kan tot en met de ${['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][BAKE.deadline]} ervoor, 23:59. Bezorging de dag na bakdag.</p>
        </fieldset>
        <fieldset class="field"><legend><span class="step">3</span>Bezorgadres</legend>
          <div class="row"><label class="sub"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="sub"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label></div>
          <div class="row row--3"><label class="sub"><span>Postcode</span><input name="zip" autocomplete="postal-code" placeholder="1234 AB" required></label><label class="sub"><span>Huisnr.</span><input name="nr" autocomplete="address-line2" inputmode="text" required></label><label class="sub"><span>Telefoon <small>(optioneel)</small></span><input name="phone" type="tel" autocomplete="tel"></label></div>
          <div class="row"><label class="sub"><span>Straat</span><input name="street" autocomplete="address-line1" required></label><label class="sub"><span>Plaats</span><input name="city" autocomplete="address-level2" required></label></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">4</span>Cadeau?</legend>
          <label class="chk"><input type="checkbox" name="gift"><span>Het is een cadeau: doe er een kaartje bij</span></label>
          <label class="sub gift" data-gift hidden><span>Tekst op het kaartje <small>(max. 140 tekens)</small></span><textarea name="card" maxlength="140" rows="2" placeholder="Fijne verjaardag! x"></textarea></label>
        </fieldset>
      </form>
      <aside class="side" aria-label="Je bestelling">
        <div class="obox" data-tilt aria-hidden="true"><div class="obox__lid"><img src="${img('logo')}" alt="" width="96" height="96"></div><div class="obox__tray" data-tray>${Array.from({ length: 12 }, () => '<span class="slot"></span>').join('')}</div></div>
        <div class="sum" aria-live="polite">
          <p class="sum__h"><b data-s-n>0 cookies</b><span data-s-day>Nog geen bakdag</span></p>
          <ul class="sum__l" data-s-lines><li class="fine">Je box is nog leeg.</li></ul>
          <dl class="sum__t"><div><dt>Cookies</dt><dd data-s-sub>${eur(0)}</dd></div><div><dt>Verzending</dt><dd data-s-ship>${eur(SHIP)}</dd></div><div class="sum__tot"><dt>Totaal</dt><dd data-s-tot>${eur(0)}</dd></div></dl>
          <p class="fine" data-s-hint>Nog ${MIN} cookies tot je kunt bestellen.</p>
          <p class="err" data-error role="alert"></p>
          <button class="btn btn--choc btn--full" type="submit" form="of" data-send>${I.check}<span>Bestellen</span></button>
          <p class="fine">In de live-versie betaal je hier met iDEAL. Vragen? <a href="mailto:${site.email}">Mail ons</a></p>
        </div>
      </aside>
    </div>
    <div class="done" data-done hidden tabindex="-1">
      <div class="done__seal">${I.check}</div><p class="eyebrow">Bestelling ontvangen</p><h3 class="title done__h">Dankjewel, <em data-d-name></em>!</h3>
      <p>Bestelnummer <b data-d-ref></b></p>
      <dl class="done__sum" data-d-sum></dl>
      <p class="fine">Je krijgt een bevestiging per e-mail en een mail zodra je doos onderweg is.</p>
      <button type="button" class="btn btn--line" data-again><span>Nog een box bestellen</span></button>
    </div>
    <details class="backstage reveal" data-backstage><summary>${I.spark}<span>Kijkje achter de schermen: zo ziet mycookies.nl de bestellingen</span></summary>
      <div class="backstage__in"><p class="fine">In de live-versie ziet mycookies.nl hier elke bestelling met adres, plus per bakdag hoeveel cookies van elke smaak er gebakken moeten worden.</p>
        <div class="bplan" data-plan></div><ul class="inbox" data-inbox><li class="inbox__empty">Nog geen bestellingen in deze demo. Bestel hierboven een box.</li></ul></div>
    </details>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in"><img src="${img('logo')}" alt="mycookies.nl logo" width="120" height="120">
  <p class="foot__tag">Versgebakken homemade cookies, verzonden door heel Nederland.</p>
  <nav aria-label="Contact"><a href="mailto:${site.email}">${I.mail}${site.email}</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a><a href="${tt}" target="_blank" rel="noopener">${I.tt}TikTok</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} mycookies.nl · Concept · Geen cookies-banner, wel echte cookies.</p></div></footer>`;

const data = { price: PRICE, ship: SHIP, free: FREE_FROM, min: MIN, bake: BAKE, cookies: Object.fromEntries(COOKIES.map((c) => [c.id, { n: c.n, img: img(c.img) }])) };
const index = `${head('mycookies.nl · Versgebakken homemade cookies, verzonden door heel Nederland', 'Dikke, zachte homemade cookies van mycookies.nl: Biscoff, Oreo, Brownie, Raspberry, M&M, Chocolate chip en Broockie. Vers gebakken en verzonden door heel Nederland. Stel je box samen en bestel direct online.')}
<body>
${nav}
<main id="main">
${hero}
${cookies}
${bakdag}
${ship}
${order}
</main>
${footer}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="mc-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · mycookies.nl', 'Deze pagina bestaat niet.')}<body><main class="lost"><img src="${img('logo')}" alt="mycookies.nl logo" width="160" height="160"><h1 class="title">Deze pagina is <em>al opgegeten.</em></h1><a class="btn btn--choc" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
