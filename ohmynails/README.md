# Oh My Nails · concept-website

Concept voor @ohmynailsnl (Zonstraat 36, Enschede): strak zwart-wit zoals het logo, acryl/BIAB/hardgel/voetspa met prijzen, de volledige prijslijst, ervaring sinds 2014 met resultaten, en een eigen online boeksysteem: behandeling + extra's kiezen, vrije dag en tijd zien, gegevens invullen en direct een bevestiging met afspraaknummer (OMN-…) en agenda-bestand. WhatsApp blijft alleen als extra contactlink.

- `npm run images`: snijdt foto's en logo uit `bron/` (Instagram-screenshots, alleen handen)
- `npm run build`: bouwt `public/` (noindex)
- `npm test`: 38 browsertests (5 breedtes, axe WCAG AA, boeken: dagen, vrije tijden, duur/totaal, bevestiging, .ics, annuleren, zonder JS, minder beweging)
- `npm run preview`: maakt `voorbeeld/index.html`, één los bestand

De 3D-effecten (woordmerk, nageltips-waaier, badge, kaarten, prijskaart, telefoon) draaien in CSS, dus ook op telefoon en zonder JavaScript. Met "minder beweging" staan ze stil.

## Nog checken
- Prijzen staan letterlijk van de prijslijst. Het nummer op de prijslijst (06 16 6 53 28 61) heeft één cijfer te veel; de site gebruikt het WhatsApp-nummer uit de bio (wa.me/31616532861).
- Openingstijden en behandelduur staan niet in de bron en zijn aangenomen (di/wo/vr 9–18, do 9–21, za 9–17, zo/ma dicht); over te nemen uit haar boeking.app.
- Bezette tijden zijn voorbeelddata plus boekingen in deze browser (localStorage). Live vraagt dit om een backend met e-mailbevestiging, of koppeling aan haar bestaande boekingssysteem.
- Er is geen foto van de voetspa; de voetspa-kaart toont de handspa (handbad met sinaasappel).
