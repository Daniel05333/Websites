# bbnails.nl: concept-website

Concept-website voor [@bbnails.nl](https://www.instagram.com/bbnails.nl/), Natural Nail Treatment en BIAB-salon in Enschede. Beige en goud, met haar eigen illustratie-logo.

- **Hero:** tien 3D-nageltips (canvas) zweven in een ring en vallen tijdens het scrollen als press-on set op een kaartje.
- **Prijslijst** uit de highlight "Prices SEPT 26":
  - BIAB €50, BIAB + Gellac €55, French tip €60
  - Removal €20, of €25 als de set niet door haar is gezet
  - Nail Art €1 per nagel
  - "Kies" zet de behandeling direct in de boeking.
- **BIAB Press-On Nails** uit de highlight "PRESS ON NAILS":
  - haar 4 stappen en het advies "manicure aanbevolen"
  - een configurator (vorm, kleur, lengte) met een live voorbeeld van de set
  - "Bestel & plan je pasafspraak" zet de set in de boeking
- **Werk:** 24 foto's met filters (French, Naturel, Kleur, Nail art) en een lightbox.
- **Over:** de illustratie en de foto uit "Human behind the account".
- **Boeken:**
  - kalender met tijden
  - removal, en nail art met een teller
  - live totaalbedrag
  - Zonder WhatsApp-nummer wordt de boeking gekopieerd en opent de Instagram-DM.

## Gebruik

```
npm install
npm run build     # public/
npm test          # Playwright + axe (33 tests)
npm run preview   # voorbeeld/index.html (één bestand)
```

## Voor livegang

- Vervang de voorbeeldagenda in `build.mjs`: gesloten dagen, volgeboekte data en tijden (`site.closed`, `site.full`, `site.slots`). De bezette tijden worden nu als voorbeeld berekend in `assets/js/app.js`.
- Vul de prijs van de press-ons in zodra die bekend is (nu "op aanvraag").
- Voeg een WhatsApp-nummer toe (`site.whatsapp`) om direct via WhatsApp te boeken.
- Haal `noindex` weg na akkoord.
