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
import { notificationTargetHref } from "../src/features/notifications/target";
test("reply notifications honor switches and fall back to owner detail", () => {
  const id = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
    conversationId = "bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb";
  const data = { route: "feed_buy_request" as const, id, conversationId };
  const flags = { feed: true, chat: true, charity: false };
  assert.equal(
    notificationTargetHref("en", data, flags),
    "/en/chat/" + conversationId + "/",
  );
  assert.equal(
    notificationTargetHref("en", data, { ...flags, chat: false }),
    "/en/feed/my/requests/?id=" + id,
  );
  assert.equal(
    notificationTargetHref("en", data, { ...flags, feed: false }),
    null,
  );
});
