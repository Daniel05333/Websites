import { DateTime } from "luxon";
import { one, pool, q } from "@/lib/db";
import { addMember, assignResources, createBusiness, createResource, createUser } from "@/lib/data/provision";

export async function resetDb() {
  const tables = await q<{ tablename: string }>(
    "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename <> 'schema_migrations'",
  );
  await pool().query(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
}

let counter = 0;

/** A barbershop open every day 09:00–18:00 with two barbers who both cut hair. */
export async function barbershop(opts: { email?: string } = {}) {
  counter++;
  const all: [string, string][] = [["09:00", "18:00"]];
  const business = await createBusiness({
    slug: `barber-${counter}`,
    name: `Barber ${counter}`,
    email: opts.email ?? `owner${counter}@example.com`,
    locale: "en-GB",
    hours: { 1: all, 2: all, 3: all, 4: all, 5: all, 6: all, 7: all },
  });
  await q("UPDATE booking_settings SET min_notice_minutes = 0, slot_interval_minutes = 30 WHERE business_id = $1", [business.id]);
  const anna = await createResource(business.id, { kind: "employee", name: "Anna", email: `anna${counter}@example.com` });
  const ben = await createResource(business.id, { kind: "employee", name: "Ben" });
  const haircut = (await one<{ id: string }>(
    `INSERT INTO services(business_id, name, duration_minutes, price_cents, buffer_after_minutes) VALUES ($1,'Haircut',30,2500,0) RETURNING id`,
    [business.id],
  ))!;
  await assignResources(business.id, haircut.id, [anna.id, ben.id]);
  return { businessId: business.id, slug: `barber-${counter}`, anna: anna.id, ben: ben.id, haircut: haircut.id };
}

export async function rentalShop() {
  counter++;
  const all: [string, string][] = [["08:00", "18:00"]];
  const business = await createBusiness({
    slug: `rent-${counter}`,
    name: `Rentals ${counter}`,
    email: `rent${counter}@example.com`,
    locale: "en-GB",
    hours: { 1: all, 2: all, 3: all, 4: all, 5: all, 6: all, 7: all },
  });
  await q("UPDATE booking_settings SET min_notice_minutes = 0 WHERE business_id = $1", [business.id]);
  const car = await createResource(business.id, { kind: "asset", name: "Fiat 500 #1" });
  const svc = (await one<{ id: string }>(
    `INSERT INTO services(business_id, kind, name, rental_unit, price_per_day_cents, price_per_week_cents, deposit_cents, min_units, pickup_time, return_time)
     VALUES ($1,'rental','Compact car','day',4500,25000,30000,1,'10:00','10:00') RETURNING id`,
    [business.id],
  ))!;
  await assignResources(business.id, svc.id, [car.id]);
  return { businessId: business.id, car: car.id, service: svc.id };
}

export async function staffUser(businessId: string, role: "owner" | "admin" | "staff", resourceId: string | null = null) {
  counter++;
  const user = await createUser(`user${counter}@example.com`, `User ${counter}`, "correct-horse-battery");
  await addMember(user.id, businessId, role, resourceId);
  return user;
}

/** A local date N days from today in Amsterdam, and an ISO instant at HH:mm on it. */
export function day(offset: number) {
  return DateTime.now().setZone("Europe/Amsterdam").plus({ days: offset }).toISODate()!;
}
export function at(date: string, time: string) {
  return DateTime.fromISO(`${date}T${time}`, { zone: "Europe/Amsterdam" }).toUTC().toISO()!;
}

export const customer = (n = 1) => ({
  firstName: `Customer`,
  lastName: `${n}`,
  email: `customer${n}@example.com`,
  phone: "+31612345678",
});
