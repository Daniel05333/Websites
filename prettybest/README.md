# Pretty Best Beauty: concept website

A concept site for Pretty Best Beauty in Haaksbergen: nail stylist, all-round beautician and hairdresser, working from home. It is a static one-page site in chic black and white with silver, using the AG logo (cut from her profile picture).

```
npm install        # only needed for the tests (Playwright + axe)
npm run build      # builds ./public
npm test           # build + 28 browser tests (layout at 5 widths, axe, WebGL, prices, client stop, request)
npm run images     # re-cuts the photos and logo from bron/ (Python + Pillow)
npm run preview    # writes voorbeeld/index.html: one file that opens without a server
```

`voorbeeld/prettybest-telefoon.mp4` is a video of the site at phone width.

## How the pitch is covered

| Pitch | On the site |
|---|---|
| Chic black and white with the AG logo | Black, white and silver, set in Cormorant and Jost. The 3D hero is WebGL silver-and-black satin that ripples around the mouse: the same cloth she photographs her nails on. Nail and brow photos float over it. |
| Nails, beauty and hair, each with its price list | Tabs for Nails (hands, extras, pedicure), Beauty (brows, lashes, waxing) and Hair. All prices come from her Prijslijst highlight. Hair prices are not available yet, so they show "op aanvraag". |
| House rules and info in one place | Her 6 house rules, plus the facts: home based, first floor, Haaksbergen, payment by Tikkie or cash. |
| New clients book directly, without a DM first | Clients tap + on treatments and a slip adds up the total. They pick a start date, preferred days and one of her fixed times (11.00, 13.00, 16.00, 18.45), and confirm the house rules. The request is then complete and ready to send. |

**Client stop:** her pinned post says she has a client stop until the end of the year. The site shows this in a banner. Clients who choose "Nee, ik ben nieuw" can only pick a date from 1 January (setting: `newClientsFrom` in `build.mjs`). Existing clients can book straight away.

## Before showing

- **No number in her bio ("Afspraak via dm").** The request is copied and Instagram opens, so for now it still arrives as a DM. Add her number to `site.whatsapp` and the request goes straight to WhatsApp.
- **Hair:** no price list was available, so knippen, kleuren and stylen are examples marked "op aanvraag".
- **Pedicure:** her price list says "Design moeilijk / French +€5,00", while the hands list has separate prices (+€7,50 and +€5,00). Both are shown exactly as listed.
- **Left out:** the text posts and the photo with people (KvK). The address is not shown because she works from home.
- The site is set to noindex.
