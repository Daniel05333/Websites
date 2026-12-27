# Beauté by Eliza: concept website + training page

A concept site for Beauté by Eliza in Rotterdam-Zuid, a certified lash and make-up artist. It is a static site in cream and black, with her BEAUTÉ / *by Eliza* wordmark recreated as text. It has two pages: `index.html` (the website) and `training.html` (the make-up training page).

```
npm install        # only needed for the tests (Playwright + axe)
npm run build      # builds ./public (index + training)
npm test           # build + 38 browser tests (both pages at 5 widths, axe, lash animation, booking, training sign-up)
npm run images     # re-crops the photos from bron/ (Python + Pillow)
npm run preview    # writes voorbeeld/index.html + voorbeeld/training.html (one file each, linked to each other)
```

`voorbeeld/beautebyeliza-telefoon.mp4` is a video of both pages at phone width. `voorbeeld/beautebyeliza.zip` contains both HTML files. Keep them in the same folder so the links between them work.

## How the pitch is covered

| Pitch | On the site |
|---|---|
| Cream and black with her Beauté logo | Cream, sand and black in Cormorant and Jost, with the logo recreated as text. The 3D hero is drawn on canvas: an eyelid with 64 lashes in perspective. As you scroll, the lashes curl up into a lash lift and a gold sparkle appears. The view follows the mouse. |
| Make-up, lash lifts and lash treatments with prices | Two groups (Lashlift & lashes, Make-up) with a short description, duration and a + button for each treatment. A before/after slider uses her own lash lift photo. A gallery shows 16 photos, with a filter for make-up and lash lift. |
| Separate page for make-up trainings, with direct sign-up | `training.html` offers a self make-up workshop and a 1-on-1 pro training, plus the steps and a sign-up form (training, experience level, preferred date, learning goal). The website links to it from the menu and from a promo block. |
| Clients book directly without a DM first | Clients add treatments with + and the booking slip lists them. Make-up adds an occasion field. They then pick a date and time and agree to the deposit and rules from her highlight. |

## Before showing

- **No prices.** Her Instagram does not show any, so every treatment says "prijs volgt" (price to follow). Fill in `MENU` in `build.mjs` and the prices appear.
- **Treatments and trainings are examples.** The structure is mine. Content, duration, price and dates must come from her ("Makeup Training" highlight).
- **No number in her bio ("Appointments via DM Only").** For now the request is copied and Instagram opens. Set `site.whatsapp` and it goes straight to WhatsApp.
- **Left out:** the workshop vlog from another account, the photo of a student with a certificate, text posts and a blurry photo.
- The site is set to noindex.
