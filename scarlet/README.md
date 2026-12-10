# Socials by Scarlet: concept website

A concept website for [@socialsbyscarlet](https://www.instagram.com/socialsbyscarlet/), a content creator for events in Sydney. Burgundy and cream, with her own "Socials ✦ by Scarlet" branding.

- **Hero:** a CSS 3D iPhone on a gimbal that films reels and makes a full turn as you scroll.
- **Packages:** Weddings, Christenings, Events & brands, and Christmas Mini Reel Sessions ($250, 16–17 Dec, Oatlands). "Choose this" fills in the booking form.
- **Reels:** a 3D deck of 16 reels with filters (weddings, events, brands), swiping, and a full-screen phone lightbox.
- **Reviews:** three placeholder testimonials, clearly marked as placeholders. They are to be replaced with Scarlet's real "Testimonials" highlight.
- **Meet Scarlet:** her photo, her gear, and a line about her growing team.
- **Booking:** a calendar showing free, booked and Christmas days. Christmas days have 20-minute time slots. The form builds the booking message; without a WhatsApp number it copies the message and opens the Instagram DM.

## Usage

```
npm install
npm run build     # public/
npm test          # Playwright + axe (34 tests)
npm run preview   # voorbeeld/index.html (single file)
```

## Before going live

- Replace the example data in `build.mjs`:
  - booked dates (`busy`)
  - taken Christmas slots (`XMAS.taken`)
  - real testimonials
- Add prices for the other packages, if Scarlet wants to show them.
- Add a WhatsApp number (`site.whatsapp`) so requests open directly in WhatsApp.
- Remove `noindex` from the build once the site is approved.
