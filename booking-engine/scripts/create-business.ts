// Provision a new client business and its owner account.
//   npm run business:create -- --slug acme-salon --name "Acme Salon" --owner-email jane@acme.com --owner-name "Jane" \
//        [--timezone Europe/Amsterdam] [--locale nl-NL] [--currency EUR] [--email bookings@acme.com]
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { one, pool } from "@/lib/db";
import { addMember, createBusiness, createUser } from "@/lib/data/provision";

async function main() {
  const { values: a } = parseArgs({
    options: {
      slug: { type: "string" },
      name: { type: "string" },
      "owner-email": { type: "string" },
      "owner-name": { type: "string" },
      timezone: { type: "string" },
      locale: { type: "string" },
      currency: { type: "string" },
      email: { type: "string" },
    },
  });
  if (!a.slug || !a.name || !a["owner-email"]) {
    console.error('Usage: npm run business:create -- --slug <slug> --name "<name>" --owner-email <email> [--owner-name <name>] [--timezone <IANA>] [--locale nl-NL|en-GB] [--currency EUR]');
    process.exit(1);
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: a.timezone ?? "Europe/Amsterdam" });
  } catch {
    throw new Error(`Unknown time zone ${a.timezone}`);
  }
  const existingUser = await one("SELECT 1 FROM users WHERE email = $1", [a["owner-email"]]);
  const business = await createBusiness({ slug: a.slug, name: a.name, timezone: a.timezone, locale: a.locale, currency: a.currency, email: a.email ?? a["owner-email"] });
  const password = randomBytes(12).toString("base64url");
  const user = await createUser(a["owner-email"], a["owner-name"] ?? a.name, password);
  await addMember(user.id, business.id, "owner");
  console.log(`✓ Business created: ${a.name} (${business.id})`);
  console.log(`  Booking page: ${process.env.APP_URL ?? ""}/b/${a.slug}`);
  console.log(`  Owner login:  ${a["owner-email"]}`);
  if (existingUser) console.log("  Existing account: linked to the new business, password unchanged.");
  else console.log(`  Temporary password (shown once): ${password}`);
}

main()
  .catch((e) => {
    console.error(e.message ?? e);
    process.exitCode = 1;
  })
  .finally(() => pool().end());
