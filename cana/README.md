# Cana.Moments · concept-website

Concept voor @cana.moments: decor, photobooth, dopen, verjaardagen en boutique catering. Gebouwd in hun eigen zwart-wit met het CANA-logo en de tagline "From water to wine, from moments to memories".

## Gebruik

```
npm run build     # public/ (noindex)
npm test          # build + browsertests (Playwright + axe, 35 checks)
npm run preview   # voorbeeld/index.html: één los bestand, alles ingebed
npm run images    # foto's opnieuw uitsnijden uit bron/
```

## Wat erin zit

- **Hero**: CANA in 3D-reliëf met lichtglans, gelaagde 3D-bogen zoals hun backdrops, en gouden glinstering.
- **Styling per gelegenheid**: Doop, Verjaardag, Baby & babyshower en Love & feest. Elk heeft eigen foto's, een lijst "Vaak gekozen" en een knop die de gelegenheid alvast invult in de aanvraag.
- **Photobooth**: een 3D-photobooth met live startscherm (naam en gelegenheid), een strip en een LED-rand in een kleur naar keuze.
- **Verhuur & prijzen**: 17 items in 5 categorieën, waaronder bogen, ballonnen, welkomstborden, LED-spiegel, seating chart, photobooth, tafelstyling en catering. Elk item heeft een prijsplek en een eenheid, en kan met één klik op de aanvraag.
- **Datum & aanvraag**: een kalender die per dag toont of hij vrij, in optie of volgeboekt is, met een statuspaneel. Typen in het datumveld werkt ook. In het formulier staan gelegenheid, gasten, locatie, verhuur, kleurwens en tekst voor de borden. Na het versturen krijg je een aanvraagnummer, staat de datum 48 uur in optie en verschijnt de aanvraag in een "achter de schermen"-inbox.

## Nog aan te vullen

- **Prijzen**: alle prijzen staan nu als "prijs volgt" (`price: null` in build.mjs), want er stonden geen prijzen in de bron.
- **Seating charts**: zaten niet letterlijk in hun werk. Dit item is toegevoegd op basis van de ezel met bord in de buitenfoto en hun welkomstborden.
- **Babyshower en verloving**: Cana.Moments moet bevestigen dat ze dit aanbieden. Henna is weggelaten omdat het niet in hun account voorkomt.
- **Beschikbaarheid**: de kalender gebruikt voorbeelddata. Live is een koppeling met hun agenda nodig, plus e-mail bij een nieuwe aanvraag.
- **Bewust niet gebruikt**: foto's met de naam van een kind (taart en welkomstspiegel), losse kerkinterieurs en reposts of fotostrips met gezichten.
