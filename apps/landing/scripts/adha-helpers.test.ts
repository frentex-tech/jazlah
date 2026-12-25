import { test } from "node:test";
import assert from "node:assert/strict";
import {
  adhaCartCarcasses,
  loadAdhaChoice,
  saveAdhaChoice,
  seasonPhaseLabel,
  slotHasRoom,
} from "../src/features/adha/helpers";
import {
  initialSelection,
  PriceError,
  priceLine,
  withCook,
} from "../src/features/catalog/pricing";
import {
  addGuestCartItem,
  CartError,
  emptyGuestCart,
} from "../src/features/cart/guestCart";
import type { Product } from "../src/catalog";

test("slotHasRoom checks remaining against total carcasses in cart", () => {
  assert.equal(slotHasRoom({ isAvailable: true, remaining: 3 }, 2), true);
  assert.equal(slotHasRoom({ isAvailable: true, remaining: 2 }, 2), true);
  assert.equal(slotHasRoom({ isAvailable: true, remaining: 1 }, 2), false);
  assert.equal(slotHasRoom({ isAvailable: false, remaining: 5 }, 1), false);
});

test("adhaCartCarcasses sums quantities across lines", () => {
  assert.equal(adhaCartCarcasses([{ quantity: 2 }, { quantity: 3 }]), 5);
  assert.equal(adhaCartCarcasses([]), 0);
});

test("seasonPhaseLabel distinguishes early, direct, upcoming closed, and ended", () => {
  const now = new Date("2027-04-20T12:00:00.000Z");
  assert.equal(
    seasonPhaseLabel("en", { phase: "early", bookingOpensAt: "2027-04-01T00:00:00.000Z" }, now),
    "Early booking open",
  );
  assert.equal(
    seasonPhaseLabel("en", { phase: "direct", bookingOpensAt: "2027-04-01T00:00:00.000Z" }, now),
    "Booking open",
  );
  assert.match(
    seasonPhaseLabel("en", { phase: "closed", bookingOpensAt: "2027-04-25T21:00:00.000Z" }, now),
    /^Booking opens /,
  );
  assert.equal(
    seasonPhaseLabel("en", { phase: "closed", bookingOpensAt: "2027-04-01T00:00:00.000Z" }, now),
    "Booking ended",
  );
});

test("saveAdhaChoice and loadAdhaChoice round-trip and clear", () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  };
  saveAdhaChoice({ date: "2027-05-16", slotId: "slot-1" }, storage);
  assert.deepEqual(loadAdhaChoice(storage), { date: "2027-05-16", slotId: "slot-1" });
  saveAdhaChoice(null, storage);
  assert.equal(loadAdhaChoice(storage), null);
});

test("priceLine includes cookDishId extra price and rejects unknown dish", () => {
  const product = {
    id: "p1",
    isAvailable: true,
    defaultSizeId: "s1",
    sizes: [{ id: "s1", tag: { ar: "وسط", en: "M" }, approxWeightGrams: null, priceHalalas: 150000, isAvailable: true }],
    cuttings: [],
    packagings: [],
    exclusions: [],
    incompatiblePairs: [],
    cookOptions: [
      { dishId: "d1", name: { ar: "كبسة", en: "Kabsa" }, servesPeople: 6, extraPriceHalalas: 6000 },
    ],
  } as unknown as Product;

  const base = initialSelection(product);
  const cooked = withCook(base, "d1");
  const priced = priceLine(product, cooked);
  assert.equal(priced.ok, true);
  assert.equal(priced.unitPrice, 156000);
  assert.equal(priced.lineTotal, 156000);
  assert.equal(priced.breakdown.some((b) => b.kind === "cook" && b.halalas === 6000), true);

  const invalid = priceLine(product, withCook(base, "unknown-dish"));
  assert.equal(invalid.ok, false);
  assert.equal(invalid.errors.includes(PriceError.optionNotInProduct), true);
});

test("guestCart enforces ADHA_CART_ISOLATED before COOKING_CART_ISOLATED and CART_VENDOR_MISMATCH", () => {
  const item = {
    productId: "p1",
    sizeId: "s1",
    cuttingStyleId: null,
    packaging: null,
    exclusionItemIds: [],
    cookDishId: null,
    notes: "",
    quantity: 1,
  };

  // Start with a ready_meat item
  const s1 = addGuestCartItem(emptyGuestCart("m1"), "v1", 10000, item, { orderType: "ready_meat" });
  assert.equal(s1.ok, true);
  if (!s1.ok) return;

  // Adding cooked item triggers COOKING_CART_ISOLATED
  const cookedFail = addGuestCartItem(s1.state, "v1", 20000, { ...item, productId: "p2" }, { orderType: "cooked" });
  assert.equal(cookedFail.ok, false);
  if (!cookedFail.ok) assert.equal(cookedFail.code, CartError.cookingIsolated);

  // Adding Adha item from DIFFERENT vendor triggers ADHA_CART_ISOLATED (checked before vendor mismatch)
  const adhaFail = addGuestCartItem(s1.state, "v2", 165000, { ...item, productId: "p3" }, { orderType: "adha" });
  assert.equal(adhaFail.ok, false);
  if (!adhaFail.ok) assert.equal(adhaFail.code, CartError.adhaIsolated);

  // Replacing with Adha succeeds
  const adhaOk = addGuestCartItem(s1.state, "v2", 165000, { ...item, productId: "p3" }, { orderType: "adha", replaceCart: true });
  assert.equal(adhaOk.ok, true);
  if (!adhaOk.ok) return;

  // Adding ready_meat into Adha cart triggers ADHA_CART_ISOLATED
  const reverseFail = addGuestCartItem(adhaOk.state, "v2", 10000, item, { orderType: "ready_meat" });
  assert.equal(reverseFail.ok, false);
  if (!reverseFail.ok) assert.equal(reverseFail.code, CartError.adhaIsolated);
});
