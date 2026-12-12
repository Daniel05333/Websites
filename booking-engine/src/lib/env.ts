// Central, validated access to server configuration. Never import from client code.
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  APP_URL: z.string().url().default("http://localhost:3000"),
  // 32 bytes, base64. Encrypts payment credentials at rest and signs customer manage links.
  APP_ENCRYPTION_KEY: z.string().min(40, "APP_ENCRYPTION_KEY must be 32 random bytes, base64-encoded"),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(), // e.g. "Bookings <bookings@yourdomain.com>"
  // "resend" (default when a key is set) or "log" for local development
  EMAIL_PROVIDER: z.enum(["resend", "log"]).optional(),
  CRON_SECRET: z.string().optional(),
  // Number of reverse proxies in front of the app that append to X-Forwarded-For (0 = none, trust no header).
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  NODE_ENV: z.string().default("development"),
});

let cached: z.infer<typeof schema> | null = null;

export function env() {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      throw new Error(
        "Invalid server configuration: " +
          parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
      );
    }
    cached = parsed.data;
  }
  return cached;
}

export const isProduction = () => env().NODE_ENV === "production";

/** Tests only: re-read process.env on next access. */
export function resetEnvCache() {
  cached = null;
}
