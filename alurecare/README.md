# Aluré care: conceptwebsite

Concept voor **Aluré care** (@alurecare.nl), facials en personalized skin treatments in Enschede. "Your skin. Your moment. Your confidence."
Licht en rustig: ivoor, zand en taupe, met het eigen logo en een letterpress-woordmerk zoals in haar ABOUT-story. De 3D-effecten lopen in CSS, dus ook op een telefoon zonder muis.

## Wat zit erin
- **Hero**: ALURÉ in reliëf, een 3D-druppelflesje met het logo als etiket, een munt die draait tussen "Book now" en "10% off", en de bubbels uit haar story.
- **Wat je kunt verwachten**: de facial in 7 stappen met een "± 50 minuten"-klok die er langs loopt, plus "It's not just a facial" en "A facial is also…".
- **Tools**: de Reclar met de vier functies uit de highlight TOOLS (letterlijk).
- **Resultaten**: een schuifje tussen tijdens en na de facial. Het zijn close-ups van alleen de huid, zonder gezicht. Verder de vier resultaten en "Also for him".
- **Over**: de ABOUT-tekst letterlijk, op een papieren kaart in reliëf.
- **Huidtips** uit de stories: Feed your skin, consistency en de winterhuid.
- **Plannen**: huidtype en wensen, dag en tijd, gegevens (eerste facial, voor hem, allergieën). De bevestiging bevat een AL-nummer, .ics, de prijs met 10% en wat er is doorgegeven. Afspraken zijn te wijzigen en te annuleren, en er is een inbox-voorbeeld.

## Aannames (aanpassen in `build.mjs`)
- `HOURS`, de prijs (`FACIAL.p` = €65) en het slot van 1 uur zijn **voorbeelden**.
- `PROMO`: 10% uit de BOOKINGS-story. Er is geen einddatum bekend (`end: null`). Vul een datum in, dan stopt de actie vanzelf.
- De volgorde van de stappen is opgebouwd uit haar stories en captions. Laat haar die even nalopen.
- Het adres staat niet op Instagram. Boekingen worden in deze demo in de browser opgeslagen.

## Gebruik
```
npm ci
npm run images   # crops uit bron/ (python3 + Pillow)
npm run build    # -> public/
npm test         # 43 browsertests incl. axe
npm run preview  # -> voorbeeld/index.html (alles inline)
```
