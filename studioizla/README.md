# Studio Izla · concept-website

Concept voor @studioizla (nagelstudio in Hengelo, Ov., certified in Builder Gel). Wijnrood, roze en zacht grijs-blush zoals het SI-logo en de highlights; de 4 behandelingen met uitleg en de prijslijst letterlijk uit de highlight "Pricelist"; alle 7 huisregels letterlijk op één plek; en direct online een afspraak plannen, zonder eerst te DM'en.

- `npm run build`: bouwt `public/` (noindex, robots Disallow)
- `npm test`: 36 browsertests (5 breedtes, axe WCAG AA, prijslijst, huisregels, plannen: prijs en duur, vaste plekken, akkoord huisregels, bevestiging, .ics, annuleren kosteloos en binnen 24 uur 50%, zonder JS, minder beweging)
- `npm run preview`: één los bestand in `voorbeeld/index.html`
- `npm run images`: snijdt de foto's uit `bron/`

3D: draaiend SI-logo met dikte, een waaier nageltips naar haar nail-art-swatches, zwevende behandelkaarten, de prijslijst als boog (zoals haar highlight), een kantelende afspraakkaart en draaiende huisregel-iconen. Alles in CSS, ook zonder JS en op telefoon.

## Aannames (in te vullen door Studio Izla)
- Openingstijden staan niet in de bron. Voorbeeld: ma, di, do, vr 17:30; za 9:30 en 13:30; wo en zo dicht. Eén klant per plek.
- Behandelduur (± 2 uur, met extra 2,5 uur, oude set eraf +30 min) is een aanname binnen de 1,5 tot 3,5 uur uit de huisregels.
- "Natural nail treatment" is uitgelegd als builder gel op de eigen nagel (zij is certified in Builder Gel en noemt BIAB in de huisregels).
- Adres staat niet in de bio: alleen Hengelo (Ov.).
- Bezette plekken zijn voorbeelddata plus afspraken in deze browser. Live is een backend met e-mailbevestiging nodig.
- De GTA-afbeeldingen uit het grid zijn niet gebruikt.
