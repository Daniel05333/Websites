// Bouwt ./public voor Milkey Studio. Gebruik: npm run build
// Bron: Instagram @milkeystudio_ (bio, grid, highlights "Services", "pricelist", "policies", "Mini Spa", "Halal Spa"), zie bron/.
// Prijzen, behandelteksten, drankjes en policies staan zoals in de stories (alleen van hoofdletters naar gewone zinnen gezet).
import { cp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';

const site = { name: 'Milkey Studio', owner: 'Sonja', instagram: 'milkeystudio_', city: 'Enschede' };
// VOORBEELD: openingstijden en duur staan niet op Instagram. Eén plek om ze aan te passen.
const HOURS = { 1: ['10:00', '18:00'], 2: ['10:00', '18:00'], 3: ['10:00', '18:00'], 4: ['12:00', '21:00'], 5: ['10:00', '17:00'], 6: ['09:00', '15:00'] }; // 0 = zondag
const DEAL_END = '2026-12-31'; // December Deal: "Geldig t/m 31 December"
const ITEMS = [
  { id: 'bg', n: 'Buildergel + Russian manicure', p: 50, m: 90, img: 'natural', alt: 'Natuurlijke, korte nagels met buildergel in zacht roze', led: true,
    t: ['Een combinatiebehandeling gericht op de verzorging en versteviging van de natuurlijke nagels. We starten met een Russian manicure, waarbij de nagelriemen nauwkeurig worden verzorgd. Vervolgens brengen we buildergel aan voor extra stevigheid, bescherming en ondersteuning van de natuurlijke nagel.',
      'De nagels worden zorgvuldig in vorm gevijld en afgewerkt voor een gladde, egale uitstraling. Deze behandeling is geschikt voor wie de natuurlijke nagels wil verstevigen en op eigen lengte wil laten uitgroeien, zonder verlenging.'] },
  { id: 'bgv', n: 'Buildergel + Russian manicure + verlenging', p: 55, deal: 45, dealName: 'New Set', m: 120, img: 'french-pink', alt: 'Lange vierkante nagels met een witte french', led: true,
    t: ['Een behandeling gericht op het verlengen en verstevigen van de nagels. We starten met een Russian manicure, waarbij de nagelriemen zorgvuldig worden verzorgd. Daarna worden de natuurlijke nagels voorbereid op de verlenging. Met behulp van sjablonen worden de nagels met buildergel verlengd en in de gewenste lengte en vorm opgebouwd.',
      'Een voordeel van buildergel is dat we hiermee ook langere nagelverlengingen kunnen creëren. Deze behandeling is geschikt voor wie graag langere nagels wil of de natuurlijke nagels meer lengte en vorm wil geven.'] },
  { id: 'halal', n: 'Halal Hand Spa', sub: 'Luxury Japanese hand spa', p: 40, deal: 35, m: 75, img: 'abaya', alt: 'Verzorgde natuurlijke nagels met glans, handen op een roze abaya', led: true,
    t: ['Een behandeling gericht op de verzorging van de natuurlijke nagels en handen, zonder gebruik van gellak of buildergel. We starten met een Russian manicure, waarbij de nagelriemen nauwkeurig worden verzorgd. Vervolgens voeren we een Japanese manicure uit, waarbij een voedende pasta en mineraalpoeder in de natuurlijke nagels worden gepolijst voor een mooie, natuurlijke glans.',
      'Daarna volgt de red light therapy, gevolgd door onze luxury hand spa. Deze behandeling combineert natuurlijke nagelverzorging met extra aandacht voor de huid van de handen en een moment van pure ontspanning.'] },
  { id: 'rm', n: 'Russian manicure', p: 25, m: 45, short: 'De nagelriemen worden nauwkeurig verzorgd.' },
  { id: 'jm', n: 'Japanese manicure', sub: 'Natuurlijke nagels', p: 25, m: 45, short: 'Een voedende pasta en mineraalpoeder worden in de natuurlijke nagels gepolijst voor een mooie, natuurlijke glans.' },
  { id: 'blow', n: 'Fake Blow Out', p: 20, m: 45, img: 'mikah', alt: 'Krultang, grote krulspelden, clips en heat protection spray op een roze mat', hair: true,
    t: ['Een behandeling gericht op het creëren van extra volume en een volle blow-outlook. Met een krultang worden zachte, volle krullen gemaakt en vervolgens uitgekamd voor een luchtige slag en een natuurlijke uitstraling.',
      'Je komt naar je afspraak met gewassen, droog en glad geföhnd haar. Door de krullen op deze manier op te bouwen en uit te kammen, blijft het haar langer in model en geniet je langer van een volle blow-outlook.'] },
];
const EXTRAS = [
  { id: 'spa', n: 'Luxury Hand Spa', p: 10, m: 30, needs: ['bg', 'bgv'], note: 'bij buildergel', img: 'bowls', alt: 'Marmeren schaaltjes met scrub en rozenblaadjes naast een handdoek van The Gelbottle Inc',
    t: ['Een uitgebreide handbehandeling gericht op het verzorgen, verzachten en hydrateren van de handen. We beginnen met redlighttherapie en een warm magnesiumbad met badzout, gevolgd door een minerale scrub die dode huidcellen verwijdert en de huid gladder laat aanvoelen. Vervolgens brengen we een verzorgend masker aan, gecombineerd met warme handdoeken.',
      'We werken met de luxe TGB spa-verzorgingslijn, waaronder het Therapy Mask, Pillow Powder en Rose Balm. Deze producten helpen de huid te voeden, verzachten en hydrateren. De behandeling wordt afgesloten met een verzorgende crème en een ontspannende handmassage.'] },
  { id: 'french', n: 'French', p: 5, m: 15, needs: ['bg', 'bgv'], note: 'bij buildergel' },
  { id: 'removal', n: 'Builder gel removal', p: 15, m: 20, note: 'alleen builder gel van Milkey Studio' },
  { id: 'mini', n: 'Milkey Mini Spa', p: 30, m: 45, note: 'voor je dochter, mama kiest haar eigen behandeling', img: 'sign', alt: 'Bordje met de tekst Once a Milkey girl, always a Milkey girl',
    t: ['De Milkey Mini Spa is een speciale moeder-dochterbehandeling waarbij samen tijd doorbrengen centraal staat. In een rustige omgeving, zonder telefoons of iPads en met weinig prikkels, genieten jullie samen van een ontspannen moment.',
      'De behandeling bestaat onder andere uit een kleurplaat, een gezichtsmaskertje, de Jelly Hand Spa en nagelverzorging. Ook zijn snacks, drinken en een goodiebag inbegrepen. Mama kiest haar eigen behandeling, zodat jullie allebei kunnen genieten van een gezellig beauty moment.'],
    steps: ['Kleuren & Creatief', 'Relax Masker', 'Jelly Hand Spa', 'Nageltjes', 'Goodiebag'] },
];
const DRINKS = [
  ['Coffee', [['Coffee'], ['Espresso'], ['Cappuccino']]],
  ['Iced drinks', [['Iced caramel latte'], ['Iced vanille latte', 'vraag om slagroom']]],
  ['Matcha', [['Iced strawberry matcha'], ['Iced strawberry pink cold foam matcha', 'kokosmelk · vanillemelk']]],
  ['Hot drinks', [['Pumpkin spice latte', 'vraag om slagroom'], ['Hot chocolate', 'vraag om slagroom'], ['Thee']]],
  ['Other drinks', [['Coca-Cola Zero'], ['Water']]],
];
const B = (s) => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const POLICIES = [
  { id: 'voorwaarden', h: 'Algemene voorwaarden', ic: 'doc', p: ['Bij het maken van een afspraak bij Milkey Studio ga je automatisch akkoord met alle onderstaande afspraken en voorwaarden.', 'Wij vragen je daarom om de voorwaarden goed door te lezen voordat je een afspraak maakt.', 'Let op: in geen enkel geval wordt er geld teruggestort voor een reeds uitgevoerde behandeling.', 'Bij een geldig garantiegeval wordt binnen de garantietermijn een kosteloze correctie aangeboden.'] },
  { id: 'annuleren', h: 'Annuleren / wijzigen', ic: 'cal', p: ['Afspraken kunnen tot **24 uur van tevoren** kosteloos worden geannuleerd of gewijzigd.', 'Bij annulering of wijziging binnen 24 uur, een no-show of het niet nakomen van de afspraak wordt **50% van de behandeling** in rekening gebracht.', ['Te laat', 'Ben je **15 minuten of meer te laat?** Dan kan de afspraak vanwege mijn strakke planning niet doorgaan. Hiervoor wordt **50% van de gereserveerde behandeling** in rekening gebracht.'], ['Betaling', 'Betaling vindt **direct na de behandeling contant** plaats.']] },
  { id: 'garantie', h: 'Garantie 5 dagen', ic: 'shield', p: ['Milkey Studio biedt **5 dagen garantie** op de uitgevoerde behandeling.', 'Bij een geldig garantiegeval wordt binnen deze termijn een **kosteloze correctie** aangeboden.', 'Kun je binnen de garantietermijn niet terugkomen, bijvoorbeeld vanwege **vakantie of verhindering?** De garantietermijn wordt **niet verlengd**.', 'Na 5 dagen vervalt de garantie.', 'Schade door bijvoorbeeld **stoten, verkeerd gebruik, bijten, trekken of zelf verwijderen** valt niet onder de garantie.'] },
  { id: 'eerste', h: 'Eerste afspraak', ic: 'heart', p: ['Kom je voor het eerst naar Milkey Studio?', 'Dan vraag ik je om **zonder product op je nagels** naar je afspraak te komen. Heb je nog **buildergel, BIAB, acryl of een ander product** op je nagels? Laat dit dan vooraf even weten.', 'Zo kan ik de **conditie van je natuurlijke nagels** goed beoordelen en de juiste behandeling en verzorging adviseren.', 'Bij Milkey Studio staat de **gezondheid van jouw natuurlijke nagels** altijd voorop.', 'Bedankt voor je begrip! Ik kijk ernaar uit om je te verwelkomen bij Milkey Studio.'] },
  { id: 'huisregels', h: 'Overige huisregels', ic: 'home', p: ['Kom **alleen naar je eigen afspraak**.', 'Klanten zijn **18+**. Vanaf 17 jaar is toestemming van een ouder/voogd vereist.', 'Meld **allergieën, huidproblemen, wondjes of irritaties** vooraf.', 'Schimmel-, kalknagels en andere **medische nagelaandoeningen worden niet behandeld** vanwege hygiëne. Wanneer de behandeling hierdoor niet kan doorgaan, wordt **50% van de behandeling** in rekening gebracht.', 'Persoonlijke eigendommen zijn **op eigen risico**.', 'Foto’s en video’s van nagels en resultaten kunnen worden gebruikt voor **promotionele doeleinden en social media**.', ['Huisdieren', 'Omdat ik tijdens mijn behandelingen met chemische producten en professionele apparatuur werk, zijn huisdieren niet toegestaan in de salon. Dit is in verband met de veiligheid en hygiëne.'], 'Milkey Studio werkt met een **vaste prijslijst**. Onderhandelen over prijzen is niet mogelijk.', ['Schoenen uit', 'Bij binnenkomst vragen we je om je schoenen uit te doen. Wanneer je hier niet mee akkoord gaat, kan de afspraak helaas niet doorgaan. De kosten van de gereserveerde behandeling worden dan in rekening gebracht.'], ['Schade & eigendommen', 'Mijn salon is met veel zorg en aandacht ingericht. Er wordt gewerkt met hoogwaardige en luxe meubels, decoratie en apparatuur. Ik vraag je daarom om hier zorgvuldig mee om te gaan. Mocht er onverhoopt schade ontstaan, dan worden de kosten voor aanschaf of vervanging direct op het moment zelf in rekening gebracht bij de veroorzaker.']] },
  { id: 'minispa', h: 'Milkey Mini Spa', ic: 'star', p: [['Maximaal 1 kindje per afspraak', 'Per afspraak mag er één kindje meekomen. Omdat mijn salon aan huis gevestigd is, is er helaas geen ruimte voor extra kindjes. Zo kan ik mama en haar kleintje 100% aandacht geven, zonder dat dit ten koste gaat van de kwaliteit van mijn werk.'], ['Mama blijft erbij', 'De mini spa is een gezellig verwenmomentje voor mama en dochter. Daarom blijft mama tijdens de hele behandeling gezellig aanwezig. Zo kunnen jullie samen genieten!'], ['Tijdens de behandeling', 'Het is fijn als je kindje rustig kan zitten en lekker kan genieten van de treatment. Even genoeg gehad? Geen probleem! Er liggen leuke kleurplaatjes en kleurpotloodjes klaar om zich tussendoor mee te vermaken.'], ['Veiligheid', 'Vanwege het werken met professionele apparatuur en chemische producten zijn baby’tjes helaas niet toegestaan in de salon. Dit doen we voor de veiligheid van iedereen.'], ['Toiletbezoek', 'We adviseren om je kindje vóór de behandeling nog even naar het toilet te laten gaan. Tijdens de behandeling kan dit wat lastiger zijn en kunnen mama’s nageltjes beschadigen. Natuurlijk kan er altijd iets onverwachts gebeuren!'], ['Goodybag', 'Ieder kindje gaat na de mini spa treatment naar huis met een leuk goodybagje! De inhoud wordt met zorg samengesteld en kan per behandeling verschillen.']] },
  { id: 'blowout', h: 'Fake blowout: voor jouw afspraak', ic: 'spark', p: ['Voor het mooiste resultaat vraag ik je om rekening te houden met de volgende tips:', ['01. Schoon haar', 'Was je haar één dag van tevoren met shampoo en conditioner.'], ['02. Glad geföhnd', 'Kom met volledig droog en glad geföhnd haar naar je afspraak.'], ['03. Geen haarolie', 'Gebruik vooraf geen haarolie of vette haarproducten.'], 'Zo creëren we samen die volle, volumineuze fake blow-out look!'] },
];
const GALLERY = [['ysl', 'Korte nagels met een witte french'], ['close', 'Close-up van een gladde roze nagel met french'], ['chanel', 'Nude nagels naast een zwarte tas'], ['red', 'Donkerrode nagels bij de kerstboom'], ['nude', 'Natuurlijke nude nagels'], ['swatch', 'Nageltip met een zachte french'], ['matcha', 'Iced latte in een Milkey-beker'], ['steril', 'Sterilisator voor de instrumenten']];
const LED = 'Inclusief LED-roodlichttherapie';

const SZ = JSON.parse(await readFile('assets/img/sizes.json', 'utf8'));
const wh = (n) => `width="${SZ[n][0]}" height="${SZ[n][1]}"`;
const img = (n) => `/assets/img/${n}.webp`;
const eur = (p) => `€${p}`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const dm = `https://ig.me/m/${site.instagram}`;
const S = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const st = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  arrow: S(`<path d="M5 12h14m-6-6 6 6-6 6" ${st}/>`), arrowL: S(`<path d="M19 12H5m6 6-6-6 6-6" ${st}/>`),
  ig: S(`<rect x="3" y="3" width="18" height="18" rx="5" ${st}/><circle cx="12" cy="12" r="4.2" ${st}/><circle cx="17.4" cy="6.6" r="1" fill="currentColor"/>`),
  pin: S(`<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" ${st}/><circle cx="12" cy="9.5" r="2.5" ${st}/>`),
  cal: S(`<rect x="3.5" y="5" width="17" height="15" rx="2" ${st}/><path d="M3.5 10h17M8 3v4M16 3v4" ${st}/>`),
  check: S(`<path d="m5 12.5 4.2 4.2L19 7" ${st}/>`),
  clock: S(`<circle cx="12" cy="12" r="8.5" ${st}/><path d="M12 7.5V12l3 2" ${st}/>`),
  spark: S('<path fill="currentColor" d="M12 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z"/>'),
  heart: S(`<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" ${st}/>`),
  star: S('<path fill="currentColor" d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7Z"/>'),
  doc: S(`<path d="M7 3h7l4 4v14H7Z" ${st}/><path d="M14 3v4h4M10 12h5M10 16h5" ${st}/>`),
  shield: S(`<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6Z" ${st}/><path d="m9 12 2 2 4-4" ${st}/>`),
  home: S(`<path d="M4 11 12 4l8 7v9H4Z" ${st}/><path d="M10 20v-5h4v5" ${st}/>`),
  cup: S(`<path d="M6 8h12l-1.5 12h-9Z" ${st}/><path d="M5 8h14M7 8c0-2.5 2.2-4 5-4s5 1.5 5 4M13 4l2-2.5" ${st}/>`),
  cash: S(`<rect x="3" y="6" width="18" height="12" rx="2" ${st}/><circle cx="12" cy="12" r="2.5" ${st}/>`),
  sun: S(`<circle cx="12" cy="12" r="4" ${st}/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" ${st}/>`),
};

const cup = (cls = '') => `<span class="mcup ${cls}" aria-hidden="true"><span class="mcup__shadow"></span><span class="mcup__straw"></span><span class="mcup__lid"></span><span class="mcup__spin">${Array.from({ length: 16 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}<b class="mcup__rim"></b><span class="mcup__sticker"><img src="${img('logo')}" alt="" width="500" height="500"></span></span><span class="mcup__shine"></span></span>`;
const tip = (n) => `<span class="tip tip--${n}" aria-hidden="true"></span>`;
const ledTag = `<span class="led">${I.sun}${LED}</span>`;

const head = (title, desc) => `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f4f1ec">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/logo-180.png">
<link rel="preload" href="/assets/fonts/anton.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Naar de inhoud</a>
<header class="nav" data-nav>
  <div class="wrap nav__in">
    <a class="nav__logo" href="#top"><img src="${img('logo')}" alt="" width="44" height="44"><span>Milkey <small>Studio</small></span></a>
    <nav class="nav__links" aria-label="Hoofdmenu"><a href="#behandelingen">Behandelingen</a><a href="#prijzen">Prijzen</a><a href="#policies">Policies</a></nav>
    <a class="btn btn--pink btn--sm" href="#boeken">${I.cal}<span>Plan <span class="hide-xs">je afspraak</span></span></a>
  </div>
</header>`;

const deal = (cls = '') => `<aside class="deal js-deal ${cls}" aria-label="December Deal">
  <p class="deal__h"><span>December</span><em>Deal</em></p>
  <p class="deal__sub">De hele maand december · geldig t/m 31 december</p>
  <ul class="deal__l"><li><b>New Set</b><small>Buildergel + verlenging + Russian manicure</small><s>€55</s><strong>€45</strong></li><li><b>Halal Hand Spa</b><small>Luxury Japanese hand spa</small><s>€40</s><strong>€35</strong></li></ul>
</aside>`;

const hero = `<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="eyebrow">${I.pin}Nagelsalon Enschede</p>
      <h1 class="hero__h" id="hero-h"><span class="hero__brand">Milkey</span><span class="hero__studio">Studio</span></h1>
      <p class="hero__tag">Nagels, hand spa &amp; een matcha <span class="nowrap">erbij <span class="heart">🤍</span></span></p>
      <p class="hero__lead">Halal &amp; Russian manicure in Enschede. Bekijk de behandelingen met uitleg en prijzen, lees de policies en plan direct je afspraak, zonder eerst te DM’en.</p>
      <div class="hero__cta"><a class="btn btn--pink" href="#boeken">${I.cal}<span>Plan je afspraak</span></a><a class="btn btn--line" href="#prijzen"><span>Prijslijst</span>${I.arrow}</a></div>
      <ul class="facts"><li>${I.shield}Certified @montebeauty.nl</li><li>${I.sun}LED-roodlichttherapie bij elke nagelbehandeling</li><li>${I.cup}Drankjes &amp; snacks inbegrepen</li></ul>
    </div>
    <div class="stage" aria-hidden="true">
      <div class="stage__tilt" data-tilt>
        <div class="arch"><img src="${img('salon')}" alt="" ${wh('salon')}><span class="arch__glow"></span></div>
        ${cup()}
        ${tip(1)}${tip(2)}${tip(3)}
        <p class="bysonja"><span>by</span>Sonja</p>
      </div>
    </div>
  </div>
  <div class="ribbon" aria-hidden="true"><div class="ribbon__t">${Array.from({ length: 2 }, () => ['Russian manicure', 'Buildergel', 'Halal Hand Spa', 'Japanese manicure', 'Luxury Hand Spa', 'Red light therapie', 'Fake Blow Out', 'Milkey Mini Spa'].map((w) => `<span>${w}</span><i>♡</i>`).join('')).join('')}</div></div>
</section>`;

const feat = (it, i, kind) => `<article class="feat reveal${i % 2 ? ' feat--r' : ''}" id="b-${it.id}">
  <div class="feat__media" data-tilt><img src="${img(it.img)}" alt="${it.alt}" ${wh(it.img)} loading="lazy"><span class="price-tag">${kind === 'x' ? '+' : ''}${eur(it.p)}${it.deal ? `<small class="js-deal">dec. ${eur(it.deal)}</small>` : ''}</span></div>
  <div class="feat__txt">
    ${it.led ? ledTag : ''}
    <h3 class="feat__h">${it.n}</h3>${it.sub ? `<p class="feat__sub">${it.sub}</p>` : ''}${kind === 'x' ? `<p class="feat__sub">${it.note}</p>` : ''}
    <p>${it.t[0]}</p>
    <details class="more"><summary>Lees de hele uitleg</summary><p>${it.t[1]}</p></details>
    ${it.steps ? `<ol class="steps">${it.steps.map((s) => `<li>${s}</li>`).join('')}</ol>` : ''}
    <p class="feat__meta"><span>${I.clock}± ${it.m} min</span><b>${kind === 'x' ? '+' : ''}${eur(it.p)}</b></p>
    <button type="button" class="btn btn--pink btn--sm" ${kind === 'x' ? `data-pick-x="${it.id}"` : `data-pick="${it.id}"`}>${I.cal}<span>Plan ${it.n}</span></button>
  </div>
</article>`;

const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
const xById = Object.fromEntries(EXTRAS.map((i) => [i.id, i]));
const treatments = `<section class="section treat" id="behandelingen" aria-labelledby="tr-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Services · by Sonja</p><h2 class="title" id="tr-h">Behandelingen <em>met uitleg</em></h2>
      <p class="lead">Elke nagelbehandeling is inclusief LED-roodlichttherapie. Lees precies wat er gebeurt, zie de prijs en plan hem met één tik.</p></div>
    ${deal('deal--wide reveal')}
    <div class="feats">
      ${feat(byId.bg, 0)}
      ${feat(byId.bgv, 1)}
      ${feat(byId.halal, 2)}
      ${feat(xById.spa, 3, 'x')}
    </div>
    <div class="minis">
      ${[byId.rm, byId.jm].map((it, i) => `<article class="mini reveal" style="--i:${i}" data-tilt>${ledTag}<h3>${it.n}</h3>${it.sub ? `<p class="mini__sub">${it.sub}</p>` : ''}<p>${it.short}</p><p class="mini__p"><span>± ${it.m} min</span><b>${eur(it.p)}</b></p><button type="button" class="btn btn--line btn--xs" data-pick="${it.id}">${I.cal}<span>Plan ${it.n}</span></button></article>`).join('')}
      ${[xById.french, xById.removal].map((it, i) => `<article class="mini mini--x reveal" style="--i:${i + 2}" data-tilt><span class="led">Extra</span><h3>${it.n}</h3><p class="mini__sub">${it.note}</p><p class="mini__p"><span>± ${it.m} min</span><b>+${eur(it.p)}</b></p><button type="button" class="btn btn--line btn--xs" data-pick-x="${it.id}">${I.check}<span>Voeg ${it.n} toe</span></button></article>`).join('')}
    </div>
    <div class="red reveal" id="redlight">
      <div class="red__img" data-tilt><img src="${img('redlight')}" alt="Hand onder een LED-lamp met rood licht" ${wh('redlight')} loading="lazy"></div>
      <div class="red__txt"><p class="eyebrow eyebrow--light">${I.sun}Bij elke nagelbehandeling</p><h3 class="title title--light">Red light therapie</h3>
        <p>Red light therapy maakt gebruik van rood LED-licht dat dieper in de huid doordringt. Het licht stimuleert de activiteit van de huidcellen en ondersteunt de natuurlijke aanmaak van collageen. Dit is een belangrijk eiwit dat zorgt voor stevigheid en elasticiteit van de huid.</p>
        <p>Red light therapy kan helpen bij het verminderen van fijne lijntjes, het verbeteren van de huidstructuur en het ondersteunen van het natuurlijke herstel van de huid. Bij regelmatig gebruik kunnen geleidelijke verbeteringen zichtbaar worden.</p></div>
    </div>
    <div class="feats feats--more">
      ${feat(byId.blow, 0)}
      ${feat(xById.mini, 1, 'x')}
    </div>
  </div>
</section>`;

const row = (n, p, act, sub, deal) => `<li><span class="pl__n">${n}${sub ? ` <small>(${sub})</small>` : ''}</span><span class="pl__p">${deal ? `<s class="js-deal">${eur(p)}</s><b class="js-deal">${eur(deal)}</b><span class="js-nodeal">${eur(p)}</span>` : eur(p)}</span>${act ? `<button type="button" class="pl__go" ${act} aria-label="Plan ${n}">${I.cal}</button>` : '<span></span>'}</li>`;
const prices = `<section class="section prices" id="prijzen" aria-labelledby="pr-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Pricelist &amp; drink menu</p><h2 class="title" id="pr-h">Prijzen <em>&amp; een drankje erbij</em></h2>
      <p class="lead">De vaste prijslijst van Milkey Studio. Tik op het agenda-icoon om een behandeling direct in te plannen.</p></div>
    <div class="cards">
      <article class="card reveal" data-tilt aria-labelledby="pl-h">
        <p class="card__brand" aria-hidden="true">Milkey<small>Studio</small></p>
        <h3 class="card__h" id="pl-h">Pricelist</h3><p class="card__sub">Inclusief LED-roodlichttherapie bij elke nagelbehandeling</p>
        <h4>Buildergel</h4><ul class="pl">${row('Buildergel + Russian manicure', 50, 'data-pick="bg"')}${row('Buildergel + Russian manicure + verlenging', 55, 'data-pick="bgv"', '', 45)}${row('Luxury Hand Spa', 10, 'data-pick-x="spa"', 'bij bovenstaande behandelingen')}</ul>
        <h4>Manicure</h4><ul class="pl">${row('Russian manicure', 25, 'data-pick="rm"')}${row('Japanese manicure', 25, 'data-pick="jm"', 'natuurlijke nagels')}</ul>
        <h4>Halal Hand Spa</h4><ul class="pl">${row('Luxury Japanese hand spa', 40, 'data-pick="halal"', '', 35)}</ul>
        <h4>Removal</h4><ul class="pl">${row('Builder gel removal', 15, 'data-pick-x="removal"', 'alleen builder gel van Milkey Studio')}</ul>
        <h4>Extra</h4><ul class="pl">${row('French', 5, 'data-pick-x="french"')}${row('Milkey Mini Spa', 30, 'data-pick-x="mini"', 'moeder-dochter')}</ul>
        <h4>Hair</h4><ul class="pl">${row('Fake Blow Out', 20, 'data-pick="blow"')}</ul>
        <p class="card__foot">${I.pin}Locatie: Enschede<span class="js-deal"> · December Deal t/m 31 december</span></p>
        <p class="card__by" aria-hidden="true">by<br>Sonja</p>
      </article>
      <article class="card card--drinks reveal" style="--i:1" data-tilt aria-labelledby="dr-h">
        ${cup('mcup--sm')}
        <p class="card__brand" aria-hidden="true">Milkey<small>Studio</small></p>
        <h3 class="card__h" id="dr-h">Drink menu</h3><p class="card__sub">Drankjes &amp; snacks inbegrepen</p>
        ${DRINKS.map(([g, l]) => `<h4>${g}</h4><ul class="dl">${l.map(([d, n]) => `<li>${d}${n ? ` <small>(${n})</small>` : ''}</li>`).join('')}</ul>`).join('')}
        <p class="card__foot">${I.cup}Kies je drankje al bij het boeken</p>
        <p class="card__by" aria-hidden="true">by<br>Sonja</p>
      </article>
    </div>
  </div>
</section>`;

const gallery = `<section class="section gal-s" id="nagels" aria-labelledby="gl-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Uit de studio</p><h2 class="title" id="gl-h">Once a Milkey girl, <em>always a Milkey girl</em></h2></div>
    <ul class="gal">${GALLERY.map(([n, t], i) => `<li class="gal__i reveal" style="--i:${i % 4}"><figure><img src="${img(n)}" alt="${t}" ${wh(n)} loading="lazy"></figure></li>`).join('')}</ul>
    <figure class="quote reveal">
      <img src="${img('lamp-hand')}" alt="Glanzende natuurlijke nagels na de Halal Hand Spa" ${wh('lamp-hand')} loading="lazy">
      <figcaption>
        <blockquote>“Aaaah the result, oprecht heb me eigen nagels nog nooit zo erg zien shinen.”</blockquote>
        <ul class="score"><li>Service <b>10/10</b></li><li>Hygiene <b>10/10</b></li><li>Comfort <b>10/10</b></li><li>The end result <b>10/10</b></li></ul>
        <p class="quote__by">Klant na de Halal Hand Spa, gedeeld in Sonja’s highlight “Halal Spa”</p>
      </figcaption>
    </figure>
    <p class="more-ig"><a class="btn btn--line" href="${ig}" target="_blank" rel="noopener">${I.ig}<span>Meer op @${site.instagram}</span></a></p>
  </div>
</section>`;

const pp = (x) => (Array.isArray(x) ? `<div class="pol__b"><h4>${x[0]}</h4><p>${B(x[1])}</p></div>` : `<p>${B(x)}</p>`);
const policies = `<section class="section pol" id="policies" aria-labelledby="po-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">Policies</p><h2 class="title" id="po-h">Alles <em>duidelijk</em> op één plek</h2>
      <p class="lead">Bij het maken van een afspraak ga je akkoord met deze voorwaarden. Hier staat alles overzichtelijk bij elkaar.</p></div>
    <ul class="chips reveal">
      <li>${I.cal}<span><b>Tot 24 uur</b> van tevoren kosteloos annuleren</span></li>
      <li>${I.shield}<span><b>5 dagen</b> garantie</span></li>
      <li>${I.clock}<span><b>15 min</b> te laat = geen afspraak</span></li>
      <li>${I.cash}<span>Betalen <b>contant</b>, direct na de behandeling</span></li>
      <li>${I.heart}<span>Klanten <b>18+</b></span></li>
    </ul>
    <div class="pol__box reveal" data-tabs>
      <div class="pol__tabs js-only" role="tablist" aria-label="Policies">${POLICIES.map((p, i) => `<button type="button" role="tab" id="tab-${p.id}" aria-controls="pol-${p.id}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${I[p.ic]}<span>${p.h}</span></button>`).join('')}</div>
      <div class="pol__panels">${POLICIES.map((p, i) => `<section class="pol__p" id="pol-${p.id}" role="tabpanel" aria-labelledby="tab-${p.id}"${i ? ' data-hide' : ''}><p class="card__brand" aria-hidden="true">Milkey<small>Studio</small></p><h3>${p.h}</h3>${p.p.map(pp).join('')}<p class="card__by" aria-hidden="true">by Sonja</p></section>`).join('')}</div>
    </div>
  </div>
</section>`;

const book = `<section class="section book" id="boeken" aria-labelledby="bk-h">
  <div class="wrap">
    <div class="head head--c reveal"><p class="eyebrow">${I.cal}Afspraak</p><h2 class="title" id="bk-h">Plan direct, <em>zonder te DM’en</em></h2>
      <p class="lead">Kies je behandeling, je drankje en een vrij moment. Je afspraak staat meteen vast.</p></div>
    <p class="nojs-only fine">Online plannen werkt met JavaScript. Je kunt ook een <a href="${dm}">DM sturen op Instagram</a>.</p>
    <div class="book__grid" data-bookwrap>
      <form class="bform" id="bf" novalidate data-book>
        <fieldset class="field"><legend><span class="step">1</span>Behandeling</legend>
          <div class="opts">${ITEMS.map((it) => `<label class="opt"><input type="radio" name="t" value="${it.id}"><span><b>${it.n}</b><small>${it.sub ? `${it.sub} · ` : ''}± ${it.m} min</small><em>${it.deal ? `<s class="js-deal">${eur(it.p)}</s> <span class="js-deal">${eur(it.deal)}</span><span class="js-nodeal">${eur(it.p)}</span>` : eur(it.p)}</em></span></label>`).join('')}</div>
          <p class="sublbl">Extra’s</p>
          <div class="opts opts--x">${EXTRAS.map((x) => `<label class="opt opt--x"><input type="checkbox" name="x" value="${x.id}"><span><b>${x.n}</b><small>${x.note}</small><em>+${eur(x.p)}</em></span></label>`).join('')}</div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">2</span>Jouw drankje</legend>
          <p class="fine">Drankjes en snacks zijn inbegrepen. Sonja zet het klaar.</p>
          <div class="drinks">${DRINKS.flatMap(([, l]) => l).map(([d], i) => `<label class="drink"><input type="radio" name="drink" value="${d}"${i ? '' : ' checked'}><span>${d}</span></label>`).join('')}</div>
          <div class="drink__opts" data-milk hidden><span>Melk:</span><label class="chip"><input type="radio" name="milk" value="kokosmelk" checked><span>Kokosmelk</span></label><label class="chip"><input type="radio" name="milk" value="vanillemelk"><span>Vanillemelk</span></label></div>
          <label class="chip chip--solo" data-cream hidden><input type="checkbox" name="cream"><span>Met slagroom</span></label>
        </fieldset>
        <fieldset class="field"><legend><span class="step">3</span>Dag en tijd</legend>
          <div class="days" data-days role="radiogroup" aria-label="Kies een dag"></div>
          <div class="days__nav"><button type="button" class="round" data-wk="-1" aria-label="Vorige week">${I.arrowL}</button><span data-wk-l aria-live="polite"></span><button type="button" class="round" data-wk="1" aria-label="Volgende week">${I.arrow}</button></div>
          <div class="slots" data-slots role="radiogroup" aria-label="Kies een tijd"></div>
        </fieldset>
        <fieldset class="field"><legend><span class="step">4</span>Jouw gegevens</legend>
          <div class="row"><label class="sub"><span>Naam</span><input name="name" autocomplete="name" required></label><label class="sub"><span>Telefoon</span><input name="phone" type="tel" autocomplete="tel" required></label></div>
          <div class="row"><label class="sub"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label><label class="sub"><span>Allergieën of opmerkingen <small>(optioneel)</small></span><input name="note"></label></div>
          <label class="check"><input type="checkbox" name="first"><span>Dit is mijn eerste afspraak bij Milkey Studio</span></label>
          <div class="hint" data-first hidden>
            <p><b>Eerste afspraak?</b> Kom zonder product op je nagels. Heb je nog buildergel, BIAB, acryl of een ander product op je nagels? Laat het hieronder weten.</p>
            <div class="product">${[['geen', 'Geen product'], ['buildergel', 'Buildergel'], ['biab', 'BIAB'], ['acryl', 'Acryl'], ['anders', 'Ander product']].map(([v, l], i) => `<label class="chip"><input type="radio" name="product" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</div>
          </div>
          <div class="hint" data-mini-hint hidden><p><b>Milkey Mini Spa:</b> maximaal één kindje per afspraak, mama blijft erbij en baby’tjes kunnen helaas niet mee.</p></div>
          <div class="hint" data-blow-hint hidden><p><b>Fake Blow Out:</b> kom met gewassen, volledig droog en glad geföhnd haar, zonder haarolie.</p></div>
          <label class="check check--agree"><input type="checkbox" name="agree" required><span>Ik heb de <a href="#policies">policies</a> gelezen en ga akkoord</span></label>
        </fieldset>
      </form>
      <aside class="side" aria-label="Je afspraak">
        <div class="appt" data-tilt>
          <div class="appt__top"><img src="${img('logo')}" alt="" width="56" height="56"><span>Afspraak</span></div>
          <ul class="appt__list" data-a-list><li class="appt__empty">Kies een behandeling</li></ul>
          <p class="appt__drink">${I.cup}<span data-a-drink>Coffee</span></p>
          <div class="appt__when"><div><span>Datum</span><b data-a-date>–</b></div><div><span>Tijd</span><b data-a-time>–</b></div><div><span>Duur</span><b data-a-dur>–</b></div></div>
          <p class="appt__tot"><span>Totaal</span><b data-total>€0</b></p>
          <p class="appt__save" data-save></p>
          <p class="appt__pay">${I.cash}<span>Contant betalen na de behandeling</span></p>
        </div>
        <button class="btn btn--pink btn--full" type="submit" form="bf" data-send>${I.check}<span>Bevestig mijn afspraak</span></button>
        <p class="err" data-error role="alert"></p>
        <p class="fine">Kosteloos annuleren of wijzigen kan tot 24 uur van tevoren. Openingstijden en duur zijn voorbeelden in dit concept.</p>
      </aside>
    </div>
    <div class="done" data-done hidden tabindex="-1">
      <div class="done__seal">${cup('mcup--seal')}</div><p class="eyebrow">Afspraak bevestigd</p>
      <h3 class="title done__h">Tot snel, <em data-d-name></em></h3><p>Afspraaknummer <b data-d-ref></b></p>
      <dl class="done__sum" data-d-sum></dl>
      <ul class="done__notes" data-d-notes></ul>
      <p class="fine">Je krijgt een bevestiging per e-mail met het adres van de salon (aan huis in Enschede) en de dag ervoor een herinnering.</p>
      <p class="warn" data-late hidden role="alert"></p>
      <div class="done__btns"><button type="button" class="btn btn--pink btn--sm" data-ics>${I.cal}<span>Zet in mijn agenda</span></button><button type="button" class="btn btn--line btn--sm" data-move>Wijzigen</button><button type="button" class="btn btn--line btn--sm" data-cancel>Annuleren</button><button type="button" class="btn btn--line btn--sm" data-again>Nog een afspraak</button></div>
    </div>
    <details class="backstage reveal"><summary>${I.spark}Kijkje achter de schermen: zo ziet Sonja de agenda</summary>
      <div class="backstage__in"><p class="fine">Nieuwe afspraken komen hier binnen met behandeling, drankje, eerste-keer-info en contactgegevens. In dit concept blijven ze in je eigen browser.</p><ul class="inbox" data-inbox><li class="inbox__empty">Nog geen afspraken.</li></ul></div></details>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">
  <img class="foot__logo" src="${img('logo')}" alt="Milkey Studio by Sonja" width="120" height="120">
  <p class="foot__tag">Once a Milkey girl, always a Milkey girl.</p>
  <nav aria-label="Contact"><a href="#boeken">${I.cal}Plan je afspraak</a><a href="${ig}" target="_blank" rel="noopener">${I.ig}@${site.instagram}</a><a href="#policies">${I.doc}Policies</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} Milkey Studio · by Sonja · Nagelsalon Enschede · Certified @montebeauty.nl · Concept · Geen cookies, geen trackers.</p></div></footer>`;

const data = {
  hours: HOURS, dealEnd: DEAL_END,
  items: Object.fromEntries(ITEMS.map((i) => [i.id, { n: i.n, p: i.p, m: i.m, deal: i.deal || null, hair: !!i.hair }])),
  extras: Object.fromEntries(EXTRAS.map((x) => [x.id, { n: x.n, p: x.p, m: x.m, needs: x.needs || null }])),
  milk: ['Iced strawberry pink cold foam matcha'], cream: ['Iced vanille latte', 'Pumpkin spice latte', 'Hot chocolate'],
  blowTips: POLICIES.find((p) => p.id === 'blowout').p.filter(Array.isArray).map((x) => `${x[0].slice(4)}: ${x[1]}`),
};
const index = `${head('Milkey Studio · Nagelsalon Enschede · Halal & Russian manicure', 'Milkey Studio by Sonja: buildergel, Russian en Japanese manicure, Halal Hand Spa, Luxury Hand Spa en Fake Blow Out in Enschede. Met uitleg, prijzen, policies en direct online plannen.')}
<body>
${nav}
<main id="main">
${hero}
${treatments}
${prices}
${gallery}
${policies}
${book}
</main>
${footer}
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="mk-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Pagina niet gevonden · Milkey Studio', 'Deze pagina bestaat niet.')}<body><main class="lost"><img src="${img('logo')}" alt="Milkey Studio logo" width="200" height="200"><h1 class="title">Deze pagina <em>bestaat niet</em></h1><a class="btn btn--pink" href="/"><span>Naar de homepage</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ gebouwd (concept: noindex)');
