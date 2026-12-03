# Mina Nina Design: concept website

Concept website for Mina Nina Design in Enschede: decorations for weddings, communions, christenings and events, plus personalised items shipped worldwide. It is a static one-page site in soft beige, sage and white. The script logo ("Mina" with a leaf branch, "NINA DESIGN" below) has been rebuilt as text and SVG.

```
npm install        # only needed for the tests (Playwright + axe)
npm run build      # builds ./public
npm test           # build + 28 browser tests (layout at 5 widths, axe, 3D, occasions, items, quote request)
npm run images     # re-crops the photos from bron/ (Python + Pillow)
npm run preview    # writes voorbeeld/index.html: one file that opens without a server
```

`voorbeeld/mina-nina-telefoon.mp4` is a video of the site at phone width.

## How the pitch is covered

| Pitch | On the site |
|---|---|
| Soft beige with her elegant logo | Beige, sage and white, set in Cormorant with Pinyon Script. The 3D hero is her signature stepped arch wall: the layers move apart as you scroll, with pedestals in front and a different decoration in the arch window each time. |
| Decorations by occasion | Tabs for Wedding (7), Communion (5), Christening (12) and Events (12), each with its own intro, an enlarged view and a "Quote for …" button. |
| Welcome signs and items, including shipping info | 8 items (welcome signs, champagne wall, backdrops, candles, bible, christening gowns, christening box, thank-you gifts), each marked "Verzendbaar" (shippable) or "Opbouw op locatie" (set up on site). A shipping section has a rotating 3D globe and a parcel that flies out of Enschede. |
| Clients request a quote without a DM first | The form asks for occasion, items, delivery method (setup, shipping or both), date, guests, location or shipping address, colours and names. The request is ready to send complete. |

## Before showing

- **No WhatsApp number or e-mail address is visible.** The profile only has a "Bellen" button. For now the request is copied and Instagram opens, so it still arrives as a DM. Add her number to `site.whatsapp` in `build.mjs` and the request goes straight to WhatsApp.
- **Communion vs christening:** the photos are sorted by my own estimate, so please check them.
- **Shipping and setup:** the bio only says "worldwide shipping". Which items can be shipped, what it costs, how long it takes and the setup area are my assumptions and are worded that way.
- **Left out:** Mickey & Minnie and Tom & Jerry (licensed characters), the DJ, and backdrops or signs with photos of babies or couples. Some signs still show first names (such as Daniel & Rose). Ask for permission or replace them.
- **Not known:** prices, phone number, address. The site is set to noindex.
