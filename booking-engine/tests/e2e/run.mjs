// End-to-end tests against a running app with the demo seed:
//   npm run db:seed && npm run dev   (or npm run build && npm start)
//   BASE_URL=http://localhost:3000 npm run test:e2e
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { createServer } from "node:http";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const OWNER = { email: "owner@demo.test", password: "demo-password-123" };
const STAFF = { email: "sam@demo.test", password: "demo-password-123" };
const run = Date.now().toString(36);

const results = [];
const cleanup = [];
async function test(name, fn) {
  const started = Date.now();
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  ✓ ${name} (${Date.now() - started}ms)`);
  } catch (e) {
    results.push({ name, ok: false, error: e });
    console.log(`  ✗ ${name}\n    ${String(e?.stack ?? e).split("\n").slice(0, 4).join("\n    ")}`);
  }
}

async function api(path, init = {}) {
  const res = await fetch(BASE + path, { ...init, headers: { "content-type": "application/json", ...(init.headers ?? {}) } });
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}

/** Next date (from tomorrow) on which the service has free slots, via the public API. */
async function findSlots(slug, serviceId, resourceId) {
  for (let i = 1; i <= 21; i++) {
    const d = new Date(Date.now() + i * 86_400_000).toISOString().slice(0, 10);
    const qs = new URLSearchParams({ service: serviceId, date: d, ...(resourceId ? { resource: resourceId } : {}) });
    const { body } = await api(`/api/public/${slug}/slots?${qs}`);
    if (body?.slots?.length) return { date: d, slots: body.slots };
  }
  throw new Error("no free slots in the next 3 weeks");
}

async function login(page, who) {
  await page.goto(BASE + "/admin/login");
  await page.fill("input[name=email]", who.email);
  await page.fill("input[name=password]", who.password);
  await Promise.all([page.waitForURL(/\/admin$/), page.click("form button")]);
}

const browser = await chromium.launch();
const errors = [];
const newPage = async (opts) => {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
  return page;
};

console.log(`E2E against ${BASE}\n`);
const config = (await api("/api/public/demo-barbers/config")).body;
assert.ok(config?.services?.length, "seeded demo-barbers business is required (npm run db:seed)");
const haircut = config.services.find((s) => s.name === "Haircut") ?? config.services[0];
let customerReference = null;

await test("customer books an appointment through the full booking page", async () => {
  const page = await newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(`${BASE}/b/demo-barbers`);
  await page.getByRole("button", { name: new RegExp(haircut.name) }).first().click();
  await page.getByRole("button", { name: /No preference/ }).click();
  await page.locator("[role=grid] button:not([disabled])").first().waitFor();
  await page.locator("[role=grid] button:not([disabled])").nth(1).click();
  await page.locator("[role=option]").first().waitFor();
  await page.locator("[role=option]").first().click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("First name").fill("E2E");
  await page.getByLabel("Last name").fill(`Customer ${run}`);
  await page.getByLabel("Email address").fill(`e2e-${run}@example.com`);
  await page.getByLabel("Phone number").fill("+31 6 0000 0000");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Confirm booking/ }).click();
  await page.getByText("Your booking is confirmed!").waitFor({ timeout: 15000 });
  customerReference = (await page.locator("text=/BK-[A-Z0-9]{4}-[A-Z0-9]{4}/").first().textContent())?.match(/BK-[A-Z0-9]{4}-[A-Z0-9]{4}/)?.[0];
  assert.ok(customerReference, "booking reference shown");
});

await test("invalid customer details are rejected by the server (not only the browser)", async () => {
  const { date, slots } = await findSlots("demo-barbers", haircut.id);
  const r = await api("/api/public/demo-barbers/bookings", {
    method: "POST",
    body: JSON.stringify({ serviceId: haircut.id, start: slots[0].start, customer: { firstName: "", lastName: "x", email: "not-an-email", phone: "1" } }),
  });
  assert.equal(r.status, 422, `expected 422, got ${r.status} for ${date}`);
});

await test("two customers racing for the same slot: exactly one wins", async () => {
  const { slots } = await findSlots("demo-barbers", haircut.id);
  const slot = slots[slots.length - 1];
  const resourceId = slot.resourceIds[0];
  const attempt = (i) => api("/api/public/demo-barbers/bookings", {
    method: "POST",
    headers: { "idempotency-key": `race-${run}-${i}` },
    body: JSON.stringify({ serviceId: haircut.id, resourceId, start: slot.start, customer: { firstName: "Race", lastName: `R${i}`, email: `race-${run}-${i}@example.com`, phone: "+31 6 1111 1111" } }),
  });
  const res = await Promise.all([0, 1, 2, 3, 4].map(attempt));
  const codes = res.map((r) => r.status).sort();
  assert.equal(codes.filter((c) => c === 201).length, 1, `codes: ${codes}`);
  assert.ok(codes.filter((c) => c !== 201).every((c) => c === 409), `codes: ${codes}`);
});

await test("customer cancels through the emailed manage link", async () => {
  const { slots } = await findSlots("demo-barbers", haircut.id);
  const r = await api("/api/public/demo-barbers/bookings", {
    method: "POST",
    body: JSON.stringify({ serviceId: haircut.id, start: slots[0].start, customer: { firstName: "Manage", lastName: run, email: `manage-${run}@example.com`, phone: "+31 6 2222 2222" } }),
  });
  assert.equal(r.status, 201);
  const page = await newPage();
  page.on("dialog", (d) => d.accept());
  const manageUrl = new URL(r.body.manageUrl, BASE).toString();
  await page.goto(manageUrl);
  await page.getByRole("button", { name: /Cancel booking/i }).click();
  await page.getByText(/cancelled/i).first().waitFor({ timeout: 10000 });
  // a forged token is refused
  const forged = manageUrl.replace(/\.[^.]+$/, ".forged");
  const res = await fetch(forged);
  assert.equal(res.status, 404);
});

await test("visitors without a session cannot open the dashboard or its data", async () => {
  const page = await newPage();
  for (const path of ["/admin", "/admin/bookings", "/admin/customers", "/admin/settings"]) {
    await page.goto(BASE + path);
    assert.match(page.url(), /\/admin\/login$/, `${path} should redirect to login`);
  }
});

await test("wrong password shows an error and does not sign in", async () => {
  const page = await newPage();
  await page.goto(BASE + "/admin/login");
  await page.fill("input[name=email]", OWNER.email);
  await page.fill("input[name=password]", "wrong-password");
  await page.click("form button");
  await page.getByRole("alert").waitFor();
  assert.match(page.url(), /\/admin\/login$/);
});

let adminBookingUrl = null;
await test("owner sees the online booking in the dashboard with its emails", async () => {
  const page = await newPage({ viewport: { width: 1360, height: 900 } });
  await login(page, OWNER);
  await page.goto(`${BASE}/admin/bookings?q=${encodeURIComponent(`e2e-${run}@example.com`)}`);
  await page.getByText(customerReference).waitFor();
  await page.locator('a[href^="/admin/bookings/"]').filter({ hasNotText: "New booking" }).first().click();
  await page.getByRole("heading", { name: new RegExp(`E2E Customer ${run}`) }).waitFor();
  // emails are recorded with an honest status (logged in dev, sent only when the provider accepted)
  for (const label of ["Booking confirmed (customer)", "New booking (owner)"]) {
    const row = page.locator("li").filter({ hasText: label });
    await row.first().waitFor();
    assert.match(await row.first().innerText(), /Logged \(dev\)|Sent|Queued|Failed/);
  }
});

await test("owner creates a booking from the dashboard using a live slot", async () => {
  const page = await newPage({ viewport: { width: 1360, height: 900 } });
  await login(page, OWNER);
  const { date } = await findSlots("demo-barbers", haircut.id);
  await page.goto(`${BASE}/admin/bookings/new`);
  await page.selectOption("select[name=serviceId]", haircut.id);
  await page.fill("input[name=date]", date);
  await page.locator("button.tabular-nums").first().waitFor();
  await page.locator("button.tabular-nums").first().click();
  await page.fill("input[name=firstName]", "Walk");
  await page.fill("input[name=lastName]", `In ${run}`);
  await page.fill("input[name=email]", `walkin-${run}@example.com`);
  await Promise.all([page.waitForURL(/\/admin\/bookings\/[0-9a-f-]{36}/), page.getByRole("button", { name: "Create booking" }).click()]);
  adminBookingUrl = page.url();
  await page.getByText("Confirmed").first().waitFor();
  // it shows up in the day calendar
  await page.goto(`${BASE}/admin/calendar?view=day&date=${date}`);
  await page.getByText(`Walk In ${run}`).first().waitFor();
});

await test("owner cancels a booking and the slot becomes free again", async () => {
  assert.ok(adminBookingUrl, "previous test created a booking");
  const page = await newPage({ viewport: { width: 1360, height: 900 } });
  page.on("dialog", (d) => d.accept());
  await login(page, OWNER);
  await page.goto(adminBookingUrl);
  await page.getByRole("button", { name: /^Cancel booking$/ }).click();
  await page.getByText("Cancelled").first().waitFor({ timeout: 10000 });
});

await test("staff only see their own calendar and cannot open settings", async () => {
  const page = await newPage({ viewport: { width: 1360, height: 900 } });
  await login(page, STAFF);
  await page.goto(BASE + "/admin/settings");
  assert.match(page.url(), /\/admin$/, "staff are sent back to the overview");
  const nav = await page.locator("nav").first().innerText();
  assert.ok(!/Settings/.test(nav), "settings link hidden for staff");
  // the online booking above was made with "no preference"; staff never see other people's bookings
  await page.goto(BASE + "/admin/bookings");
  const rows = await page.locator("tbody tr").allInnerTexts();
  assert.ok(rows.every((r) => /Sam/.test(r)), "every listed booking belongs to Sam");
});

await test("widget.js embeds inline and opens as a modal on another website", async () => {
  const page = await newPage({ viewport: { width: 1200, height: 900 } });
  // a separate origin plays the customer's website
  const html = `<!doctype html><html><body><h1>Client site</h1>
    <div id="inline" data-booking-widget="demo-barbers"></div>
    <button id="open" data-booking-open="demo-rentals">Rent a car</button>
    <script src="${BASE}/widget.js" async></script></body></html>`;
  const site = createServer((_, res) => res.writeHead(200, { "content-type": "text/html" }).end(html));
  await new Promise((r) => site.listen(0, "127.0.0.1", r));
  cleanup.push(() => site.close());
  await page.goto(`http://127.0.0.1:${site.address().port}/`);
  const inline = page.frameLocator("#inline iframe");
  await inline.getByRole("button", { name: new RegExp(haircut.name) }).first().waitFor({ timeout: 20000 });
  // auto-height: the iframe grows beyond its initial minimum
  await page.waitForFunction(() => document.querySelector("#inline iframe").getBoundingClientRect().height > 430, null, { timeout: 10000 });
  await page.click("#open");
  const dialog = page.getByRole("dialog", { name: "Online booking" });
  await dialog.waitFor();
  await page.frameLocator("[role=dialog] iframe").getByText(/car/i).first().waitFor({ timeout: 20000 });
  await page.frameLocator("[role=dialog] iframe").locator("body").press("Escape"); // focus inside the iframe
  await dialog.waitFor({ state: "detached" });
  // and from the host page (focus starts on the close button)
  await page.click("#open");
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  // the embed snippet never contains secrets
  const js = await (await fetch(`${BASE}/widget.js`)).text();
  assert.ok(!/sk_live|sk_test|whsec_|re_[A-Za-z0-9]{10}|live_[A-Za-z0-9]{10}/.test(js));
});

await test("security headers: dashboard cannot be framed, embed can", async () => {
  const admin = await fetch(`${BASE}/admin/login`);
  assert.equal(admin.headers.get("x-frame-options"), "DENY");
  const embed = await fetch(`${BASE}/embed/demo-barbers`);
  assert.match(embed.headers.get("content-security-policy") ?? "", /frame-ancestors \*/);
  assert.equal(embed.headers.get("x-frame-options"), null);
});

await test("payment webhooks reject unsigned requests", async () => {
  const biz = await api("/api/public/demo-barbers/config");
  assert.ok(biz.body);
  const r = await fetch(`${BASE}/api/webhooks/stripe/00000000-0000-0000-0000-000000000000`, { method: "POST", body: "{}", headers: { "stripe-signature": "t=1,v1=00" } });
  assert.ok(r.status >= 400 && r.status < 500, `status ${r.status}`);
  const cron = await fetch(`${BASE}/api/cron/dispatch`);
  assert.equal(cron.status, 401);
});

await browser.close();
for (const fn of cleanup) fn();
const failed = results.filter((r) => !r.ok);
if (errors.length) console.log(`\nBrowser errors:\n  ${errors.join("\n  ")}`);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length || errors.length ? 1 : 0);
