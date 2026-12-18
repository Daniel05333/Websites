# Oh My Nails · concept-website

Concept voor @ohmynailsnl (Zonstraat 36, Enschede): strak zwart-wit zoals het logo, acryl/BIAB/hardgel/voetspa met prijzen, de volledige prijslijst, ervaring sinds 2014 met resultaten, en een afspraakbouwer die een kant-en-klaar WhatsApp-bericht opent.

- `npm run images`: snijdt foto's en logo uit `bron/` (Instagram-screenshots, alleen handen)
- `npm run build`: bouwt `public/` (noindex)
- `npm test`: 33 browsertests (5 breedtes, axe WCAG AA, interactie, WhatsApp-link, zonder JS, minder beweging)
- `npm run preview`: maakt `voorbeeld/index.html`, één los bestand

De 3D-effecten (woordmerk, nageltips-waaier, badge, kaarten, prijskaart, telefoon) draaien in CSS, dus ook op telefoon en zonder JavaScript. Met "minder beweging" staan ze stil.

## Nog checken
- Prijzen staan letterlijk van de prijslijst. Het nummer op de prijslijst (06 16 6 53 28 61) heeft één cijfer te veel; de site gebruikt het WhatsApp-nummer uit de bio (wa.me/31616532861).
- Openingstijden staan niet in de bron: klanten kiezen een voorkeursdag en dagdeel, Oh My Nails bevestigt de tijd in WhatsApp.
- Er is geen foto van de voetspa; de voetspa-kaart toont de handspa (handbad met sinaasappel).
