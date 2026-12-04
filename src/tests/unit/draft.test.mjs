import test from "node:test";
import assert from "node:assert/strict";
import { draftSchema } from "../../apps/web/src/features/listings/draft.mjs";
const sample = {
  title: "Lamp",
  description: "Synthetic item",
  condition: "Good",
  category: "Suggested by resident",
  collectBy: "",
  priceType: "FIXED",
  priceAmount: "12.50",
};
test("AC-FRM-018-02 validates exact positive AED prices", () => {
  assert.ok(draftSchema.safeParse(sample).success);
  for (const amount of ["0", "1.001", "1e2", "-1", ""])
    assert.equal(
      draftSchema.safeParse({ ...sample, priceAmount: amount }).success,
      false,
    );
});
test("AC-FRM-018-02 free preview needs no price; blank title is rejected", () => {
  assert.ok(
    draftSchema.safeParse({ ...sample, priceType: "FREE", priceAmount: "" })
      .success,
  );
  assert.equal(draftSchema.safeParse({ ...sample, title: " " }).success, false);
});
