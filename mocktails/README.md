# Mocktails & treats · concept-website

Concept-site voor [@mocktails.treats](https://www.instagram.com/mocktails.treats/): mocktail- en sweets tafels, cakes, cupcakes en verhuur.

- `npm run build` bouwt `public/` (statisch, geen libraries, geen cookies; `noindex`).
- `npm test` draait 34 browsertests (layout 320–1440px, axe WCAG AA, interactie, zonder JS, minder beweging).
- `npm run preview` maakt `voorbeeld/index.html`, één bestand dat je zo kunt openen.

## Wat erin zit
- **Hero:** een 3D coupe-glas dat zich vult met een bordeaux mocktail terwijl je scrolt. Er vallen frambozen in en daarna proost het met een tweede glas.
- **Aanbod:** mocktailtafel, sweets tafel, cakes & cupcakes en verhuur. Elk item kun je met één tik in de aanvraag zetten.
- **Prijzenlijsten:** prijzen uit de highlight "Prijzenlijsten".
  - Cupcakes: 12–72 stuks, met speciale vulling als optie.
  - Taarten: 2–6 lagen, met eetbaar papier en marmelade als opties.
  - De vanaf-prijs rekent mee terwijl je kiest. Bij de taart groeit een 3D-doorsnede mee.
- **Verhuur:** buffet verhogers, witte sokkels, backdrop en bloemstandaards. Wat je aanvinkt gaat mee in de aanvraag.
- **Setups per gelegenheid:** een 3D-carrousel met lightbox, per gelegenheid gefilterd (bruiloft & henna, verjaardag, geboorte & babyshower, umrah & feestdagen, mocktail bar).
- **Aanvraag:** kies een datum in de kalender (geboekte data zijn doorgestreept) en vul de gegevens in.
  - Je ziet je bericht en de vanaf-prijs al voordat je verstuurt.
  - Versturen gaat per e-mail (mocktailstreats@outlook.com, alles al ingevuld) of via Instagram (bericht gekopieerd, chat opent).

## Nog invullen / let op
- **Voorbeelddata:** `site.busy` in `build.mjs` zijn voorbeelden. Koppel ze aan de echte agenda.
- **WhatsApp:** de wa.me-link in de bio was afgekapt. Zet het nummer in `site.whatsapp`; daarna verstuurt de knop via WhatsApp in plaats van Instagram.
- **Prijzen op maat:** voor mocktail- en sweets tafels en verhuur staan geen prijzen in de highlights. Deze staan daarom als "op maat" of "op aanvraag".
- **Logo:** het logo is als vector nagetekend van de profielfoto (coupe-glas met takje).
- **Weggelaten:** foto's met namen van klanten, parfum- en merkfoto's, een post met TikTok-watermerk en de prijsafbeeldingen zelf.
