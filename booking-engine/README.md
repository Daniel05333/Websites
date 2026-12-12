# Booking Engine

A reusable, multi-tenant online booking system for appointment businesses (barbers, salons, clinics, consultants, instructors) and rentals (cars, scooters, bikes, equipment, holiday homes). One deployment serves many client businesses. Each business has its own isolated data, dashboard, branding and embeddable widget.

**Stack:** Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL (raw SQL via `pg`) · Resend (email) · Stripe / Mollie (payments) · Vitest + Playwright.

---

## What it does

**Customer flow:** service → team member / unit (or "no preference") → date (month calendar with availability) → live time slots → details → review → confirm → confirmation screen and email. Rentals use a pickup/return date range with a live price quote, or hourly start times.

**Availability engine** ([`src/lib/availability`](src/lib/availability)): a pure, time-zone- and DST-safe engine. It handles:
- weekly hours with several periods per day (breaks)
- holidays and special hours
- per-person working hours, days off and vacations
- blocked periods
- service duration and buffers before/after
- minimum notice and maximum days ahead
- slot interval
- max simultaneous bookings for the whole business
- rental minimum/maximum periods and pickup/return times

The same engine runs in the public API and again **inside the booking transaction**. The browser's view of availability is never trusted.

**No double bookings:** the guarantee lives in the database itself.
- A PostgreSQL `EXCLUDE USING gist` constraint makes overlapping active bookings (buffers included) of one team member or unit impossible.
- Booking writes are also serialised per business with an advisory lock.
- A test races 12 requests for one slot: exactly 1 wins.

**Dashboard** (`/admin`):
- overview
- calendar: day, week and month views; per team member; colour-coded; working hours, closed time and blocked periods shaded; click a free slot to book it
- bookings: search, filters, create, confirm, decline, reschedule, cancel, complete, no-show, register a payment at the location, internal notes, history, emails and payments
- customers
- services and rentals
- team and resources, with personal hours, days off and blocks
- opening hours
- settings: business and branding, booking rules, notifications, payments, users and roles
- email template editor with live preview
- website widget snippets
- email log with retry
- audit log

**Emails** ([`src/lib/email`](src/lib/email)):
- Types: owner "New booking received!", customer "Your booking is confirmed!", pending/approval, cancellation, reschedule, reminder, employee notification, payment received, declined request, and late payment.
- Templates are customisable per business, in English and Dutch.
- Emails are written to an outbox in the same transaction as the booking, then sent through Resend. Each send uses an idempotency key, and failures are retried with backoff.
- A message is marked **sent** only when Resend returns a message id. Failures are visible in the dashboard and can be retried.

**Payments** ([`src/lib/payments`](src/lib/payments)):
- Options: no payment, pay at the location, an online deposit, or full payment, through Stripe Checkout or Mollie.
- Payment status is stored separately from booking status.
- A booking is marked paid **only** from verified provider data:
  - Stripe webhooks are signature-checked.
  - Mollie payments are fetched back from the Mollie API.
  - In both cases the amount and currency are checked.
- Unpaid holds are released automatically. A payment that arrives after its slot was released re-claims the slot if it is still free; otherwise the owner is alerted.

**Security:**
- Tenant isolation is enforced in the database itself through composite `(business_id, id)` foreign keys, and every query is scoped by business.
- Role-based access: owner, admin and staff. Staff see only their own calendar.
- Passwords use scrypt; sessions are httpOnly cookies.
- Rate limits apply to login, booking and availability, keyed on the proxy-verified client IP.
- CSRF protection comes from the Server Actions Origin check.
- Customers' manage links are HMAC-signed.
- Provider keys are encrypted at rest with AES-256-GCM.
- Security headers: the dashboard cannot be framed; only `/embed/*` can.
- Changes are recorded in an audit log, and a honeypot catches bots.

---

## Quick start (local)

Requirements: Node 20.12+, PostgreSQL 14+ with the `btree_gist`, `citext` and `pgcrypto` extensions (included in standard Postgres, Neon, Supabase, RDS).

```bash
cd booking-engine
npm install
cp .env.example .env.local        # then fill in the values (see below)
npm run db:migrate
npm run db:seed                   # optional demo data
npm run dev
```

- Booking pages: http://localhost:3000/b/demo-barbers (appointments) and http://localhost:3000/b/demo-rentals (rentals)
- Dashboard: http://localhost:3000/admin/login. Owner: `owner@demo.test` / `demo-password-123`. Staff: `sam@demo.test` / `demo-password-123` (seed data only).

With `EMAIL_PROVIDER=log`, emails are rendered and printed to the server console and marked **Logged (dev)**, never "sent".

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `APP_URL` | yes | Public base URL, used in emails, payment redirects and webhooks (e.g. `https://bookings.example.com`) |
| `APP_ENCRYPTION_KEY` | yes | 32 random bytes, base64 (`openssl rand -base64 32`). Encrypts payment keys and signs manage links. Never change it after go-live. |
| `RESEND_API_KEY` | for email | API key from resend.com |
| `EMAIL_FROM` | for email | Sender on a domain verified in Resend, e.g. `Bookings <bookings@yourdomain.com>`. Each business's name is used as the display name. |
| `EMAIL_PROVIDER` | no | `resend` (default) or `log` for development |
| `CRON_SECRET` | yes in production | Protects `/api/cron/dispatch` |
| `TRUSTED_PROXY_HOPS` | no | Number of proxies that append to `X-Forwarded-For` (default `1`: Vercel, nginx, Caddy). Set `0` if the app is reached directly. |

Secrets live only on the server. Nothing in the browser bundle, the widget or the embed codes contains a key.

### Background job

`/api/cron/dispatch` sends due emails (reminders, retries) and releases expired payment holds. Call it every 5 minutes with `Authorization: Bearer $CRON_SECRET`.
- `vercel.json` already schedules it on Vercel.
- Elsewhere, use any cron: `curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://bookings.example.com/api/cron/dispatch`.

Confirmation emails do not wait for the cron: they are sent right after the booking commits.

---

## Adding a client business

```bash
npm run business:create -- --slug acme-salon --name "Acme Salon" --owner-email jane@acme.com \
  --owner-name "Jane" --timezone Europe/Amsterdam --locale nl-NL --currency EUR
```

This prints a one-time temporary password. The owner then signs in at `/admin`. From there they:
1. add services
2. add team members or rental units
3. set opening hours
4. set notifications
5. optionally set up payments
6. copy the widget code

The business starts with Mon–Fri 09:00–17:00. A user can belong to several businesses and switch between them in the sidebar.

## Embedding on a website

All options are on the dashboard's **Website widget** page with ready-to-copy code and a live preview. They use only the business's public slug.

```html
<!-- inline, auto-height -->
<script src="https://bookings.example.com/widget.js" data-business-id="acme-salon" async></script>

<!-- floating "Book now" button that opens a popup -->
<script src="https://bookings.example.com/widget.js" data-business-id="acme-salon" data-mode="button" data-label="Book now" async></script>

<!-- your own buttons/links -->
<script src="https://bookings.example.com/widget.js" data-business-id="acme-salon" data-mode="modal" async></script>
<a href="#" data-booking-open="acme-salon" data-service="SERVICE_ID">Book</a>
```

- **Styling options:** `data-primary`, `data-secondary`, `data-radius`, `data-font`, `data-layout="full"`, `data-service`, `data-target="#el"`.
- **JavaScript API:** `BookingEngine.open({ business, service })`, `BookingEngine.close()`, `BookingEngine.mount(el, opts)`.
- **React / Next.js:** copy [`integrations/react/BookingWidget.tsx`](integrations/react/BookingWidget.tsx) and use `<BookingWidget baseUrl="https://bookings.example.com" businessId="acme-salon" />`, optionally with `mode="button"`.
- **Direct link:** `https://bookings.example.com/b/acme-salon`.

## Payments setup (per business)

In **Settings → Payments** (owners only):

**Stripe**
1. Enter the secret key and webhook signing secret.
2. In the Stripe dashboard, add a webhook endpoint `https://bookings.example.com/api/webhooks/stripe/<business-id>` (the exact URL is shown on the settings page).
3. Subscribe it to these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`.

**Mollie**
- Enter the API key. The webhook URL is passed with each payment automatically.

Then choose **deposit** or **full payment**. Bookings that require payment hold their slot for the configured number of minutes, and the customer is sent to the provider's checkout.

## Deploying

Vercel plus a managed Postgres (Neon, Supabase) works out of the box:
1. Set the root directory to `booking-engine`.
2. Add the environment variables above.
3. Run `npm run db:migrate` once against the production database (and after each update).

On any other Node host: `npm run build && npm start` behind HTTPS, plus a cron for `/api/cron/dispatch`. Migrations are idempotent and run inside an advisory lock.

## Tests

```bash
npm run typecheck
npm test                 # unit + integration (needs Postgres; uses TEST_DATABASE_URL or a local booking_test DB, which it truncates)
npm run test:e2e         # browser tests against a running, freshly seeded app (BASE_URL, default http://localhost:3000)
```

The e2e suite needs Playwright with Chromium (`npm i -D playwright && npx playwright install chromium`). It creates several bookings from one IP, so reseed between runs, or you will hit the booking rate limit of 15 per 10 minutes per IP.

**Covered scenarios:**
- available slots and closed days
- breaks, buffers, notice, max-advance, DST and special hours
- concurrent double-booking attempts, for appointments and rentals
- cancelling frees the slot; rescheduling; admin booking
- emails, including honest failure when the provider is missing and retries
- payments: verified only, amount mismatch, late payment, hold expiry, deposit; Stripe signatures
- tenant isolation and role access
- mobile booking and the embedded widget (inline and modal)
- security headers and protected cron/webhooks

## Project layout

```
db/migrations/          SQL schema (constraints, exclusion constraint, composite tenant FKs)
scripts/                migrate, seed, create-business, reset-db (local)
src/lib/availability/   pure availability engine + DB loader
src/lib/bookings/       booking service (create / cancel / reschedule / confirm / …), all transactional
src/lib/email/          templates, rendering, outbox + Resend dispatch
src/lib/payments/       Stripe / Mollie clients, verified payment application
src/lib/auth/           sessions, roles
src/app/api/            public API, manage links, webhooks, cron
src/app/b|embed|m/      booking page, embeddable page, customer manage page
src/app/admin/          dashboard (Server Components + Server Actions)
public/widget.js        embed loader
integrations/react/     drop-in React component
tests/                  Vitest integration tests, tests/e2e Playwright suite
```
