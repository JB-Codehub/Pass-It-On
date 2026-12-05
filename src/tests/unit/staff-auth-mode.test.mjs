import assert from "node:assert/strict";
import { test } from "node:test";
import {
  demoPasswordStaffEnabled,
  passwordStaffEnabled,
} from "../../apps/api/dist/modules/identity/staff-passkeys.js";

test("Password-only staff access is limited to the dedicated Vercel demo database", () => {
  const env = process.env;
  process.env = {
    ...env,
    NODE_ENV: "production",
    PIO_DB_ENV: "staging",
    DEMO_ALLOW_PASSWORD_STAFF: "true",
    DATABASE_URL: "postgresql://passiton_demo_app@example.test/passiton_demo",
  };
  try {
    assert.equal(demoPasswordStaffEnabled(), true);
    assert.equal(passwordStaffEnabled(), true);
    process.env.PIO_DB_ENV = "production";
    assert.equal(passwordStaffEnabled(), false);
    process.env.PIO_DB_ENV = "staging";
    process.env.DATABASE_URL =
      "postgresql://passiton_demo_app@example.test/passiton";
    assert.equal(passwordStaffEnabled(), false);
  } finally {
    process.env = env;
  }
});
