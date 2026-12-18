# mycookies.nl · concept-website

Concept voor @mycookies.nl (homemade cookies, verzending door heel Nederland). Crème en chocoladebruin zoals het logo; alle 7 smaken met uitleg en prijs; uitleg over bakdag en verzending; en een eigen bestelsysteem: box vullen, bakdag kiezen, adres invullen en direct een bevestiging met bestelnummer (MC-…), zonder eerst te DM'en.

- `npm run build`: bouwt `public/` (noindex, robots Disallow)
- `npm test`: 36 browsertests (5 breedtes, axe WCAG AA, bestellen: minimum, prijzen, gratis verzending, bakdagen en deadline, postcode, bevestiging, bakplanning, zonder JS, minder beweging)
- `npm run preview`: één los bestand in `voorbeeld/index.html`
- `npm run images`: snijdt de foto's uit `bron/`

3D: draaiende cookie met dikte, cookies in een baan, draaiend stickerlogo, wiebelende cookies, zwevende polaroids, draaiende verzenddoos en een open doos die zich vult. Alles in CSS (ook zonder JS en op telefoon); met een muis kantel je extra.

## Aannames (in te vullen door mycookies.nl)
- Prijs (€3,50 per cookie), verzendkosten (€6,95), gratis vanaf 12 en minimaal 4 staan niet in de screenshots: voorbeeld. Echte prijzen staan waarschijnlijk in de highlight "Prijs & Info".
- Bakdag donderdag, bestellen tot dinsdag 23:59, bezorging de dag erna: voorbeeld.
- Uitleg per cookie beschrijft wat op de foto's te zien is; smaaknamen komen van het bord in de highlight "Cookies".
- Bestellingen worden in deze demo in de browser bewaard. Live is een backend met iDEAL en e-mailbevestiging nodig.
- De AI-illustratie met persoon uit het grid is niet gebruikt.
