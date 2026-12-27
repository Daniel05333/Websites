# by macy: concept website for bymacy.nl

Concept site for by macy, an advanced nail artist and manicurist in Enschede. It is a static one-page site in soft cream, sand and blush, using her own "by macy.nl" logo (taken from her vev page).

```
npm install        # only needed for the tests (Playwright + axe)
npm run build      # builds ./public
npm test           # build + 29 browser tests (layout at 5 widths, axe, WebGL, prices, booking slip, filters, reviews)
npm run images     # re-cuts the photos and logo from bron/ (Python + Pillow)
npm run preview    # writes voorbeeld/index.html: one file that opens without a server
```

`voorbeeld/bymacy-telefoon.mp4` is a video of the site at phone width.

## How the pitch is covered

| Pitch | On the site |
|---|---|
| Soft cream with her logo | Cream, sand and blush, set in Cormorant and Jost. The 3D hero is WebGL: cream silk that ripples around the mouse and moves as you scroll, in the curtains-and-fabric style of her feed. Nail photos in arches float over it. |
| Really on bymacy.nl | A complete site with a canonical URL, title and structured data (`NailSalon`) for bymacy.nl, instead of only a vev link in her bio. |
| BIAB, pedicure, info and reviews in one place | Tabs for BIAB, Manicure, Pedicure and Verwijderen, each with the prices and durations from vev (including "geen medische pedicure"). 24 photos filtered by BIAB & manicure, French, nail art and pedicure. Her rules from the "info" highlight and the holiday tip. Four vev reviews in a 3D stack, with 18 thumbs up. |
| Clients book directly without a DM | Clients add treatments with "+" and the booking slip adds up price and time (for example BIAB + French = €60, 1½ hours). French or nail art without BIAB gets a warning. The button then opens her vev calendar to pick a free time. |

## Before showing

- **The booking itself still goes through vev.** The site helps clients pick the right treatment, then sends them to her vev calendar, where they choose the treatment again and pick a time. That is booking without a DM, but on vev's page. If vev offers a widget or embed code, the calendar can sit directly on the site.
- **bymacy.nl:** check whether the domain is free or already hers. The site is set to noindex until it goes live.
- **Left out:** posts showing other brands (YSL, Dior, Celine, Gucci, Chanel, LV), the giveaway, drinks, and the "The best cure is a manicure" sign (that looks like a mockup, not a real salon front). The text is used as the heading.
- **Not known:** address and opening hours (vev only shows "Opens at 6:00 PM").
- The first screenshot sent was from a different account (Reinhof Kitchen) and was not used.
