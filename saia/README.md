# SAIA beauty · concept-website met eigen boekingssysteem

Concept voor @saia__beauty: zand, crème en goud met een 3D-SAiA-wordmark, alle behandelingen uitgelegd,
een aparte Academy-pagina (`#academy`) met aanmelding, en een eigen boekingssysteem in 4 stappen zonder DM.

- `npm run build` → `public/` · `npm test` → 46 browsertests (layout 320–1440px, axe WCAG AA, boeken, academy, zonder JS, minder beweging)
- `npm run preview` → `voorbeeld/index.html` (één bestand, alles ingebed) · `npm run images` → foto's uit `bron/`

## Nog in te vullen / te checken
- **Prijzen en duur**: staan op Lookster en zaten niet in de screenshots. In `build.mjs` staat per behandeling `price: null`
  (toont "prijs volgt"). Vul een getal in en de prijs staat op de kaart, in de boeking en in de bevestiging.
- **Uitleg per behandeling** is algemene uitleg; de PDRN-voordelen komen uit SAIA's eigen post. Laten nalezen.
- **Academy**: 3-daagse Brow Artist opleiding, certificaat Basisopleiding Brow Specialist, cursusboek en "fully booked dit jaar"
  komen uit de bron. Programma, investering en cursusdata ontbreken nog; voorkeursmaanden 2027 zijn een voorbeeld.
- **Boekingssysteem**: in dit concept draait alles in de browser (agenda en bezette tijden zijn voorbeeld, boekingen in localStorage).
  Live: koppelen aan een agenda-backend met bevestigingsmail, eventueel aanbetaling (mag volgens het salonbeleid).
- Adres, openingstijden en reviews ontbreken in de bron en staan er daarom niet op. De klantstory met naam is bewust niet gebruikt.
