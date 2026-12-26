import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { contentLink } from "../src/features/shared/contentLink";
import {
  isHomePagePath,
  pickGuestPopup,
  readSeenMap,
  recordGuestPopupSeen,
  riyadhDayKey,
  shouldShowGuestPopup,
  writeSeenMap,
  POPUPS_STORAGE_KEY,
} from "../src/features/popups/frequency";

const OFF = { occasions: false };

describe("contentLink", () => {
  it("resolves product, category, and store links", () => {
    assert.deepEqual(
      contentLink("ar", { kind: "product", id: "p-1", url: null }, OFF),
      { href: "/ar/products/p-1/", external: false },
    );
    assert.deepEqual(
      contentLink("en", { kind: "category", id: "cat 1", url: null }, OFF),
      { href: "/en/products/?category=cat%201", external: false },
    );
    assert.deepEqual(
      contentLink("ar", { kind: "store", id: "s-1", url: null }, OFF),
      { href: "/ar/stores/s-1/", external: false },
    );
  });

  it("allows https urls and rejects non-https or malformed urls", () => {
    assert.deepEqual(
      contentLink(
        "en",
        {
          kind: "url",
          id: null,
          url: "https://jazla-sa.com/offer",
        },
        OFF,
      ),
      { href: "https://jazla-sa.com/offer", external: true },
    );
    assert.equal(
      contentLink(
        "en",
        {
          kind: "url",
          id: null,
          url: "http://jazla-sa.com/offer",
        },
        OFF,
      ),
      null,
    );
    assert.equal(
      contentLink(
        "en",
        { kind: "url", id: null, url: "javascript:alert(1)" },
        OFF,
      ),
      null,
    );
    assert.equal(
      contentLink("en", { kind: "url", id: null, url: "not-a-url" }, OFF),
      null,
    );
  });

  it("returns null for app-only kinds and null links", () => {
    assert.equal(contentLink("ar", null, OFF), null);
    assert.equal(
      contentLink("ar", { kind: "occasions", id: null, url: null }, OFF),
      null,
    );
    assert.equal(
      contentLink("ar", { kind: "visits", id: null, url: null }, OFF),
      null,
    );
    assert.equal(
      contentLink("ar", { kind: "feed", id: null, url: null }, OFF),
      null,
    );
  });
});

describe("popups frequency and Riyadh day", () => {
  it("computes Riyadh day key across UTC midnight (UTC+3)", () => {
    // 2026-12-23T21:30:00Z is 2026-12-24 00:30 in Riyadh
    assert.equal(riyadhDayKey(new Date("2026-12-23T21:30:00Z")), "2026-12-24");
    // 2026-12-23T20:59:59Z is 2026-12-23 23:59:59 in Riyadh
    assert.equal(riyadhDayKey(new Date("2026-12-23T20:59:59Z")), "2026-12-23");
  });

  it("enforces once, daily, and every_open frequencies", () => {
    const day1 = new Date("2026-12-23T10:00:00Z");
    const day1Late = new Date("2026-12-23T20:00:00Z");
    const day2 = new Date("2026-12-23T22:00:00Z"); // next Riyadh day

    const oncePopup = { id: "pop-once", frequency: "once" as const };
    const dailyPopup = { id: "pop-daily", frequency: "daily" as const };
    const everyPopup = { id: "pop-every", frequency: "every_open" as const };

    let seen = {};
    assert.equal(shouldShowGuestPopup(oncePopup, seen, day1), true);
    seen = recordGuestPopupSeen(oncePopup, seen, day1);
    assert.equal(shouldShowGuestPopup(oncePopup, seen, day1), false);
    assert.equal(shouldShowGuestPopup(oncePopup, seen, day2), false);

    assert.equal(shouldShowGuestPopup(dailyPopup, seen, day1), true);
    seen = recordGuestPopupSeen(dailyPopup, seen, day1);
    assert.equal(shouldShowGuestPopup(dailyPopup, seen, day1Late), false);
    assert.equal(shouldShowGuestPopup(dailyPopup, seen, day2), true);

    assert.equal(shouldShowGuestPopup(everyPopup, seen, day1), true);
    seen = recordGuestPopupSeen(everyPopup, seen, day1);
    assert.equal(shouldShowGuestPopup(everyPopup, seen, day1), true);
  });

  it("picks the first eligible pop-up and skips already-seen ones", () => {
    const now = new Date("2026-12-23T10:00:00Z");
    const items = [
      { id: "p1", frequency: "once" as const },
      { id: "p2", frequency: "daily" as const },
    ];
    const picked1 = pickGuestPopup(items, {}, now);
    assert.equal(picked1?.id, "p1");

    const seenAfter1 = recordGuestPopupSeen(items[0], {}, now);
    const picked2 = pickGuestPopup(items, seenAfter1, now);
    assert.equal(picked2?.id, "p2");

    const seenAfter2 = recordGuestPopupSeen(items[1], seenAfter1, now);
    assert.equal(pickGuestPopup(items, seenAfter2, now), null);
  });

  it("handles blocked or throwing storage gracefully", () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    assert.deepEqual(readSeenMap(throwingStorage), {});
    assert.doesNotThrow(() => writeSeenMap({ a: "once" }, throwingStorage));

    const mem = new Map<string, string>();
    const workingStorage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mem.set(k, v);
      },
    };
    writeSeenMap({ p1: "once" }, workingStorage);
    assert.equal(mem.has(POPUPS_STORAGE_KEY), true);
    assert.deepEqual(readSeenMap(workingStorage), { p1: "once" });
  });

  it("restricts pop-ups to home page paths only", () => {
    assert.equal(isHomePagePath("/ar/"), true);
    assert.equal(isHomePagePath("/en/"), true);
    assert.equal(isHomePagePath("/ar"), true);
    assert.equal(isHomePagePath("/ar/checkout/"), false);
    assert.equal(isHomePagePath("/ar/login/"), false);
    assert.equal(isHomePagePath("/ar/stories/"), false);
    assert.equal(isHomePagePath("/en/products/123/"), false);
    assert.equal(isHomePagePath(null), false);
  });
});
