# Vesna Beauty Institute · concept-website

Concept voor @vesna.beautyinstitute (lash extensions, Enschede). Statische site zonder bibliotheken.

- **Hero:** het VESNA-logo in reliëf op papier (WebGL). De belichting volgt je muis en draait mee als je scrolt.
- **Prijzen:** zes sets uit de highlight "Prices", met een schakelaar tussen nieuwe set en bijvullen (tot 3 weken). Bij de prijzen staat een 3D-lash-studio die elke set als eigen wimperstijl op het oog tekent.
- **Werk:** een 3D-ring die draait als je scrolt, plus een raster van 16 foto's met lightbox.
- **Enschede:** "elke 3 weken", met voorbeelddata en het aantal vrije plekken.
- **Afsprakenbeleid:** vijf regels uit haar post.
- **Afspraak:** set, nieuw of bijvullen, datum, tijd (bezette tijden uitgeschakeld) en een 3D-kaartje met de prijs. Zonder telefoonnummer wordt de aanvraag gekopieerd en opent Instagram. Vul `site.whatsapp` in, dan gaat hij direct naar WhatsApp.

**Nog aanvullen:** de echte Enschede-data en tijden (`site.dates`, `site.slots`, `site.taken`) en haar WhatsApp-nummer.

**Weggelaten:**
- de "Models wanted"-post
- foto's met het watermerk van @softglamstudios
- tekstposts
- de prijs-post "v.a. €45"; deze wijkt af van de prijslijst

Commando's: `npm run images`, `npm run build`, `npm test` (35 tests: layout op 5 breedtes, axe, interactie, zonder JS, minder beweging), `npm run preview` (los bestand in `voorbeeld/`).
