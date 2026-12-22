# The Brow Booth · concept-website voor thebrowbooth.nl

Concept-site voor [@thebrowbooth.nl](https://www.instagram.com/thebrowbooth.nl/), Certified Brow Artist in Enschede.

- `npm run build`: maakt `public/` als concept (`noindex`).
- `LIVE=1 npm run build`: maakt `public/` klaar voor livegang op thebrowbooth.nl (indexeerbaar, robots.txt met sitemap).
- `npm test`: draait 34 browsertests (layout 320–1440px, axe WCAG AA, interactie, domeinbestanden, zonder JS, minder beweging).
- `npm run preview`: maakt `voorbeeld/index.html`, één bestand dat je zo kunt openen.

## Wat erin zit
- **Hero:** zachtroze satijn dat meebeweegt (WebGL; als dat niet werkt, verschijnt een satijnfoto). Daaroverheen een brow-mapping-schets die tijdens het scrollen haar drie services laat zien:
  - Shaping: de meetlijnen en de vorm.
  - Tint: de haartjes kleuren in.
  - Henna: de huid kleurt mee.
- **Highlights:** de ronde highlights Services, My work, Reviews en Contact us, net als op haar Instagram.
- **Services:** de teksten, behandelduur en resultaatduur uit haar SERVICES-highlight, met een balk per resultaatduur. Met "Boek …" zet je de behandeling direct in de afspraak.
- **My work:** 20 foto's uit het grid in een 3D-ring. Je kunt slepen of de knoppen gebruiken, en een foto groot openen (lightbox).
- **Reviews:** drie berichten uit de REVIEWS-highlight, zonder namen.
- **Boeken:** behandeling, dag en tijd kiezen, en je bericht zien voordat je het verstuurt. Versturen gaat via WhatsApp (+31 6 36 39 48 79) of Instagram.
- **Contact:** adres met een link om de route te plannen, telefoon en DM.

## Eigen domein: thebrowbooth.nl
- **Status:** op 14 december 2026 gaf DNS voor thebrowbooth.nl nog geen registratie terug. Het domein lijkt dus vrij, maar check dat bij een registrar.
- **Al ingesteld in de build:**
  - `CNAME` voor GitHub Pages.
  - Canonical en Open Graph-tags.
  - `sitemap.xml`.
  - Schema.org BeautySalon met adres en telefoon, voor Google Maps en lokale zoekresultaten.
- **Livezetten:**
  1. Registreer het domein.
  2. Bouw met `LIVE=1 npm run build`.
  3. Zet `public/` op een host (bijv. GitHub Pages, Netlify of Cloudflare Pages).
  4. Wijs de DNS naar die host.

## Nog invullen / let op
- **Agenda is een voorbeeld:** openingsdagen, tijden en bezette tijden (`site.closed`, `site.slots`, `site.full` in `build.mjs`) zijn verzonnen. Koppel ze aan de echte agenda.
- **Geen prijzen:** die staan niet in de highlights.
- **WhatsApp:** het nummer uit de bio wordt gebruikt. Controleer of het een WhatsApp-nummer is.
- **Weggelaten:** de "BLOCK HIM"-tekstpost en tekstoverlays op foto's.
