# Eleven Eleven by Hannah: concept website

Concept site for Eleven Eleven by Hannah van der Weide in Borculo: nails (BIAB, fibergel, gellak, nail art, toenails), Korean lash lift, eyebrows and brow lamination. A static one-page site in cream and gold, with her logo rebuilt in code: ELEVEN plus a mirrored ELEVEN inside a gold ring.

```
npm install        # only needed for the tests (Playwright + axe)
npm run build      # builds ./public
npm test           # build + 29 browser tests (layout at 5 widths, axe, clock, prices, calendar, request form)
npm run images     # re-crops the photos from bron/ (Python + Pillow)
npm run preview    # writes voorbeeld/index.html: one file that opens without a server
```

`voorbeeld/eleveneleven-telefoon.mp4` is a video of the site at phone width.

## How the pitch is covered

| Pitch | On the site |
|---|---|
| Cream and gold with her Eleven Eleven logo | Cream and gold in Cormorant and Jost. The 3D hero is a gold clock with her logo on the face. Scrolling turns the hands to **11:11**, gold stars appear, and the headline reads "Make a wish, it's 11:11". |
| Nails, lash lift and brows with prices | Tabs for Hands, Toes, Brows and Lash lift. Every price is taken from her "Prices" highlight, including nail art, extensions, combo deals and tint. |
| Calendar and extra opening days, such as for Christmas | A banner announces the "Extra openingsdag voor kerst" (Friday 18 December). The calendar marks that day in gold, and clicking a day shows the free times. |
| Clients book directly without a DM first | Clients add treatments with + and pick a free time from the calendar. The booking slip shows the total, the day and the time. The request is ready complete, and the cancellation terms are confirmed. |

Also included: her cancellation terms (48 h free, 50% within 48 h, 100% within 24 h or no-show, she always sends a confirmation) and the products Dadi'Oil and Seal & Protect with prices.

## Before showing

- **Calendar is demo data.** The free times are made up as an example. Showing her real availability needs a link to her actual calendar (for example Salonized or Google Calendar).
- **No number in her bio** ("Boek jouw afspraak via DM"). For now the request is copied and Instagram opens. With `site.whatsapp` set in `build.mjs` it goes straight to WhatsApp.
- **Toes price list:** in her highlight, Babyboom €60 sits on the toes list without a label. I left it off the toes list. Please confirm.
- **Working days** in the demo are Mon–Thu and Sat (`workDays`). Please confirm.
- **Left out:** the selfie and the portrait, text posts, and other brands' product images (only their text is used).
- The site is set to noindex.
