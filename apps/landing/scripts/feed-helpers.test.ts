import { test } from "node:test";
import assert from "node:assert/strict";
import { validFeedQuery } from "../src/features/feed/filters";
test("validates filters, coordinates and resource-specific sort", () => {
  const ok = (q: string, r = "listings") =>
    validFeedQuery(r, undefined, new URLSearchParams(q));
  assert.ok(ok("near=24.2,46&sort=nearest&priceMin=1&deliveryAvailable=true"));
  for (const q of [
    "sort=nearest",
    "near=12,42",
    "priceMin=3&priceMax=1",
    "limit=51",
    "q=x",
    "q=xx&q=yy",
    "cursor=%20",
    "typeId=x",
    "deliveryAvailable=false",
  ])
    assert.equal(ok(q), false);
  assert.equal(ok("sort=price_desc", "buy-requests"), false);
});
