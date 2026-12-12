// Demo data for local development. Never run against production.
import { one, pool, q } from "@/lib/db";
import { addMember, assignResources, createBusiness, createResource, createUser } from "@/lib/data/provision";

async function service(businessId: string, s: Record<string, unknown>) {
  const cols = Object.keys(s);
  const row = await one<{ id: string }>(
    `INSERT INTO services(business_id, ${cols.join(", ")}) VALUES ($1, ${cols.map((_, i) => `$${i + 2}`).join(", ")}) RETURNING id`,
    [businessId, ...Object.values(s)],
  );
  return row!.id;
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed production");
  const exists = await one("SELECT 1 FROM businesses WHERE slug = 'demo-barbers'");
  if (exists) {
    console.log("Demo data already present.");
    return;
  }
  const day: [string, string][] = [["09:00", "12:30"], ["13:15", "18:00"]];

  // ── appointment business ──
  const barber = await createBusiness({
    slug: "demo-barbers",
    name: "Fade & Co. Barbers",
    email: "owner@demo.test",
    phone: "+31 20 123 4567",
    address: "Keizersgracht 12, 1015 CJ Amsterdam",
    locale: "en-GB",
    hours: { 1: day, 2: day, 3: day, 4: [["09:00", "12:30"], ["13:15", "21:00"]], 5: day, 6: [["10:00", "16:00"]] },
  });
  await q(
    `UPDATE booking_settings SET slot_interval_minutes=15, min_notice_minutes=60, max_advance_days=60, reminder_hours_before=24,
       cancel_cutoff_hours=12, cancellation_policy='Free cancellation up to 12 hours before your appointment.' WHERE business_id=$1`,
    [barber.id],
  );
  await q(`UPDATE businesses SET branding='{"primaryColor":"#1f2937","secondaryColor":"#f5efe6","radius":10}' WHERE id=$1`, [barber.id]);
  const sam = await createResource(barber.id, { kind: "employee", name: "Sam", email: "sam@demo.test", color: "#0ea5e9", description: "Fades & skin fades" });
  const noor = await createResource(barber.id, { kind: "employee", name: "Noor", color: "#f97316", description: "Classic cuts & beards", customHours: true });
  const leo = await createResource(barber.id, { kind: "employee", name: "Leo", color: "#22c55e", description: "Junior barber" });
  // Noor works Tue–Sat only
  for (const d of [2, 3, 4, 5])
    await q("INSERT INTO working_hours(business_id, resource_id, weekday, start_time, end_time) VALUES ($1,$2,$3,'09:00','18:00')", [barber.id, noor.id, d]);
  await q("INSERT INTO working_hours(business_id, resource_id, weekday, start_time, end_time) VALUES ($1,$2,6,'10:00','16:00')", [barber.id, noor.id]);
  const cut = await service(barber.id, { name: "Haircut", description: "Wash, cut and style.", category: "Hair", duration_minutes: 30, price_cents: 3200, buffer_after_minutes: 5 });
  const fade = await service(barber.id, { name: "Skin fade", description: "Precision fade finished with a straight razor.", category: "Hair", duration_minutes: 45, price_cents: 3800, buffer_after_minutes: 5 });
  const beard = await service(barber.id, { name: "Beard trim", description: "Shape-up with hot towel.", category: "Beard", duration_minutes: 20, price_cents: 1800 });
  const combo = await service(barber.id, { name: "Haircut + beard", description: "The full treatment.", category: "Hair", duration_minutes: 50, price_cents: 4600, buffer_after_minutes: 10 });
  await assignResources(barber.id, cut, [sam.id, noor.id, leo.id]);
  await assignResources(barber.id, fade, [sam.id, leo.id]);
  await assignResources(barber.id, beard, [noor.id, leo.id]);
  await assignResources(barber.id, combo, [sam.id, noor.id]);
  const owner = await createUser("owner@demo.test", "Demo Owner", "demo-password-123");
  await addMember(owner.id, barber.id, "owner");
  const staff = await createUser("sam@demo.test", "Sam", "demo-password-123");
  await addMember(staff.id, barber.id, "staff", sam.id);

  // ── rental business ──
  const all: [string, string][] = [["08:00", "18:00"]];
  const rent = await createBusiness({
    slug: "demo-rentals",
    name: "City Wheels Rentals",
    email: "rentals@demo.test",
    phone: "+31 30 765 4321",
    address: "Stationsplein 3, 3511 ED Utrecht",
    locale: "en-GB",
    hours: { 1: all, 2: all, 3: all, 4: all, 5: all, 6: [["09:00", "17:00"]], 7: [["10:00", "16:00"]] },
  });
  await q(
    `UPDATE booking_settings SET min_notice_minutes=120, max_advance_days=180, cancel_cutoff_hours=48,
       cancellation_policy='Free cancellation up to 48 hours before pickup.' WHERE business_id=$1`,
    [rent.id],
  );
  await q(`UPDATE businesses SET branding='{"primaryColor":"#4f46e5","secondaryColor":"#eef2ff","radius":14,"buttonStyle":"pill"}' WHERE id=$1`, [rent.id]);
  const cars = [await createResource(rent.id, { kind: "asset", name: "Fiat 500 · GH-123-K" }), await createResource(rent.id, { kind: "asset", name: "Fiat 500 · JX-884-P" })];
  const van = await createResource(rent.id, { kind: "asset", name: "Transit van · VN-552-B" });
  const scooters = [await createResource(rent.id, { kind: "asset", name: "E-scooter #1" }), await createResource(rent.id, { kind: "asset", name: "E-scooter #2" })];
  const car = await service(rent.id, { kind: "rental", name: "Compact car", description: "Fiat 500, 4 seats, automatic.", category: "Cars", rental_unit: "day", price_per_day_cents: 4900, price_per_week_cents: 27900, deposit_cents: 25000, min_units: 1, max_units: 30, pickup_time: "10:00", return_time: "10:00", buffer_after_minutes: 60 });
  const vanSvc = await service(rent.id, { kind: "rental", name: "Moving van", description: "12 m³ cargo space, B licence.", category: "Vans", rental_unit: "day", price_per_day_cents: 8900, deposit_cents: 50000, min_units: 1, max_units: 7, pickup_time: "09:00", return_time: "17:00", buffer_after_minutes: 60 });
  const scooter = await service(rent.id, { kind: "rental", name: "E-scooter", description: "Explore the city, helmet included.", category: "Scooters", rental_unit: "hour", price_per_hour_cents: 1200, deposit_cents: 5000, min_units: 1, max_units: 8 });
  await assignResources(rent.id, car, cars.map((c) => c.id));
  await assignResources(rent.id, vanSvc, [van.id]);
  await assignResources(rent.id, scooter, scooters.map((s) => s.id));
  await addMember(owner.id, rent.id, "owner");

  console.log("✓ Seeded demo businesses:");
  console.log("  /b/demo-barbers   (appointments)");
  console.log("  /b/demo-rentals   (rentals)");
  console.log("  Admin: /admin/login  owner@demo.test / demo-password-123  (staff: sam@demo.test)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool().end());
