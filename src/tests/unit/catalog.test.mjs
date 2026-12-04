import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { browse } from "../../apps/api/dist/modules/listings/catalog.js";
test("AC-LST-001 catalog validates scope, sort, price and page", () => {
  const community = randomUUID();
  assert.equal(browse.parse({ community }).sort, "new");
  for (const input of [
    { community: "invalid" },
    { page: 0 },
    { page: 1.5 },
    { min: "10", max: "5" },
    { min: "-1" },
    { sort: "other" },
    { price: "UNKNOWN" },
    { q: "x".repeat(121) },
  ])
    assert.equal(browse.safeParse({ community, ...input }).success, false);
});
