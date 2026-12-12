-- Universal booking engine: initial schema.
-- Every tenant-owned table carries business_id. Composite foreign keys
-- (business_id, id) make it impossible at the database level to attach a
-- booking of business A to a service, resource or customer of business B.

CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ───────────────────────── Tenants & users ─────────────────────────

CREATE TABLE businesses (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  name          text NOT NULL CHECK (length(name) BETWEEN 1 AND 200),
  timezone      text NOT NULL DEFAULT 'Europe/Amsterdam',
  currency      char(3) NOT NULL DEFAULT 'EUR',
  locale        text NOT NULL DEFAULT 'nl-NL',
  email         citext,
  phone         text,
  address       text,
  logo_url      text,
  -- Branding: primaryColor, secondaryColor, radius, font, buttonStyle
  branding      jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Origins allowed to embed the widget in an iframe ('*' = everyone)
  embed_origins text[] NOT NULL DEFAULT ARRAY['*'],
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          citext NOT NULL UNIQUE,
  name           text NOT NULL,
  password_hash  text NOT NULL,
  is_platform_admin boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TYPE member_role AS ENUM ('owner', 'admin', 'staff');

CREATE TABLE sessions (
  token_hash   bytea PRIMARY KEY,           -- sha256 of the cookie token
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  business_id  uuid REFERENCES businesses(id) ON DELETE SET NULL, -- active business
  expires_at   timestamptz NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  ip           text,
  user_agent   text
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

-- ───────────────────────── Settings ─────────────────────────

CREATE TYPE payment_mode AS ENUM ('none', 'pay_at_location', 'deposit', 'full');
CREATE TYPE payment_provider AS ENUM ('none', 'stripe', 'mollie');

CREATE TABLE booking_settings (
  business_id              uuid PRIMARY KEY REFERENCES businesses(id) ON DELETE CASCADE,
  slot_interval_minutes    int  NOT NULL DEFAULT 15  CHECK (slot_interval_minutes BETWEEN 5 AND 1440),
  min_notice_minutes       int  NOT NULL DEFAULT 60  CHECK (min_notice_minutes >= 0),
  max_advance_days         int  NOT NULL DEFAULT 60  CHECK (max_advance_days BETWEEN 1 AND 730),
  max_simultaneous         int           CHECK (max_simultaneous IS NULL OR max_simultaneous >= 1),
  require_approval         boolean NOT NULL DEFAULT false,
  allow_customer_cancel    boolean NOT NULL DEFAULT true,
  cancel_cutoff_hours      int  NOT NULL DEFAULT 24  CHECK (cancel_cutoff_hours >= 0),
  cancellation_policy      text NOT NULL DEFAULT '',
  payment_mode             payment_mode NOT NULL DEFAULT 'pay_at_location',
  payment_provider         payment_provider NOT NULL DEFAULT 'none',
  deposit_percent          int  NOT NULL DEFAULT 25  CHECK (deposit_percent BETWEEN 1 AND 100),
  payment_hold_minutes     int  NOT NULL DEFAULT 20  CHECK (payment_hold_minutes BETWEEN 5 AND 1440),
  -- notification preferences
  notify_owner_email       citext,               -- falls back to businesses.email
  notify_owner             boolean NOT NULL DEFAULT true,
  notify_employee          boolean NOT NULL DEFAULT true,
  send_customer_confirmation boolean NOT NULL DEFAULT true,
  reminder_hours_before    int           CHECK (reminder_hours_before IS NULL OR reminder_hours_before BETWEEN 1 AND 336),
  email_sender_name        text,
  email_reply_to           citext,
  updated_at               timestamptz NOT NULL DEFAULT now()
);

-- Encrypted per-business secrets (payment provider keys). AES-256-GCM, key in env.
CREATE TABLE business_secrets (
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name         text NOT NULL,          -- e.g. stripe_secret_key, stripe_webhook_secret, mollie_api_key
  ciphertext   text NOT NULL,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (business_id, name)
);

-- ───────────────────────── Resources (employees + rental units) ─────────────────────────

CREATE TYPE resource_kind AS ENUM ('employee', 'asset');

CREATE TABLE resources (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  kind         resource_kind NOT NULL,
  name         text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  email        citext,
  description  text NOT NULL DEFAULT '',
  color        text NOT NULL DEFAULT '#6366f1',
  image_url    text,
  -- when false, the resource inherits the business opening hours
  custom_hours boolean NOT NULL DEFAULT false,
  active       boolean NOT NULL DEFAULT true,
  sort_order   int NOT NULL DEFAULT 0,
  deleted_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, id)
);
CREATE INDEX resources_business_idx ON resources(business_id) WHERE deleted_at IS NULL;

CREATE TABLE memberships (
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  role         member_role NOT NULL,
  resource_id  uuid,             -- staff members map to their employee resource
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, business_id),
  FOREIGN KEY (business_id, resource_id) REFERENCES resources(business_id, id)
);

-- ───────────────────────── Services / rental products ─────────────────────────

CREATE TYPE service_kind AS ENUM ('appointment', 'rental');
CREATE TYPE rental_unit AS ENUM ('hour', 'day');

CREATE TABLE services (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id        uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  kind               service_kind NOT NULL DEFAULT 'appointment',
  name               text NOT NULL CHECK (length(name) BETWEEN 1 AND 160),
  description        text NOT NULL DEFAULT '',
  image_url          text,
  category           text,
  -- appointment
  duration_minutes   int CHECK (duration_minutes IS NULL OR duration_minutes BETWEEN 5 AND 1440),
  price_cents        int NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  buffer_before_minutes int NOT NULL DEFAULT 0 CHECK (buffer_before_minutes BETWEEN 0 AND 240),
  buffer_after_minutes  int NOT NULL DEFAULT 0 CHECK (buffer_after_minutes BETWEEN 0 AND 240),
  -- rental
  rental_unit        rental_unit,
  price_per_hour_cents int CHECK (price_per_hour_cents IS NULL OR price_per_hour_cents >= 0),
  price_per_day_cents  int CHECK (price_per_day_cents IS NULL OR price_per_day_cents >= 0),
  price_per_week_cents int CHECK (price_per_week_cents IS NULL OR price_per_week_cents >= 0),
  deposit_cents      int NOT NULL DEFAULT 0 CHECK (deposit_cents >= 0),
  min_units          int NOT NULL DEFAULT 1 CHECK (min_units >= 1),
  max_units          int CHECK (max_units IS NULL OR max_units >= 1),
  pickup_time        time,
  return_time        time,
  -- whether the customer may pick a specific employee/unit
  allow_resource_choice boolean NOT NULL DEFAULT true,
  active             boolean NOT NULL DEFAULT true,
  sort_order         int NOT NULL DEFAULT 0,
  deleted_at         timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, id),
  CHECK (kind <> 'appointment' OR duration_minutes IS NOT NULL),
  CHECK (kind <> 'rental' OR rental_unit IS NOT NULL),
  CHECK (max_units IS NULL OR max_units >= min_units)
);
CREATE INDEX services_business_idx ON services(business_id) WHERE deleted_at IS NULL;

CREATE TABLE service_resources (
  business_id  uuid NOT NULL,
  service_id   uuid NOT NULL,
  resource_id  uuid NOT NULL,
  PRIMARY KEY (service_id, resource_id),
  FOREIGN KEY (business_id, service_id)  REFERENCES services(business_id, id) ON DELETE CASCADE,
  FOREIGN KEY (business_id, resource_id) REFERENCES resources(business_id, id) ON DELETE CASCADE
);
CREATE INDEX service_resources_resource_idx ON service_resources(resource_id);

-- ───────────────────────── Schedules ─────────────────────────

-- Weekly recurring hours. resource_id NULL = business opening hours.
-- Multiple rows per weekday = multiple working periods (breaks are the gaps).
CREATE TABLE working_hours (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  resource_id  uuid,
  weekday      smallint NOT NULL CHECK (weekday BETWEEN 1 AND 7),   -- ISO: 1 = Monday
  start_time   time NOT NULL,
  end_time     time NOT NULL,
  CHECK (end_time > start_time),
  FOREIGN KEY (business_id, resource_id) REFERENCES resources(business_id, id) ON DELETE CASCADE
);
CREATE INDEX working_hours_lookup ON working_hours(business_id, resource_id, weekday);

-- Date-specific overrides: special opening hours or a closed day.
-- For a date with exceptions, the weekly hours of that scope are replaced.
-- A row with start_time NULL means closed all day.
CREATE TABLE schedule_exceptions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  resource_id  uuid,
  date         date NOT NULL,
  start_time   time,
  end_time     time,
  label        text NOT NULL DEFAULT '',
  CHECK ((start_time IS NULL AND end_time IS NULL) OR (start_time IS NOT NULL AND end_time > start_time)),
  FOREIGN KEY (business_id, resource_id) REFERENCES resources(business_id, id) ON DELETE CASCADE
);
CREATE INDEX schedule_exceptions_lookup ON schedule_exceptions(business_id, date);

-- Absolute blocked periods: holidays, vacations, maintenance, ad-hoc blocks.
CREATE TABLE blocked_periods (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  resource_id  uuid,          -- NULL = whole business
  starts_at    timestamptz NOT NULL,
  ends_at      timestamptz NOT NULL,
  reason       text NOT NULL DEFAULT '',
  created_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  FOREIGN KEY (business_id, resource_id) REFERENCES resources(business_id, id) ON DELETE CASCADE
);
CREATE INDEX blocked_periods_lookup ON blocked_periods USING gist (business_id, tstzrange(starts_at, ends_at));

-- ───────────────────────── Customers ─────────────────────────

CREATE TABLE customers (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  first_name   text NOT NULL,
  last_name    text NOT NULL,
  email        citext NOT NULL,
  phone        text NOT NULL DEFAULT '',
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, email),
  UNIQUE (business_id, id)
);

-- ───────────────────────── Bookings ─────────────────────────

CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'cancelled', 'rejected', 'expired', 'completed', 'no_show');
CREATE TYPE booking_payment_status AS ENUM ('not_required', 'pay_at_location', 'awaiting_payment', 'deposit_paid', 'paid', 'failed', 'refunded');

CREATE TABLE bookings (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id     uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  reference       text NOT NULL,
  service_id      uuid NOT NULL,
  resource_id     uuid NOT NULL,
  customer_id     uuid NOT NULL,
  status          booking_status NOT NULL,
  payment_status  booking_payment_status NOT NULL DEFAULT 'not_required',
  starts_at       timestamptz NOT NULL,
  ends_at         timestamptz NOT NULL,
  -- the period the resource is occupied, including buffers
  block_start     timestamptz NOT NULL,
  block_end       timestamptz NOT NULL,
  price_cents     int NOT NULL CHECK (price_cents >= 0),
  amount_due_now_cents int NOT NULL DEFAULT 0 CHECK (amount_due_now_cents >= 0),
  amount_paid_cents    int NOT NULL DEFAULT 0 CHECK (amount_paid_cents >= 0),
  currency        char(3) NOT NULL,
  rental_units    int,
  notes           text NOT NULL DEFAULT '',
  internal_notes  text NOT NULL DEFAULT '',
  source          text NOT NULL DEFAULT 'online' CHECK (source IN ('online', 'admin')),
  idempotency_key text,
  hold_expires_at timestamptz,          -- pending online payments release the slot after this
  cancelled_at    timestamptz,
  cancel_reason   text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, reference),
  UNIQUE (business_id, idempotency_key),
  UNIQUE (business_id, id),
  CHECK (ends_at > starts_at),
  CHECK (block_start <= starts_at AND block_end >= ends_at),
  FOREIGN KEY (business_id, service_id)  REFERENCES services(business_id, id),
  FOREIGN KEY (business_id, resource_id) REFERENCES resources(business_id, id),
  FOREIGN KEY (business_id, customer_id) REFERENCES customers(business_id, id),
  -- THE double-booking guarantee: two active bookings can never occupy the
  -- same resource at overlapping times, no matter how many requests race.
  CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
    resource_id WITH =,
    tstzrange(block_start, block_end, '[)') WITH &&
  ) WHERE (status IN ('pending', 'confirmed'))
);
CREATE INDEX bookings_business_time ON bookings(business_id, starts_at);
CREATE INDEX bookings_resource_time ON bookings USING gist (resource_id, tstzrange(block_start, block_end, '[)'));
CREATE INDEX bookings_customer ON bookings(customer_id);
CREATE INDEX bookings_holds ON bookings(hold_expires_at) WHERE status = 'pending' AND hold_expires_at IS NOT NULL;

-- Booking history (every state change)
CREATE TABLE booking_events (
  id           bigserial PRIMARY KEY,
  business_id  uuid NOT NULL,
  booking_id   uuid NOT NULL,
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor        text NOT NULL,   -- 'customer' | 'staff' | 'system' | 'payment'
  type         text NOT NULL,
  data         jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at   timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (business_id, booking_id) REFERENCES bookings(business_id, id) ON DELETE CASCADE
);
CREATE INDEX booking_events_booking ON booking_events(booking_id, created_at);

-- ───────────────────────── Payments ─────────────────────────

CREATE TYPE payment_record_status AS ENUM ('open', 'paid', 'failed', 'expired', 'canceled', 'refunded');

CREATE TABLE payments (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id         uuid NOT NULL,
  booking_id          uuid NOT NULL,
  provider            payment_provider NOT NULL,
  provider_payment_id text,
  kind                text NOT NULL CHECK (kind IN ('deposit', 'full')),
  amount_cents        int NOT NULL CHECK (amount_cents > 0),
  currency            char(3) NOT NULL,
  status              payment_record_status NOT NULL DEFAULT 'open',
  checkout_url        text,
  verified_at         timestamptz,
  raw                 jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_payment_id),
  FOREIGN KEY (business_id, booking_id) REFERENCES bookings(business_id, id) ON DELETE CASCADE
);
CREATE INDEX payments_booking ON payments(booking_id);

-- Processed webhook events (idempotency)
CREATE TABLE webhook_events (
  provider     payment_provider NOT NULL,
  event_id     text NOT NULL,
  received_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, event_id)
);

-- ───────────────────────── Email ─────────────────────────

-- 'logged' = printed by the dev log provider, never delivered
CREATE TYPE email_status AS ENUM ('queued', 'sending', 'sent', 'logged', 'failed', 'cancelled');

CREATE TABLE email_templates (
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  type         text NOT NULL,
  subject      text NOT NULL,
  body         text NOT NULL,
  enabled      boolean NOT NULL DEFAULT true,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (business_id, type)
);

-- Outbox. Rows are written in the same transaction as the booking change,
-- then dispatched. status = 'sent' only after the provider accepted it.
CREATE TABLE email_notifications (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id   uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  booking_id    uuid,
  type          text NOT NULL,
  recipient     citext NOT NULL,
  subject       text NOT NULL,
  html          text NOT NULL,
  text_body     text NOT NULL,
  status        email_status NOT NULL DEFAULT 'queued',
  send_after    timestamptz NOT NULL DEFAULT now(),
  attempts      int NOT NULL DEFAULT 0,
  claimed_at    timestamptz,
  provider      text,
  provider_message_id text,
  last_error    text,
  sent_at       timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (business_id, booking_id) REFERENCES bookings(business_id, id) ON DELETE CASCADE
);
CREATE INDEX email_due ON email_notifications(send_after) WHERE status = 'queued';
CREATE INDEX email_booking ON email_notifications(booking_id);

-- ───────────────────────── Security ─────────────────────────

CREATE TABLE audit_log (
  id           bigserial PRIMARY KEY,
  business_id  uuid REFERENCES businesses(id) ON DELETE CASCADE,
  user_id      uuid REFERENCES users(id) ON DELETE SET NULL,
  action       text NOT NULL,
  entity       text NOT NULL,
  entity_id    text,
  data         jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip           text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_business ON audit_log(business_id, created_at DESC);

-- Fixed-window rate limiting shared by all app instances.
CREATE TABLE rate_limits (
  key          text NOT NULL,
  window_start timestamptz NOT NULL,
  count        int NOT NULL,
  PRIMARY KEY (key, window_start)
);
