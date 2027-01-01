# Athena Nails · concept-website

Concept voor **@athenanails.arnhem**, een luxury nail studio aan de Rijnkade 34 in Arnhem. De stijl is luxe en klassiek: marmer, goud en een Griekse zuilen-entree, passend bij de naam Athena.

- **Behandelingen**: Russische manicure en hard gel (BIAB) met uitleg, de vier art-levels, en een galerij met filters uit haar eigen feed.
- **Current rates**: de prijslijst letterlijk zoals in haar highlight, plus een calculator die add-ons en charms meetelt.
- **Hygiëne & werkwijze**: de foto van haar sterilisatieproces, een time-lapse still, de werkwijze in zes stappen en de gels die ze gebruikt.
- **Before & after**: een schuifvergelijking uit de highlight “Clients”.
- **Booking policy**: letterlijk in NL en EN.
- **Salonized-agenda**: de agenda laadt pas op de pagina als iemand erop klikt, met een link als terugval. Het adres staat op één plek (`SALONIZED` in `build.mjs`).

Alle 3D-effecten (draaiende zuilen, het medaillon, zwevende nageltips, kantelende kaarten) zijn CSS-animaties. Ze lopen dus ook op een telefoon, zonder muis. Met “minder beweging” aan staan ze stil.

```
npm ci
npm run images   # crops uit bron/ (alleen handen, nagels, instrumenten en producten)
npm run build    # public/ (noindex, robots Disallow)
npm test         # 38 browsertests incl. axe
npm run preview  # voorbeeld/index.html, alles in één bestand
```

## Voor livegang
- Vervang `SALONIZED` door de boekingslink uit haar eigen Salonized-instellingen (Instellingen → Online boeken → widget), zodat het de juiste agenda is.
- Controleer of de uitleg bij de Russische manicure en BIAB past bij hoe zij werkt.
- Haal `noindex` en `Disallow` weg.
