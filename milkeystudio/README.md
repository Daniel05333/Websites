# Milkey Studio: conceptwebsite

Concept voor **Milkey Studio** by Sonja (@milkeystudio_), nagelsalon in Enschede: "Nagels, hand spa & een matcha erbij 🤍".
Roze huisstijl met haar eigen logo, crème en bruin, 3D-effecten die in CSS lopen (ook op telefoon, zonder muis) en direct online plannen.

## Wat zit erin
- **Hero**: MILKEY in 3D-letters, de salon in een boog, en een draaiende 3D strawberry-matcha-beker (16 panelen) met het Milkey-logo als sticker.
- **Behandelingen met uitleg**: Buildergel + Russian manicure, + verlenging, Halal Hand Spa, Luxury Hand Spa, Russian en Japanese manicure, French, removal, Red light therapie, Fake Blow Out en Milkey Mini Spa. Teksten letterlijk uit de highlight "Services".
- **Prijslijst en drink menu**: als de papieren kaarten uit haar stories, met plan-knop per behandeling.
- **December Deal**: New Set €55 → €45 en Halal Hand Spa €40 → €35, alleen zichtbaar en geldig t/m 31 december 2026.
- **Policies**: alle zeven onderdelen letterlijk, in tabs, met de belangrijkste regels als chips erboven.
- **Plannen**: behandeling + extra's (hand spa en french alleen bij buildergel), drankje (met melkkeuze of slagroom), dag en tijd, eerste-afspraakvraag, akkoord op de policies. De bevestiging bevat een MK-nummer, .ics, betaling contant, garantie-einddatum en tips. Annuleren of wijzigen binnen 24 uur toont eerst de 50%-regel.

## Aannames (aanpassen in `build.mjs`)
- `HOURS` en de duur per behandeling zijn **voorbeelden**.
- Het exacte adres staat niet op Instagram (salon aan huis); de bevestiging verwijst naar de e-mail.
- Boekingen worden in deze demo in de browser opgeslagen; voor live gebruik is een backend of agenda-koppeling nodig.

## Gebruik
```
npm ci
npm run images   # crops uit bron/ (python3 + Pillow)
npm run build    # -> public/
npm test         # 46 browsertests incl. axe
npm run preview  # -> voorbeeld/index.html (alles inline)
```
