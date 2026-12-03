# MISA Decorations: concept website

This is a concept site for MISA Decorations in Enschede: balloon decoration, themed events, baby showers and rentals. It is a static one-page site in calm cream, taupe and white, with the MISA / DECORATIONS logo rebuilt as text.

```
npm install        # only for the tests (Playwright + axe)
npm run build      # builds ./public
npm test           # build + 27 browser tests (layout at 5 widths, axe, WebGL, occasions, rentals, request)
npm run images     # re-crops the photos from bron/ (Python + Pillow)
npm run preview    # writes voorbeeld/index.html: one file that opens without a server
```

`voorbeeld/misa-telefoon.mp4` is a video of the site at phone width.

## How the pitch is covered

| Pitch | On the site |
|---|---|
| Calm cream with the MISA logo | Cream, taupe and white with Cormorant and Jost. The 3D hero is WebGL: a cluster of cream and white pearl balloons, like in her story. The balloons float, follow the mouse and rise as you scroll. |
| Work per occasion | Tabs for Birthdays (6), Baby showers (4), Theme events (5) and Christening, communion & love (7), with an enlarged view and a "Dit wil ik ook" button. |
| Rental items in a row, with photos | 8 items from "For Rent" and the posts: white pillars, cream pleated pillars, flower arrangements, arches & backdrops, a round balloon arch, light-up numbers, teddy bears and table decoration. Tap + to add an item to the request. |
| A request with date and theme, without a DM first | The form asks for occasion, full decoration / rent only / both, rental items, date, guests, theme and colours, location, text on the arch, name and phone. The request is complete and ends with "Is deze datum nog vrij?". |

## Before showing

- **No number in the bio ("Dm voor informatie").** For now the request is copied and Instagram opens, so it still arrives as a DM. Put a number in `site.whatsapp` in `build.mjs` and it goes straight to WhatsApp.
- **Rental prices and terms** are unknown, so they show "op aanvraag". The steps assume she sets up and collects the items herself. Please check.
- **Left out:** Winnie the Pooh and Stitch (licensed characters), the storefront of another business, and the branded champagne bottle in the story. A few boards still show first names.
- The site is set to noindex.
