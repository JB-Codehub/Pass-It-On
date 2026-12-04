import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import { registration } from "../../apps/api/dist/modules/identity/registration.schema.js";
const sample = {
  name: "Synthetic Resident",
  phone: "+971 (50) 000-0000",
  password: "synthetic-password",
  confirmPassword: "synthetic-password",
  building: "Demo",
  unit: "Demo",
  residentType: "TENANT",
  token: randomBytes(32).toString("base64url"),
};
test("AC-FRM-001-02 accepts normalized phone, rejects mismatch, invalid fields and client supplied scope", () => {
  assert.equal(registration.parse(sample).phone, "+971500000000");
  for (const change of [
    { password: "short", confirmPassword: "short" },
    { confirmPassword: "different" },
    { phone: "0500000000" },
    { residentType: "ADMIN" },
    { building: " " },
    { unit: "" },
    { communityId: "other" },
    { token: "invalid" },
  ]) {
    assert.equal(
      registration.safeParse({ ...sample, ...change }).success,
      false,
    );
  }
});
