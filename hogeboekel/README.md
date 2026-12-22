# HogeBoekel Events · concept-website

Concept voor @hogeboekel (Enschede): zwart en goud met het HB-logo, 3 zalen en de buitenlocatie met foto's en capaciteit, de New Years Party 2027 met online reserveren, en beschikbaarheid per zaal met directe aanvraag van een datum of bezichtiging.

- `npm run images`: snijdt foto's en logo uit `bron/` (Instagram-screenshots)
- `npm run build`: bouwt `public/` (noindex)
- `npm test`: 38 browsertests (layout op 5 breedtes, axe WCAG AA, interactie, zonder JS, minder beweging)
- `npm run preview`: maakt `voorbeeld/index.html`, één los bestand

## Nog in te vullen / te checken
- **Capaciteit** staat niet in de bron: `cap: null` toont "capaciteit volgt". Vul per zaal in `build.mjs` in.
- **Welke foto bij welke zaal** is ingeschat uit highlights en sfeer (Zaal II en III zijn zeker via de stories, Zaal I is de witte zaal met kroonluchters).
- **Beschikbaarheid** is voorbeelddata; aanvragen en reserveringen blijven in de browser (localStorage). Live: agenda-koppeling, e-mail en betaallink.
- **New Years**: gegevens van de flyer (31.12.26 20:30, €65 p.p., menu, line-up). De rol van "Amaran" staat niet duidelijk op de flyer.
- Bezichtigingen ma t/m do en tijdsloten zijn een voorstel.
- Niet gebruikt: foto's met herkenbare bruidsparen/gasten en de flyer met artiestenfoto's.
