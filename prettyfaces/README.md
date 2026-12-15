# Pretty Faces · concept-website

Concept voor **Pretty Faces lashes & brows** in Hengelo. Instagram: [@prettyfaces.nl](https://www.instagram.com/prettyfaces.nl/).
Statische site zonder libraries. Kleuren zwart en zacht beige. Het logo is haar eigen ronde logo, met de tekst nagebouwd ("Pretty" in script, FACES, LASHES & BROWS).

## Wat erin zit
- **Hero:** een oog in 3D-lijnwerk, zoals in haar logo. Tijdens het scrollen wisselt de set: Classic → Hybrid/whispy → Volume → Lashlift, met de vanaf-prijs per stijl.
- **Acties:** een vaste plek voor acties. Nu staat de Beauty Date (Holiday edition, 2 personen deal, tot €21 voordeel) erin. Een nieuwe actie is één regel in `ACTIES` in `build.mjs`. Met `until` verdwijnt een actie vanzelf na die datum.
- **Prijzen (tabs), alles uit haar PRICES-highlight:**
  - Extensions: rekenhulp voor set × moment (nieuwe set of bijvullen na 2/3/4 weken; langer dan 4 weken = nieuwe set). Daaronder een tabel en de extra's.
  - Lashlift.
  - Wenkbrauwen.
  - Combi: een bouwer voor lashlift + brows.
- **Werk:** 17 foto's uit haar grid in een 3D-coverflow, met een filter Lashes/Brows.
- **Reviews:** 9 reviews uit de REVIEW-highlight, met initialen en datum zoals zij ze plaatst.
- **Salonbeleid:** alle 7 punten uit de POLICY-highlight.
- **Boeken:**
  - Kalender met voorbeeldagenda.
  - Kies behandeling, set en moment.
  - Optioneel: Beauty Date met naam en behandeling van je date, en het melden van allergieën.
  - Akkoord met het salonbeleid is verplicht.
  - Versturen: het bericht wordt gekopieerd en de Instagram-chat met @prettyfaces.nl opent. Er is geen telefoonnummer bekend, dus geen WhatsApp.

## Nog na te vragen
- Voorwaarden Beauty Date: welke behandelingen doen mee, hoe het voordeel wordt berekend en tot wanneer de actie loopt.
- De pricelist zegt dat combibehandelingen voordeliger zijn, maar met de losse prijzen (lashlift €40 + brows) komen ze op hetzelfde bedrag uit. Die claim staat daarom niet op de site.
- Adres in Hengelo, openingstijden, echte agenda, en eventueel een WhatsApp-nummer.
- In de pricelist staat www.prettyfaces.lashbar; de Instagram-naam is prettyfaces.nl. Welk domein wordt het?

`npm run build`, `npm test` (36 browsertests incl. WCAG AA), `npm run preview` (alles in één `voorbeeld/index.html`).
