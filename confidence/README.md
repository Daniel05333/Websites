# The Confidence: concept website

A concept site for The Confidence, a blonde specialist working from a home salon in Hengelo. It is a static one-page site in black and white with warm blonde accents, using her own illustration logo.

```
npm install        # only needed for the tests (Playwright + axe)
npm run build      # builds ./public
npm test           # build + 29 browser tests (layout at 5 widths, axe, WebGL, before/after, filters, Christmas calendar, request form)
npm run images     # re-crops the photos and logo from bron/ (Python + Pillow)
npm run preview    # writes voorbeeld/index.html: one file that opens without a server
```

`voorbeeld/confidence-telefoon.mp4` is a video of the site at phone width.

## How the pitch is covered

| Pitch | On the site |
|---|---|
| Black and white with her illustration logo | Black, white and warm blonde, with the illustration logo in the hero, nav, request form and footer. The WebGL hero shows flowing strands of hair. As you scroll they change colour from espresso to icy blonde, like a colour correction, with a slider showing "Espresso → Ice blonde". |
| Balayage, highlights and colour corrections with before and after | Six services, each with a short explanation. There are three before/after sliders, and a gallery of 20 looks filtered by blonde, balayage, highlights, and colour & brunette. |
| Her rules and Christmas availability in one place | Six rules from her highlights, including the €20 deposit for lateness. A banner and a calendar mark the Christmas days, and clicking a day shows its free times. |
| Clients book directly without a DM first | Clients choose the service, their current hair, the tone they want and a time. The form gives honest advice where it fits (for example: black to blonde often takes more than one session). The request is complete and ready to send. |

## Before showing

- **No real before photos yet.** The sliders show placeholders on the "voor" (before) side. Ask her for before/after pairs.
- **Christmas dates are an example.** Copy the real dates and times from her 🎄 highlight into `site.xmas` in `build.mjs`.
- **Prices** are not on her Instagram, so none are shown.
- **No number in her bio ("Afspraken via DM").** The request is copied and Instagram opens. Set `site.whatsapp` and it goes straight to WhatsApp instead.
- **Left out:** photos with faces, the photo in front of another salon's shop window, the photo with a cartoon on the TV, and the tagged photo by another photographer.
- The site is set to noindex.
