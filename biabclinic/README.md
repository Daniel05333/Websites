# BIAB Clinic: concept website

A concept site for BIAB Clinic in Hengelo, a nail stylist offering BIAB, BIAB with extensions and Russian manicure. It is a static one-page site in soft beige, dusty rose and taupe. The BIAB / CLINIC wordmark (with the small stars and line) is rebuilt in code.

```
npm install        # only needed for the tests (Playwright + axe)
npm run build      # builds ./public
npm test           # build + 29 browser tests (layout at 5 widths, axe, WebGL, prices, gift card, request form)
npm run images     # re-crops the photos from bron/ (Python + Pillow)
npm run preview    # writes voorbeeld/index.html: one file that opens without a server
```

`voorbeeld/biabclinic-telefoon.mp4` is a video of the site at phone width.

## How the pitch is covered

| Pitch | On the site |
|---|---|
| Soft beige with the BIAB Clinic logo | Beige, dusty rose and taupe with Cormorant and Jost. The hero is a WebGL fabric that moves with the mouse and scroll. Nail photos in arches float over it. |
| BIAB, extensions and Russian manicure explained, with the price list | Three arch cards explain what each treatment is. The price list is styled as an arch, like her highlight: €55 / €60 / €65 / €20 / €30 / €1,50, with extensions "in overleg" (by arrangement). |
| Gift cards, useful for the holidays | A 3D gift card based on her real design. Pick an amount and fill in the names, and the card flips to show them on the back. "Cadeaubon aanvragen" adds it to the request. |
| Clients book directly without a DM | Clients add treatments with + and a booking slip totals the price. They answer "what's on your nails now?" with relevant notes (no acrylic removal; mention work from another salon), then fill in date, days and part of day. New clients see the deposit rule. |

Also included: her 8 house rules and the cuticle oil.

## Before showing

- **No number in her bio ("Dm voor afspraken").** The request is copied and Instagram opens, so it still arrives as a DM for now. Add a number to `site.whatsapp` in `build.mjs` and it goes straight to WhatsApp.
- **Extension price** is not on her list, so it shows "in overleg".
- **Gift card amounts** (€25 / €55 / €65 / €100) are examples.
- **Not known:** address, opening hours, and how the deposit is paid.
- The site is set to noindex.
