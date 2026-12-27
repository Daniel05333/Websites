// Builds ./public for Socials by Scarlet (event content creator, Sydney). Usage: npm run build
// Source: Instagram @socialsbyscarlet (profile, grid, highlights), see bron/.
// CONCEPT: package prices (except Christmas), testimonials, booked dates and slot times are placeholders.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const site = {
  name: 'Socials by Scarlet', city: 'Sydney', instagram: 'socialsbyscarlet',
  // Empty = enquiry is copied and Instagram opens. With a number it goes straight to WhatsApp.
  whatsapp: '',
  // EXAMPLE: already booked dates. Replace with her real calendar.
  busy: ['2026-12-12', '2026-12-13', '2026-12-19', '2026-12-20', '2027-01-09', '2027-01-16', '2027-01-23', '2027-02-06', '2027-02-13', '2027-02-14', '2027-02-27', '2027-03-13', '2027-03-20', '2027-04-10', '2027-05-01', '2027-05-15'],
};
// Christmas Mini Reel Sessions: from her post and highlight ($250, 16–17 December 2026, 11:00–7pm, Oatlands).
const XMAS = { price: 250, place: 'Oatlands', days: ['2026-12-16', '2026-12-17'], from: 11 * 60, to: 19 * 60, step: 20, taken: { '2026-12-16': ['11:00', '11:20', '12:40', '15:00', '15:20'], '2026-12-17': ['11:00', '14:00', '17:40'] } };
const PACKAGES = [
  { id: 'wedding', name: 'Weddings', img: 'kiss', price: null, tag: 'Your day, in real time', text: 'From getting ready to the last dance: the candid moments, the details and the energy, edited into reels you will rewatch for years.', items: ['Getting ready, ceremony & reception', 'Behind-the-scenes moments', 'Edited reels for your socials', 'Coverage tailored to your timeline'] },
  { id: 'christening', name: 'Christenings', img: 'cake-florals', price: null, tag: 'Church to celebration', text: 'The ceremony, the family, the styling and the cake. Every detail you planned, captured the way you remember it.', items: ['Ceremony & celebration', 'Family moments and details', 'Edited reels for your socials', 'Styling & cake close-ups'] },
  { id: 'event', name: 'Events & brands', img: 'aprons', price: null, tag: 'Birthdays, launches, hospitality', text: 'Birthdays, engagements, baby showers, brand launches and catering. Content that makes people wish they were there.', items: ['Birthdays & private parties', 'Brand & product launches', 'Food & hospitality content', 'Edited reels for your socials'] },
  { id: 'xmas', name: 'Christmas Mini Reel Sessions', img: 'table', price: XMAS.price, tag: '16–17 December 2026 · Oatlands', text: 'A styled Christmas set and a short reel session. Book a time slot and walk away with a festive reel.', items: ['Styled Christmas set', 'Time slots 11am – 7pm', '16th & 17th December 2026', 'Oatlands'] },
];
const REELS = [
  ['wedding-white', 'wedding', 'Wedding'], ['dancing', 'event', 'Celebration'], ['bride-roses', 'wedding', 'Bridal'], ['plates', 'brand', 'Catering'],
  ['engaged', 'event', 'Engagement'], ['miss-mrs', 'wedding', 'Bridal shower'], ['sculpt', 'brand', 'Product launch'], ['bw-couple', 'wedding', 'Wedding'],
  ['party', 'event', 'Party'], ['desserts', 'brand', 'Food & styling'], ['bride', 'wedding', 'Bridal'], ['hens', 'event', 'Hens'],
  ['oil', 'event', 'Engagement'], ['wraps', 'brand', 'Catering'], ['sparkle-couple', 'event', 'Celebration'], ['baby-shower', 'event', 'Baby shower'],
];
const DETAILS = ['ring', 'bouquet', 'cake-florals', 'late-lunch', 'race-cake', 'peonies'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (n) => `/assets/img/${n}.webp`;
const ig = `https://www.instagram.com/${site.instagram}/`;
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c.5 5.6 4.4 9.5 10 10-5.6.5-9.5 4.4-10 10-.5-5.6-4.4-9.5-10-10 5.6-.5 9.5-4.4 10-10Z" fill="currentColor"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  quote: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 7H6a2 2 0 0 0-2 2v4h4v4H6m12-10h-4a2 2 0 0 0-2 2v4h4v4h-2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
};
const logo = (cls = '') => `<span class="logo ${cls}"><span class="logo__top">SOCIALS <span class="logo__by">${I.star}BY</span> SCARLET</span></span>`;
const money = (p) => (p == null ? 'Enquire for pricing' : `$${p}`);

const head = (title) => `<!doctype html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="Socials by Scarlet: Sydney event content creator for weddings, christenings, birthdays, events and brands. See packages and reels, check availability and book directly.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f4ede4">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#5b1424"/><text x="50" y="64" font-family="Georgia,serif" font-size="46" text-anchor="middle" fill="#f4ede4">S</text></svg>')}">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/app.js" defer></script>
</head>`;

const nav = `<a class="skip" href="#main">Skip to content</a>
<header class="nav" data-nav>
  <a class="nav__brand" href="#top">${logo('logo--sm')}</a>
  <nav class="nav__links" aria-label="Main"><a href="#packages">Packages</a><a href="#reels">Reels</a><a href="#reviews">Reviews</a><a href="#meet">Meet Scarlet</a></nav>
  <a class="btn btn--wine btn--sm nav__cta" href="#book"><span>Check availability</span></a>
</header>`;

const phoneScreens = ['wedding-white', 'dancing', 'bride-roses', 'engaged', 'party'];
const hero = `<section class="hero" id="top" data-hero>
  <div class="hero__sticky">
    <div class="hero__copy">
      <p class="eyebrow">${I.star}Sydney content creator · Weddings · Events · BTS</p>
      <h1 class="hero__title"><span class="sr-only">Socials by Scarlet. </span><span class="ln"><span>Capturing every moment,</span></span> <span class="ln"><span>every laugh,</span></span> <span class="ln"><span><em>every detail.</em></span></span></h1>
      <p class="hero__lead">Event content for weddings, christenings, birthdays and brands. Filmed on iPhone 18 Pro Max and Canon G7x, edited into reels you will want to rewatch.</p>
      <div class="hero__actions"><a class="btn btn--wine magnetic" href="#book">${I.cal}<span>Check availability</span></a><a class="btn btn--line magnetic" href="#packages"><span>View packages</span></a></div>
    </div>
    <div class="rig" aria-hidden="true">
      <div class="rig__scene" data-rig>
        <div class="phone" data-phone>
          <div class="phone__face phone__front"><div class="phone__screen">${phoneScreens.map((n, i) => `<img src="${img(n)}" alt=""${i ? '' : ' class="on"'} data-screen>`).join('')}
            <div class="ui"><span class="ui__rec"><i></i>REC <b data-tc>00:00:00</b></span><span class="ui__bar"><i data-bar></i></span><span class="ui__side">${I.heart}<small>❤</small></span><span class="ui__cap">@socialsbyscarlet</span></div>
            <span class="island"></span></div></div>
          <div class="phone__face phone__back"><span class="cam"><i></i><i></i><i></i><b></b></span><span class="phone__mark">${I.star}</span></div>
          <div class="phone__face phone__side phone__side--l"></div><div class="phone__face phone__side phone__side--r"></div>
          <div class="phone__face phone__side phone__side--t"></div><div class="phone__face phone__side phone__side--b"></div>
        </div>
        <div class="gimbal"><span class="gimbal__clamp"></span><span class="gimbal__arm"></span><span class="gimbal__motor"></span><span class="gimbal__handle"><i></i></span></div>
      </div>
    </div>
    <p class="hero__hint" aria-hidden="true">Scroll · watch it roll</p>
  </div>
</section>`;

const marquee = `<div class="marquee" aria-hidden="true"><div class="marquee__in">${Array(2).fill(['Weddings', 'Christenings', 'Birthdays', 'Engagements', 'Baby showers', 'Brand launches', 'Behind the scenes', 'Christmas sessions'].map((t) => `<span>${t}</span>${I.star}`).join('')).join('')}</div></div>`;

const packages = `<section class="section pk" id="packages" aria-labelledby="pk-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Packages</p><h2 class="title" id="pk-h">Choose your <em>coverage.</em></h2></div><p class="lead">Pick a package and it is added to your booking straight away. Every package is tailored to your day, venue and timeline.</p></div>
    <ul class="packs">${PACKAGES.map((p, i) => `<li class="pack reveal${p.id === 'xmas' ? ' pack--xmas' : ''}" style="--d:${i * 0.06}s"><article class="pack__in tilt">
      <figure class="pack__img"><img src="${img(p.img)}" alt="" loading="lazy">${p.id === 'xmas' ? '<span class="pack__badge">Limited slots</span>' : ''}</figure>
      <div class="pack__body"><p class="pack__tag">${p.tag}</p><h3>${p.name}</h3><p class="pack__price">${p.price ? `<b>$${p.price}</b> per session` : '<b>Enquire</b> for pricing'}</p><p>${p.text}</p>
        <ul class="ticks">${p.items.map((x) => `<li>${I.check}${x}</li>`).join('')}</ul>
        <button class="btn ${p.id === 'xmas' ? 'btn--cream' : 'btn--line'} btn--sm" type="button" data-pick="${p.id}" aria-pressed="false"><span>${p.id === 'xmas' ? 'Book a slot' : 'Choose this'}</span>${I.arrow}</button></div></article></li>`).join('')}</ul>
    <p class="pk__note">Christmas Mini Reel Sessions: $250, from Scarlet’s own announcement. Other prices and exact inclusions are to be confirmed by Scarlet.</p>
  </div>
</section>`;

const reels = `<section class="section rl" id="reels" aria-labelledby="rl-h">
  <div class="wrap">
    <div class="head head--split"><div><p class="eyebrow">Reels</p><h2 class="title" id="rl-h">See it <em>before you book.</em></h2></div>
      <div><p class="lead">Swipe through recent work. Tap a reel to view it full screen.</p>
      <div class="filters" role="group" aria-label="Filter reels">${[['all', 'All'], ['wedding', 'Weddings'], ['event', 'Events'], ['brand', 'Brands']].map(([k, l], i) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${!i}">${l}</button>`).join('')}</div></div></div>
    <div class="deck" data-deck>
      <ul class="deck__cards" data-cards>${REELS.map(([n, c, l], i) => `<li data-cat="${c}"><button class="reel" type="button" data-zoom="${img(n)}" data-label="${esc(l)}"><img src="${img(n)}" alt="${esc(l)} content by Socials by Scarlet" loading="${i < 5 ? 'eager' : 'lazy'}"><span class="reel__ui"><span class="reel__play">${I.play}</span><span class="reel__lbl">${esc(l)}</span><span class="reel__bar"><i></i></span></span></button></li>`).join('')}</ul>
      <div class="deck__nav"><button class="round" type="button" data-prev aria-label="Previous reel">${I.arrowL}</button><p class="deck__count" data-count aria-live="polite"></p><button class="round" type="button" data-next aria-label="Next reel">${I.arrow}</button></div>
    </div>
    <ul class="details">${DETAILS.map((n, i) => `<li class="reveal" style="--d:${i * 0.05}s"><img src="${img(n)}" alt="" loading="lazy"></li>`).join('')}</ul>
    <p class="rl__more"><a class="link" href="${ig}" target="_blank" rel="noopener">${I.ig}All reels on Instagram @${site.instagram}</a></p>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="Reel">
  <figure class="lb-phone"><img alt="" data-lb-img><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Previous">${I.arrowL}</button>
  <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Next">${I.arrow}</button>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Close">${I.close}</button>
</dialog>`;

const SAMPLE = [
  ['Bride · Wedding', 'Sample review: Scarlet’s real testimonials from her Instagram highlight go here. Short, warm and specific works best.'],
  ['Mum · Christening', 'Sample review: a second real testimonial, for example about the christening reel and how it felt to watch it back.'],
  ['Brand · Launch', 'Sample review: a brand client on how the content performed on their socials after the launch.'],
];
const reviews = `<section class="section rv" id="reviews" aria-labelledby="rv-h">
  <div class="wrap">
    <div class="head"><p class="eyebrow">Testimonials</p><h2 class="title" id="rv-h">Kind words from <em>happy clients.</em></h2></div>
    <ul class="quotes">${SAMPLE.map(([w, t], i) => `<li class="quote reveal" style="--d:${i * 0.08}s"><span class="quote__ex">Placeholder</span>${I.quote}<p>${t}</p><p class="quote__who">${w}</p></li>`).join('')}</ul>
    <p class="rv__note">These are placeholders. Scarlet’s real testimonials from her “Testimonials” highlight will be shown here.</p>
  </div>
</section>`;

const meet = `<section class="section meet" id="meet" aria-labelledby="mt-h"><div class="wrap meet__grid">
  <figure class="meet__img reveal"><img src="${img('meet')}" alt="Scarlet with her phone and gimbal" loading="lazy"></figure>
  <div class="reveal"><p class="eyebrow">Meet Scarlet</p><h2 class="title" id="mt-h">Why hire a <em>content creator?</em></h2>
    <p class="lead">Your photographer captures the portraits. Scarlet captures everything in between: the laughs, the nerves, the details and the moments your guests post about. Content that feels like being there again.</p>
    <ul class="facts"><li><b>245+</b><span>posts of real events</span></li><li><b>iPhone 18 Pro Max</b><span>&amp; Canon G7x</span></li><li><b>Sydney</b><span>&amp; surrounds</span></li></ul>
    <p class="meet__team">${I.star}The team is growing: Scarlet trains her own crew of event content creators.</p></div>
</div></section>`;

const book = `<section class="section bk" id="book" aria-labelledby="bk-h">
  <div class="wrap bk__grid">
    <div class="bk__side"><p class="eyebrow">Availability &amp; booking</p><h2 class="title" id="bk-h">Is your date <em>still free?</em></h2>
      <p class="lead">Pick a date. If it is free, add your details and your booking request is ready to send. No back-and-forth in the DMs.</p>
      <div class="cal" data-cal>
        <div class="cal__head"><button type="button" class="round" data-cal-prev aria-label="Previous month">${I.arrowL}</button><p class="cal__m" data-cal-title aria-live="polite"></p><button type="button" class="round" data-cal-next aria-label="Next month">${I.arrow}</button></div>
        <div class="cal__dow" aria-hidden="true">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="cal__grid" data-cal-grid role="group" aria-label="Choose a date"></div>
        <p class="cal__legend"><span class="lg"></span>Free <span class="lg lg--busy"></span>Booked <span class="lg lg--x"></span>Christmas sessions <span class="lg lg--pick"></span>Your date</p>
        <p class="cal__status" data-cal-status aria-live="polite">No date selected yet.</p>
        <p class="cal__ex">Example calendar: booked dates are placeholders until connected to Scarlet’s real calendar.</p>
      </div></div>
    <form class="form" data-form="book" data-wa="${site.whatsapp}" data-ig="${site.instagram}" novalidate>
      <label class="field"><span class="field__lbl">Package</span><select name="pkg">${PACKAGES.map((p) => `<option value="${p.id}">${p.name}${p.price ? ` · $${p.price}` : ''}</option>`).join('')}</select></label>
      <div class="field"><span class="field__lbl">Date</span><p class="picked-date" data-picked-date>Pick a date in the calendar.</p><input type="hidden" name="date"></div>
      <fieldset class="field" data-xmas hidden><legend>Session time <small>(16 or 17 December, Oatlands)</small></legend><div class="slots" data-slots></div></fieldset>
      <div class="field-row" data-event><label class="field"><span class="field__lbl">Start time</span><input type="time" name="start" step="900"></label>
        <label class="field"><span class="field__lbl">Hours of coverage</span><select name="hours">${['1', '2', '3', '4', '5', '6', '8', 'Full day'].map((h, i) => `<option${i === 2 ? ' selected' : ''}>${h}</option>`).join('')}</select></label></div>
      <label class="field" data-event><span class="field__lbl">Venue or suburb</span><input name="venue" placeholder="e.g. Parramatta, or the venue name"></label>
      <div class="field-row"><label class="field"><span class="field__lbl">Your name</span><input name="name" autocomplete="name" required></label><label class="field"><span class="field__lbl">Phone</span><input name="phone" type="tel" autocomplete="tel" placeholder="04xx xxx xxx" required></label></div>
      <label class="field"><span class="field__lbl">Anything Scarlet should know? <small>(optional)</small></span><input name="notes" placeholder="e.g. we love candid moments, 150 guests"></label>
      <div class="summary"><span>Your booking</span><p class="summary__row"><b data-s-pkg></b><b data-s-price></b></p><p data-s-when></p></div>
      <div class="preview"><span>Message</span><p data-preview></p></div>
      <p class="error" data-error role="alert"></p>
      <button class="btn btn--wine btn--full" type="submit">${site.whatsapp ? I.wa : I.ig}<span>Send booking request</span></button>
      <p class="fine">${site.whatsapp ? 'WhatsApp opens with your request filled in.' : 'Your request is copied and Instagram opens: paste it and press send.'} Your date is locked in once Scarlet confirms.</p>
    </form>
  </div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot__in">${logo('logo--lg')}
  <p>Capturing every moment, every laugh, every detail.<br>Weddings · Events · BTS · ${site.city}</p>
  <nav aria-label="Footer"><a href="${ig}" target="_blank" rel="noopener">Instagram</a><a href="#packages">Packages</a><a href="#reels">Reels</a><a href="#book">Book</a></nav>
  <p class="foot__fine">© ${new Date().getFullYear()} ${site.name} · Concept · No cookies, no trackers.</p></div></footer>`;

const data = { pk: Object.fromEntries(PACKAGES.map((p) => [p.id, { n: p.name, p: p.price }])), busy: site.busy, xmas: XMAS };
const index = `${head(`${site.name} · Event content creator · ${site.city}`)}
<body>
${nav}
<main id="main">
${hero}
${marquee}
${packages}
${reels}
${reviews}
${meet}
${book}
</main>
${footer}
<a class="dock" data-dock href="#book">${I.cal}<span>Check availability</span></a>
<div class="toast" data-toast role="status" aria-live="polite"></div>
<script type="application/json" id="sc-data">${JSON.stringify(data)}</script>
</body>
</html>
`;

await rm('public', { recursive: true, force: true });
await mkdir('public', { recursive: true });
await cp('assets', 'public/assets', { recursive: true });
await writeFile('public/index.html', index);
await writeFile('public/404.html', `${head('Page not found')}<body><main class="lost">${logo('logo--lg')}<h1 class="title">This page <em>does not exist.</em></h1><a class="btn btn--wine" href="/"><span>Back to home</span></a></main></body></html>\n`);
await writeFile('public/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('public/ built (concept: noindex)');
