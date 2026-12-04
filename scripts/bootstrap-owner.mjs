import { createHash } from "node:crypto";
import pg from "pg";
import { seedAdmin } from "./seed-admin.mjs";
const { DATABASE_URL, ADMIN_PHONE, ADMIN_PASSWORD, PIO_DB_ENV } = process.env;
if (
  PIO_DB_ENV !== "production" ||
  !DATABASE_URL ||
  !/^\+[1-9]\d{7,14}$/.test(ADMIN_PHONE ?? "") ||
  !(ADMIN_PASSWORD?.length >= 12)
)
  throw Error(
    "Set production DATABASE_URL, ADMIN_PHONE and a private ADMIN_PASSWORD of at least 12 characters.",
  );
const client = new pg.Client({
  connectionString: DATABASE_URL,
  enableChannelBinding: true,
});
await client.connect();
try {
  const login = process.env.ADMIN_USERNAME,
    setup = process.env.ADMIN_SETUP_CODE;
  if (
    !/^[a-z][a-z0-9._-]{2,49}$/.test(login ?? "") ||
    !setup ||
    setup.length < 32
  )
    throw Error("Provide a username and private setup code");
  await seedAdmin(
    client,
    ADMIN_PHONE,
    ADMIN_PASSWORD,
    true,
    { login, keyHash: createHash("sha256").update(setup).digest("hex") },
    process.env.RETIRE_OWNER_PHONE,
  );
  console.log(
    "Production owner bootstrap verified. Staff passkey verification is required for privileged actions.",
  );
} finally {
  await client.end();
}
