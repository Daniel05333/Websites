# Nes Wellness — conceptwebsite

Concept voor [@neswellness1](https://www.instagram.com/neswellness1/) (beauty & massage, Enschede-Zuid). Zwart en goud met het eigen NS-logo, statische site zonder frameworks of trackers.

- **Massages** — vijf tabs met de letterlijke teksten uit haar highlights, plus duur, behandelde zones (lichaamskaart), intensiteit en prijs.
- **Lash & brow** — lashlift, browlamination, wenkbrauwen en wimpers verven, met prijzen en een boekknop per behandeling.
- **Harsen** — uitleg plus zones aantikken met een live totaal.
- **Prijslijst** — haar hele prijslijst op één plek, letterlijk overgenomen. Elke regel is aan te tikken om te boeken. Bij de combideals staat hoeveel je bespaart t.o.v. los boeken (berekend uit haar eigen prijzen).
- **Boeken** — behandelingen kiezen, dag en tijd, gegevens. De afspraak staat direct vast met een NS-nummer, .ics en verplaatsen/annuleren. Herkent losse behandelingen die samen een combideal vormen en stelt de wissel voor.
- **3D** — munt met het NS-logo, lotus, kaars, prijslijstkaart en afspraakkaart bewegen in CSS, ook zonder muis of JavaScript. Met "minder beweging" staan ze stil.

## Aannames (concept)

- Openingstijden, bezette tijden en de duur van niet-massagebehandelingen zijn voorbeelden.
- Afspraken worden alleen in de browser bewaard (localStorage); een echte koppeling met een agenda volgt bij livegang.
- Geen adres (alleen Enschede-Zuid) en geen WhatsApp-nummer bekend; zonder JS verwijst de site naar Instagram-DM.
- Geen annuleringsvoorwaarden verzonnen.

## Gebruik

```
npm ci
npm run images   # beelden uit bron/ (Instagram-screenshots)
npm run build    # → public/
npm test         # build + browsertests (Playwright + axe)
npm run preview  # → voorbeeld/index.html (alles in één bestand)
```
