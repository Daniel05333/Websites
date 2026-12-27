# SY Cakes: concept website

Concept website for SY Cakes (Sadey Yildiz) in Hengelo: custom cakes, cupcakes, cookies and cake sets. A static one-page site in chic white and gold, using the SY Cakes logo (taken from her own story).

```
npm install        # only for the tests (Playwright + axe)
npm run build      # builds ./public
npm test           # build + 28 browser tests (layout at 5 widths, axe, 3D box, categories, inspiration, request form)
npm run images     # re-crops the photos and the logo from bron/ (Python + Pillow)
npm run preview    # writes voorbeeld/index.html: a single file that opens without a server
```

`voorbeeld/sy-cakes-telefoon.mp4` is a video of the site at phone width.

## How the pitch is covered

| Pitch | On the site |
|---|---|
| Chic white with gold and her logo | White, cream and a gold gradient with Cormorant and Jost, plus the SY Cakes logo. The 3D hero is a white cake box with a gold ribbon and the logo on the lid. As you scroll the lid opens and a cake rises out of the box, with gold sparkles. |
| Her creations by category | Tabs for Mooiste werk (12), Taarten (25), Cupcakes (5), Cookies & sweets (2) and Cake sets (4), with an enlarged view. |
| Her best work instead of 2,400 posts | "Mooiste werk" is a curated selection. In the enlarged view, "Zoiets wil ik" adds that creation to the order request as inspiration. |
| A direct order request with date, theme and number of people | The form asks for type, pickup date and time, number of people (or number of pieces for cupcakes and cookies), occasion, theme and colours, text on the cake, allergies, name and phone, plus confirmation of the terms. It warns when the date is less than 2 weeks away. |

Also included: the 6 general terms and the pickup rules from the "Bestelling" highlight, and a four-step process.

## Before showing

- **No WhatsApp number.** Her bio says "Info via DM", so for now the request is copied and Instagram opens: the request is complete, but it still arrives as a DM. Put a number in `site.whatsapp` in `build.mjs` and it goes straight to WhatsApp.
- **Left out:** cakes with children's names on them, cakes with licensed characters (Disney, Mario, Stitch, Brawl Stars, a football player), and the cake with alcohol.
- **Few cupcake and cookie photos.** The cupcake photos are cropped from the boxes in the cake-set posts, so they are small. Better photos from the Cupcakes and Cookies highlights would help.
- **Unknown:** prices, flavours and fillings, opening and pickup times, the exact pickup address, the minimum notice for ordering, and the content of the "Reviews" highlight.
- Permission to use the photos, and a domain. The site is set to noindex.
