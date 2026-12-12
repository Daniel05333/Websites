// Tests truncate tables: never fall back to a DATABASE_URL from the shell.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://booking:booking@localhost:5432/booking_test";
process.env.APP_URL ??= "http://localhost:3000";
process.env.APP_ENCRYPTION_KEY ??= Buffer.alloc(32, 7).toString("base64");
process.env.EMAIL_FROM ??= "Bookings <bookings@example.com>";
