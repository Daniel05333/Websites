# ONTÉ Clinics — conceptwebsite

Concept voor [@onte.clinics](https://www.instagram.com/onte.clinics/), nagelstudio in Almere (BIAB, cosmetische manicure en pedicure, geen verlenging). Rustig beige en crème met het ONTÉ-woordmerk. Statische site zonder frameworks of trackers.

- **Behandelingen op een rij** — drie kaarten (cosmetische manicure, BIAB, pedicure) met foto, de behandelingen met prijs, en een 3D-opbouw per behandeling (Russian manicure → BIAB → gel kleur). De lagen zijn samengevat uit haar eigen omschrijvingen.
- **Prijslijst** — haar prijslijst letterlijk, als stucwerkkaart met zonlicht. Elke regel zet de behandeling klaar in het WhatsApp-bericht.
- **Resultaten** — 24 foto's van haar Instagram, met filters (de filterlabels zijn mijn indeling). Een foto kan als inspiratie mee in het bericht.
- **Afspraak via WhatsApp** — behandeling, extra's, tot drie voorkeursdagen en dagdeel, naam en opmerking. De site bouwt het bericht en opent `wa.me/31687153019` met de tekst klaar; ONTÉ bevestigt de tijd in WhatsApp. Er wordt niets opgeslagen.
- **3D** — boog met foto, zwevend ONTÉ-bordje, draaiende nagelchips, BIAB-flesje, prijskaart, galerij en telefoon bewegen in CSS, ook zonder muis of JavaScript. Met "minder beweging" staan ze stil.

## Aannames (concept)

- Geen openingstijden of agenda bekend: klanten geven een voorkeur, ONTÉ kiest de tijd.
- Prijs van extra's alleen "vanaf €5" (zoals op haar lijst), de site rekent geen totaal voor extra's.

## Gebruik

```
npm ci
npm run images   # beelden uit bron/ (Instagram-screenshots)
npm run build    # → public/
npm test         # build + browsertests (Playwright + axe)
npm run preview  # → voorbeeld/index.html (alles in één bestand)
```
