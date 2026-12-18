// Bouwt ./public voor SY Cakes. Gebruik: npm run build
// Bron: Instagram @sycakesnl (profiel, grid, highlights "Bestelling"), zie bron/.
// CONCEPT: prijzen, smaken en een WhatsApp-nummer ontbreken nog ("Info via DM").
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'SY Cakes', owner: 'Sadey Yildiz', city: 'Hengelo', instagram: 'sycakesnl',
  // Leeg = de aanvraag wordt gekopieerd en Instagram opent. Met een nummer gaat hij direct naar WhatsApp.
  whatsapp: '',
  stats: { posts: '2.488', followers: '4.086' },
};
const C = {
  best: [['zwaan-vintage', 'Vintage taart met zwaan'], ['witte-bloem', 'Witte suikerbloem'], ['bloemen-roze', 'Taart met verse bloemen'], ['zwanen-al', 'Zwanen en parels'], ['hart-zwart', 'Zwarte hearttaart met cupcakes'], ['regenboog-hartjes', 'Twee lagen met hartjes'], ['vintage-framboos', 'Vintage met frambozen'], ['zeemeermin', 'Zeemeermin'], ['cakesicles', 'Cakesicles in lila'], ['mr-mrs', 'Mr & Mrs'], ['strik-cookies', 'Cookies met strik'], ['graffiti-13', 'Graffiti 13']],
  taarten: [['zwaan-vintage', 'Vintage met zwaan'], ['bloem-50', 'Bloemtaart 50'], ['bloemen-pastel', 'Verse bloemen pastel'], ['bloemen-roze', 'Verse bloemen roze'], ['oh-baby-roze', 'Oh Baby met beer'], ['hart-howdy', 'Heartcake roze'], ['vintage-framboos', 'Vintage met frambozen'], ['rozen-goud', 'Rozen en goud'], ['published', 'Bloemenkrans'], ['waterpijp-36', 'Thema 36'], ['graffiti-13', 'Graffiti 13'], ['zeemeermin', 'Zeemeermin'], ['oh-baby-blauw', 'Oh Baby blauw'], ['gipskruid', 'Gipskruid, twee lagen'], ['zwanen-al', 'Zwanen en parels'], ['regenboog-hartjes', 'Regenboog en hartjes'], ['vintage-pastel', 'Vintage pastel'], ['rozen-parels', 'Rozen en parels'], ['witte-bloem', 'Witte suikerbloem'], ['beer-roze', 'Beer met bloemetjes'], ['eenhoorn', 'Eenhoorn'], ['kruis-groen', 'Doop in groen'], ['oh-baby-gerbera', 'Oh Baby gerbera'], ['mr-mrs', 'Mr & Mrs'], ['twenty-something', 'Vintage heartcake']],
  cupcakes: [['fee-cupcake', 'Cupcake met fee'], ['cupcakes-thirty', 'Cupcakes thirty'], ['cupcakes-kaaba', 'Cupcakes voor de hadj'], ['cupcakes-jungle', 'Jungle cupcakes'], ['cupcakes-henna', 'Henna cupcakes']],
  cookies: [['strik-cookies', 'Cookies met strik'], ['cakesicles', 'Cakesicles']],
  sets: [['hart-zwart', 'Heartcake + cupcakes'], ['kaaba-set', 'Hadj taart + cupcakes'], ['jungle-set', 'Jungle taart + cupcakes'], ['henna-set', 'Henna taart + cupcakes']],
};
const TABS = [['best', 'Mooiste werk'], ['taarten', 'Taarten'], ['cupcakes', 'Cupcakes'], ['cookies', 'Cookies & sweets'], ['sets', 'Cake sets']];
const TYPES = [['taart', 'Taart'], ['cupcakes', 'Cupcakes'], ['cookies', 'Cookies'], ['set', 'Cake set']];
const TERMS = [
  ['Bestelling & betaling', ['Een bestelling is definitief na bevestiging door SY Cakes.', 'Je ontvangt uiterlijk 2 weken vóór de ophaaldatum een betaalverzoek voor het totaalbedrag.', 'De betaling is volledig voldaan vóór het afhalen, tenzij anders afgesproken. Zonder betaling kan de bestelling niet worden meegegeven.']],
  ['Annuleren', ['Tot 7 dagen vóór de afhaaldatum krijg je 50% van het betaalde bedrag terug.', 'Binnen 7 dagen vóór de afhaaldatum is er geen restitutie.']],
  ['Ophalen', ['Kom op de afgesproken tijd: SY Cakes werkt met een strakke planning.', 'Meer dan 15 minuten later? Neem tijdig contact op voor een nieuwe afhaalafspraak.', 'Vervoer de taart op de grond bij de passagiersstoel, met de airco aan. Na afhalen ben jij verantwoordelijk voor de taart.']],
  ['Bewaren', ['Zet de taart direct in de koelkast.', 'Houd hem uit direct zonlicht en weg van warmtebronnen.', 'Volg de meegeleverde bewaaradviezen.']],
  ['Ontwerp & afwerking', ['Elke taart wordt met de hand gemaakt.', 'Kleine verschillen in kleur, decoratie of afwerking kunnen voorkomen. Foto’s zijn een voorbeeld.']],
  ['Allergenen', ['Producten kunnen sporen bevatten van gluten, melk, ei, noten, soja en andere allergenen.', 'Geef allergieën altijd vooraf door. Kruisbesmetting is niet volledig uit te sluiten.']],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const pad = (n) => String(n).padStart(2, '0');
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" fill="currentColor"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
};
const logo = (cls = '', w = 160) => `<img class="logo ${cls}" src="/assets/img/logo.png" alt="SY Cakes" width="${w}" height="${Math.round(w * 293 / 556)}">`;
const cta = (label, cls = 'btn btn--gold', attrs = '') => `<a class="${cls}" href="#bestellen"${attrs}><span>${label}</span>${I.arrow}</a>`;
const bow = '<svg class="bow" viewBox="0 0 120 70" aria-hidden="true"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#b48a46"/><stop offset=".5" stop-color="#f3dca2"/><stop offset="1" stop-color="#a77b38"/></linearGradient></defs><path d="M60 35C40 5 8 4 6 22s28 22 54 13Zm0 0c20-30 52-31 54-13S86 44 60 35Z" fill="url(#g)"/><path d="M60 35 44 68l10-3 6 5V35Zm0 0 16 33-10-3-6 5" fill="url(#g)" opacity=".9"/><circle cx="60" cy="35" r="8" fill="#c99b52"/></svg>';

const head = (title) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="SY Cakes uit Hengelo: taarten, cupcakes, cookies en cake sets op maat, met de hand gemaakt door Sadey Yildiz. Bekijk de creaties en stuur direct je bestelaanvraag met datum en thema.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/assets/img/logo.png" type="image/png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top" aria-label="SY Cakes, naar boven">${logo('', 120)}</a>
  <nav class="nav__links" aria-label="Hoofdmenu"><a href="#creaties">Creaties</a><a href="#werkwijze">Werkwijze</a><a href="#voorwaarden">Voorwaarden</a></nav>
  ${cta('Bestelaanvraag', 'btn btn--gold btn--sm nav__cta')}
</header>`;

const face = (cls) => `<span class="bx__f ${cls}"></span>`;
const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <div class="hero__copy">
      <p class="eyebrow">${I.pin}Bakkerij · ${site.city}</p>
      <h1 class="hero__title"><span class="ln"><span>Taarten om</span></span> <span class="ln"><span><em>nooit te vergeten.</em></span></span></h1>
      <p class="hero__lead">Taarten, cupcakes, cookies en cake sets op maat, met de hand gemaakt door ${site.owner}. Voor verjaardagen, babyshowers, henna, bruiloften en alles daartussen.</p>
      <div class="hero__actions">${cta('Stuur je bestelaanvraag', 'btn btn--gold magnetic')}<a class="btn btn--line magnetic" href="#creaties"><span>Bekijk creaties</span></a></div>
    </div>
    <div class="scene" aria-hidden="true">
      <div class="sparkle">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
      <div class="bx" data-box>
        <div class="bx__body">${face('bx__front')}${face('bx__back')}${face('bx__left')}${face('bx__right')}${face('bx__bottom')}
          <figure class="cake" data-cake><img src="${img('zwaan-vintage')}" alt=""></figure></div>
        <div class="bx__lid" data-lid>${face('lid__front')}${face('lid__back')}${face('lid__left')}${face('lid__right')}<span class="bx__f lid__top">${logo('lid__logo', 200)}</span>${bow}</div>
      </div>
      <span class="scene__shadow"></span>
    </div>
    <p class="hero__hint" aria-hidden="true">Scroll om de doos te openen</p>
  </div>
</section>`;

const strip = `<div class="strip"><p class="sr-only">Cakes · Cupcakes · Cookies · Cake sets · Heartcakes · Numbercakes · Bedankjes · Hengelo</p><div class="strip__track" aria-hidden="true">${[0, 1].map(() => `<span>${['Cakes', 'Cupcakes', 'Cookies', 'Cake sets', 'Heartcakes', 'Numbercakes', 'Bedankjes', 'Hengelo'].map((t) => `${t}<i>${I.heart}</i>`).join('')}</span>`).join('')}</div></div>`;

const creaties = `<section class="section cr" id="creaties" aria-labelledby="cr-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Creaties</p><h2 class="title" id="cr-h">Het mooiste werk, <em>op één plek.</em></h2></div>
      <p class="lead">Geen ${site.stats.posts} posts doorscrollen: hier staat een selectie per categorie. Zie je iets wat je mooi vindt? Tik op <b>“Zoiets wil ik”</b> en het komt in je aanvraag.</p></div>
    <div class="tabs" role="tablist" aria-label="Categorie">${TABS.map(([k, l], i) => `<button class="tab" type="button" role="tab" id="t-${k}" aria-controls="p-${k}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''} data-tab="${k}">${l}<sup>${C[k].length}</sup></button>`).join('')}</div>
    ${TABS.map(([k], i) => `<div class="panel" role="tabpanel" id="p-${k}" aria-labelledby="t-${k}" data-panel="${k}"${i ? ' hidden' : ''}><ul class="grid">${C[k].map(([n, label], j) => `<li class="item" style="--j:${j}"><button class="shot tilt" type="button" data-zoom="${img(n)}" data-label="${esc(label)}"><img src="${img(n)}" alt="${esc(label)}" loading="lazy"><span>${esc(label)}</span></button></li>`).join('')}</ul></div>`).join('\n    ')}
    <p class="cr__more"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}Alles op Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Foto vergroot">
  <figure><img alt="" data-lb-img><figcaption><span data-lb-cap></span><button class="btn btn--gold btn--sm" type="button" data-lb-want>${I.heart}<span>Zoiets wil ik</span></button></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorige">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Volgende">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Sluiten">${I.close}</button>
</dialog>`;

const steps = [['Aanvraag', 'Kies wat je wilt, je datum, het thema en het aantal personen. Je aanvraag komt compleet binnen.'], ['Bevestiging', 'SY Cakes bevestigt je bestelling. Pas dan is hij definitief.'], ['Betaling', 'Uiterlijk 2 weken vóór de ophaaldatum ontvang je een betaalverzoek.'], ['Afhalen', `Je haalt je bestelling op in ${site.city}, op de afgesproken tijd.`]];
const werkwijze = `<section class="section ww" id="werkwijze" aria-labelledby="ww-h">
  <div class="wrap">
    <div class="head head--center"><p class="eyebrow">Werkwijze</p><h2 class="title" id="ww-h">Van idee <em>tot taart.</em></h2></div>
    <ol class="steps">${steps.map(([t, d], i) => `<li class="step reveal" style="--d:${i * 0.08}s"><span>${pad(i + 1)}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
  </div>
</section>`;

const voorwaarden = `<section class="section tv" id="voorwaarden" aria-labelledby="tv-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Algemene voorwaarden</p><h2 class="title" id="tv-h">Zodat alles <em>soepel verloopt.</em></h2></div><p class="lead">De voorwaarden van SY Cakes in het kort. Lees ze even door voordat je bestelt.</p></div>
    <ol class="terms">${TERMS.map(([t, list], i) => `<li class="term reveal" style="--d:${(i % 3) * 0.06}s"><span class="term__n">${i + 1}</span><h3>${t}</h3><ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul></li>`).join('')}</ol>
  </div>
</section>`;

const bestellen = `<section class="section req" id="bestellen" aria-labelledby="rq-h">
  <div class="wrap req__grid">
    <div class="req__side"><p class="eyebrow">Bestelaanvraag</p><h2 class="title" id="rq-h">Jouw taart, <em>jouw thema.</em></h2>
      <p class="lead">Vul je datum, thema en aantal personen in. Je aanvraag staat meteen compleet klaar, zodat SY Cakes direct kan laten weten of het lukt.</p>
      <div class="sum" aria-live="polite"><p class="sum__h">Jouw aanvraag</p><dl data-sum></dl><div class="sum__inspo" data-inspo hidden></div></div></div>
    <form class="form" data-form data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <fieldset class="field"><legend>Wat wil je bestellen?</legend><div class="chips">${TYPES.map(([v, l], i) => `<label><input type="radio" name="type" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</div></fieldset>
      <div class="field-row"><label class="field"><span class="field__lbl">Ophaaldatum</span><input type="date" name="date" required></label><label class="field"><span class="field__lbl">Ophaaltijd <small>(voorkeur)</small></span><input type="time" name="time" step="900"></label></div>
      <p class="hint" data-lead></p>
      <div class="field-row"><label class="field" data-persons><span class="field__lbl">Aantal personen</span><input type="number" name="persons" min="4" max="300" value="12" inputmode="numeric" required></label>
        <label class="field" data-pieces hidden><span class="field__lbl">Aantal stuks</span><input type="number" name="pieces" min="6" max="200" step="6" value="12" inputmode="numeric"></label>
        <label class="field"><span class="field__lbl">Gelegenheid</span><input name="occasion" list="occ" placeholder="Bijv. verjaardag, babyshower"></label></div>
      <datalist id="occ">${['Verjaardag', 'Eerste verjaardag', 'Babyshower', 'Gender reveal', 'Henna', 'Verloving', 'Bruiloft', 'Doop', 'Bedankjes'].map((o) => `<option value="${o}">`).join('')}</datalist>
      <label class="field"><span class="field__lbl">Thema en kleuren</span><input name="theme" placeholder="Bijv. vintage in roze en wit, met strikjes" required></label>
      <label class="field"><span class="field__lbl">Tekst op de taart <small>(optioneel)</small></span><input name="text" placeholder="Bijv. een naam en leeftijd"></label>
      <label class="field"><span class="field__lbl">Allergieën <small>(optioneel)</small></span><input name="allergy" placeholder="Bijv. notenallergie"></label>
      <div class="field-row"><label class="field"><span class="field__lbl">Je naam</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Telefoon</span><input name="phone" type="tel" autocomplete="tel" placeholder="06 12345678" required></label></div>
      <div class="check-row"><label class="check"><input type="checkbox" name="terms" required><span>Ik heb de voorwaarden gelezen.</span></label><a href="#voorwaarden">Lees de voorwaarden</a></div>
      <div class="preview"><span>Je aanvraag</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--gold btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>${site.whatsapp ? 'Verstuur via WhatsApp' : 'Verstuur aanvraag'}</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opent met je aanvraag al ingevuld.' : 'Je aanvraag wordt gekopieerd en Instagram opent: plakken en versturen.'} Je bestelling is definitief na bevestiging door SY Cakes.</p>
    </form>
  </div>
</section>
<div class="toast" data-toast role="status" aria-live="polite"></div>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo('', 180)}
  <p>Cakes &amp; Sweets · ${site.city}, Nederland<br>Afhalen op afspraak</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#creaties">Creaties</a><a href="#voorwaarden">Voorwaarden</a><a href="#bestellen">Bestellen</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.name} · Concept · Geen cookies, geen trackers.</p></div></footer>
<a class="dock" data-dock href="#bestellen">${I.heart}<span>Bestelaanvraag</span></a>`;

const index = `${head(`${site.name} · Taarten, cupcakes & cookies op maat · ${site.city}`)}
<body>
${nav}
<main id="main">
${hero}
${strip}
${creaties}
${werkwijze}
${voorwaarden}
${bestellen}
</main>
${footer}
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden')}<body><main class="lost">${logo('', 220)}<h1 class="title">Deze pagina <em>bestaat niet.</em></h1><a class="btn btn--gold" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
