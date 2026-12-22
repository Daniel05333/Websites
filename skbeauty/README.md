# SK Beauty Studio: conceptwebsite

Concept voor **SK Beauty Studio** van Seyma Köse (@skbeautystudiox), Natural Beauty Specialist in Enschede, Haaksbergen en Gronau.
Crème en goud met haar eigen SK-logo, 3D-effecten die in CSS lopen (ook op telefoon, zonder muis) en direct online boeken.

## Wat zit erin
- **Hero**: 3D gouden SK-munt die omdraait, zwevende aftercare-flesjes en een kaartje, met zijdeglans op de achtergrond.
- **Over mij**: haar tekst uit de highlight, letterlijk overgenomen.
- **Behandelingen & prijzen**: Make-up, Korean Lash Lift + Tint, Brow Lamination, Brow Styling en Full Face Waxing, elk met prijs, duur en een knop "Boek".
- **Resultaten**: foto's van Instagram (alleen close-ups), met filter per behandeling.
- **Reviews**: drie kaarten die duidelijk als *Voorbeeld* gemarkeerd zijn, plus een link naar Instagram.
- **Nazorg**: de twee after care-kaarten letterlijk, met een timer die laat zien tot wanneer de 24-uursregels gelden.
- **Boeken**: behandeling, locatie, dag en tijd en gegevens. Je krijgt een bevestiging met SK-nummer, een .ics-bestand, verplaatsen en annuleren, en de nazorgtips voor de gekozen behandeling. Onder "Kijkje achter de schermen" staat de inbox.

## Aannames (aanpassen in `build.mjs`)
- `ITEMS`: **voorbeeldprijzen en -duur**; die staan niet op Instagram.
- `HOURS`: **voorbeeld-openingstijden**.
- `REVIEWS`: plaatshouders; vervang ze door echte reviews uit de highlight "Reviews".
- `PLACES`: alleen voor Enschede is een straat bekend (Tubbergenbrink).
- Boekingen worden in deze demo in de browser opgeslagen; voor live gebruik is een backend of agenda-koppeling nodig.

## Gebruik
```
npm ci
npm run images   # crops uit bron/ (python3 + Pillow)
npm run build    # -> public/
npm test         # 43 browsertests incl. axe
npm run preview  # -> voorbeeld/index.html (alles inline)
```
