# BIAB BOSS nail studio · concept-website

Concept voor @biab_boss (Enschede): crème en rosegoud met het eigen BB-logo, prijslijst en kleuren op één plek, BIAB-cursus met directe aanmelding, voorwaarden op een eigen pagina en een eigen afsprakensysteem zonder DM.

## Gebruik

```
npm run build     # public/ (noindex)
npm test          # build + browsertests (Playwright + axe, 48 checks)
npm run preview   # voorbeeld/index.html: één los bestand, alles ingebed
npm run images    # foto's opnieuw uitsnijden uit bron/
```

## Wat erin zit

- **Design**: crème/rosegoud, eigen logo (uit de profielfoto) in nav, hero (draaiende 3D-munt), prijslijst, ticket en footer. In de hero staat een 3D-hand met BIAB-nagels die meedraait met de muis en van look wisselt.
- **Prijslijst & kleuren**: de prijzen staan letterlijk zoals in de highlight "Prijslijst", met een rekenhulp voor een nieuwe set (verwijderen gratis of €10). Ernaast staat een kleurenstudio waarin je kleur, vorm en french kiest. De 3D-nagels veranderen mee en met "Boek met deze look" neem je de keuze mee naar de afspraak.
- **Werk en voor & na**: een gallery met filter, en twee voor-na-paren als 3D-flipkaarten.
- **BIAB cursus**: "1-daagse cursus, builder gel training voor beginners" / "Biab Clean Manicure". Er is een 3D-certificaat dat je naam overneemt. Bij de directe aanmelding kies je voorkeursmaand en -dag en krijg je meteen een bevestiging met nummer.
- **Voorwaarden** (`#voorwaarden`): letterlijk uit de vastgezette post, op een eigen pagina met inhoudsopgave en printknop.
- **Afspraak maken** (5 stappen):
  1. Behandeling, plus de vraag of er nog product op de nagels zit.
  2. Look.
  3. Dag en tijd, met een veld voor een tijdwens.
  4. Gegevens.
  5. Bevestigen, met akkoord op de voorwaarden.

  Daarna volgen een bevestiging, een .ics-bestand, zelf afmelden tot 24 uur vooraf en een "achter de schermen"-agenda.

## Nog aan te vullen door de salon

- **Prijs gellak**: gellak staat in de bio maar niet in de prijslijst, dus de site toont "prijs volgt".
- **Kleuren**: de highlight "Colors" zat niet bij de screenshots. De kleurenstudio gebruikt nu tinten die in haar werk terugkomen.
- **Cursus**: de prijs, de data en het programma zijn onbekend. De naam van de cursist uit de certificaat-story is bewust niet gebruikt.
- **Agenda**: de bezette tijden zijn een voorbeeld. Echte openingstijden, de duur per behandeling en het adres (nu alleen "Enschede") moeten nog worden ingevuld.
- **Live zetten**: e-mailbevestiging en annuleringslink vragen een kleine backend of een boekingsdienst. In deze demo blijft alles in de browser.
- **Voorwaarden**: de tekst is letterlijk overgenomen, alleen "het afspraak" is verbeterd naar "de afspraak".
