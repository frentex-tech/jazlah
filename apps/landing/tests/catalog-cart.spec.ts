import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { settle } from "./settle";
import { cartCopy } from "../src/content/cart";
import { sar } from "../../../packages/ui/format";
import {
  initialSelection,
  PriceError,
  priceLine,
  toggleExclusion,
  withCut,
  withPackaging,
  withQuantity,
  withSize,
} from "../src/features/catalog/pricing";
import {
  addGuestCartItem,
  CartError,
  emptyGuestCart,
  GUEST_CART_STORAGE_KEY,
  GUEST_CART_VERSION,
  parseGuestCart,
  priceGuestCart,
  removeGuestCartItem,
  updateGuestCartQuantity,
} from "../src/features/cart/guestCart";
import type { Product } from "../src/catalog";

const VENDOR_A = {
  id: "11111111-1111-4111-8111-111111111111",
  name: { ar: "ملحمة نجد", en: "Najd Butchery" },
};
const VENDOR_B = {
  id: "22222222-2222-4222-8222-222222222222",
  name: { ar: "مزارع القصيم", en: "Qassim Farms" },
};
const CAT_SHEEP = {
  id: "33333333-3333-4333-8333-333333333333",
  name: { ar: "الأغنام", en: "Sheep" },
};

const SAMPLE_PRODUCT: Product = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  vendor: VENDOR_A,
  name: { ar: "خروف نعيمي بلدي", en: "Local Naimi Lamb" },
  description: {
    ar: "ذبيحة نعيمي بلدي طازجة مذبوحة يوميًا.",
    en: "Fresh local Naimi lamb, slaughtered daily.",
  },
  category: CAT_SHEEP,
  meatType: null,
  fulfilment: "both",
  isAvailable: true,
  images: [{ mediaId: "m1111111-1111-4111-8111-111111111111", url: "/images/lamb-raw.jpg" }],
  sizes: [
    {
      id: "s1111111-1111-4111-8111-111111111111",
      approxWeightGrams: 12000,
      priceHalalas: 145000,
      tag: { ar: "هرفي صغير", en: "Small Harfi" },
      isAvailable: true,
    },
    {
      id: "s2222222-2222-4222-8222-222222222222",
      approxWeightGrams: 16000,
      priceHalalas: 175000,
      tag: { ar: "هرفي وسط", en: "Medium Harfi" },
      isAvailable: true,
    },
    {
      id: "s3333333-3333-4333-8333-333333333333",
      approxWeightGrams: 22000,
      priceHalalas: 215000,
      tag: { ar: "جذع كبير", en: "Large Jadha" },
      isAvailable: false,
    },
  ],
  defaultSizeId: "s1111111-1111-4111-8111-111111111111",
  cuttings: [
    {
      cuttingStyleId: "c1111111-1111-4111-8111-111111111111",
      name: { ar: "تقطيع ثلاجة", en: "Fridge cuts" },
      extraPriceHalalas: 0,
    },
    {
      cuttingStyleId: "c2222222-2222-4222-8222-222222222222",
      name: { ar: "مفطح كامل", en: "Whole Mufattah" },
      extraPriceHalalas: 5000,
    },
  ],
  packagings: [
    { packaging: "trays", extraPriceHalalas: 2500 },
    { packaging: "vacuum", extraPriceHalalas: 4000 },
  ],
  exclusions: [
    { id: "e1111111-1111-4111-8111-111111111111", name: { ar: "الرأس", en: "Head" } },
    { id: "e2222222-2222-4222-8222-222222222222", name: { ar: "الكرشة", en: "Tripe" } },
  ],
  incompatiblePairs: [
    { cuttingStyleId: "c2222222-2222-4222-8222-222222222222", packaging: "vacuum" },
  ],
  minPriceHalalas: 145000,
};

const UNAVAILABLE_PRODUCT: Product = {
  ...SAMPLE_PRODUCT,
  id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  name: { ar: "حاشي بلدي", en: "Local Camel" },
  isAvailable: false,
};

const OTHER_VENDOR_PRODUCT: Product = {
  ...SAMPLE_PRODUCT,
  id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  vendor: VENDOR_B,
  name: { ar: "خروف حري", en: "Harri Lamb" },
  cuttings: [],
  packagings: [],
  incompatiblePairs: [],
  minPriceHalalas: 130000,
  sizes: [
    {
      id: "s4444444-4444-4444-8444-444444444444",
      approxWeightGrams: 11000,
      priceHalalas: 130000,
      tag: { ar: "وسط", en: "Medium" },
      isAvailable: true,
    },
  ],
  defaultSizeId: "s4444444-4444-4444-8444-444444444444",
};

test.describe("Phase 5 unit tests: pricing, conflicts, and guest cart", () => {
  test("option derivation, required-choice gating, conflicts, and price formatting", () => {
    const init = initialSelection(SAMPLE_PRODUCT);
    expect(init.sizeId).toBe(SAMPLE_PRODUCT.defaultSizeId);
    expect(init.cutId).toBeNull();

    // Missing required cut -> OPTION_REQUIRED, keeps partial total
    const missingCut = priceLine(SAMPLE_PRODUCT, init);
    expect(missingCut.ok).toBe(false);
    expect(missingCut.onlyMissingChoice).toBe(true);
    expect(missingCut.errors).toEqual([PriceError.optionRequired]);
    expect(missingCut.lineTotal).toBe(145000);

    // Choose compatible cut + vacuum packaging + size 2 + qty 2
    let sel = withSize(init, "s2222222-2222-4222-8222-222222222222");
    sel = withCut(SAMPLE_PRODUCT, sel, "c1111111-1111-4111-8111-111111111111");
    sel = withPackaging(SAMPLE_PRODUCT, sel, "vacuum");
    sel = toggleExclusion(sel, "e1111111-1111-4111-8111-111111111111");
    sel = withQuantity(sel, 2);

    const full = priceLine(SAMPLE_PRODUCT, sel);
    expect(full.ok).toBe(true);
    expect(full.unitPrice).toBe(179000);
    expect(full.lineTotal).toBe(358000);
    expect(sar(full.lineTotal, "en")).toBe("SAR 3,580.00");
    expect(sar(full.lineTotal, "ar")).toBe("3,580.00 ر.س");

    // Switching to incompatible cut drops vacuum packaging
    const switched = withCut(SAMPLE_PRODUCT, sel, "c2222222-2222-4222-8222-222222222222");
    expect(switched.packaging).toBeNull();
    // Attempting to re-select incompatible packaging is ignored
    const rejected = withPackaging(SAMPLE_PRODUCT, switched, "vacuum");
    expect(rejected.packaging).toBeNull();

    // Unavailable product
    const unavail = priceLine(UNAVAILABLE_PRODUCT, init);
    expect(unavail.ok).toBe(false);
    expect(unavail.errors).toContain(PriceError.productUnavailable);
  });

  test("guest cart versioning, same-store combine, different-store replace, and pricing", () => {
    expect(parseGuestCart("invalid-json").entries).toEqual([]);
    expect(parseGuestCart(JSON.stringify({ version: 99, mergeId: "x", entries: [] })).entries).toEqual([]);

    const base = emptyGuestCart("m1111111-1111-4111-8111-111111111111");
    const input = {
      productId: SAMPLE_PRODUCT.id,
      sizeId: "s1111111-1111-4111-8111-111111111111",
      cuttingStyleId: "c1111111-1111-4111-8111-111111111111",
      packaging: "trays" as const,
      exclusionItemIds: ["e2222222-2222-4222-8222-222222222222", "e1111111-1111-4111-8111-111111111111"],
      notes: "  less fat  ",
      quantity: 1,
    };

    const r1 = addGuestCartItem(base, VENDOR_A.id, 147500, input, { entryId: "line-1" });
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;

    // Same store + same configuration (reversed exclusions, different whitespace) combines quantity
    const r2 = addGuestCartItem(r1.state, VENDOR_A.id, 147500, {
      ...input,
      exclusionItemIds: ["e1111111-1111-4111-8111-111111111111", "e2222222-2222-4222-8222-222222222222"],
      notes: "less fat",
      quantity: 2,
    });
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    expect(r2.state.entries).toHaveLength(1);
    expect(r2.state.entries[0].item.quantity).toBe(3);
    expect(r2.state.mergeId).toBe(base.mergeId);

    // Different store without replaceCart -> CART_VENDOR_MISMATCH
    const mismatch = addGuestCartItem(r2.state, VENDOR_B.id, 130000, {
      productId: OTHER_VENDOR_PRODUCT.id,
      sizeId: "s4444444-4444-4444-8444-444444444444",
      cuttingStyleId: null,
      packaging: null,
      exclusionItemIds: [],
      notes: "",
      quantity: 1,
    });
    expect(mismatch).toEqual({ ok: false, code: CartError.vendorMismatch });

    // Different store with replaceCart: true replaces cart and creates a fresh mergeId
    const replaced = addGuestCartItem(
      r2.state,
      VENDOR_B.id,
      130000,
      {
        productId: OTHER_VENDOR_PRODUCT.id,
        sizeId: "s4444444-4444-4444-8444-444444444444",
        cuttingStyleId: null,
        packaging: null,
        exclusionItemIds: [],
        notes: "",
        quantity: 1,
      },
      { replaceCart: true },
    );
    expect(replaced.ok).toBe(true);
    if (!replaced.ok) return;
    expect(replaced.state.vendorId).toBe(VENDOR_B.id);
    expect(replaced.state.entries).toHaveLength(1);

    // Pricing with minimum-order shortfall
    const pricedShortfall = priceGuestCart(
      replaced.state,
      { [OTHER_VENDOR_PRODUCT.id]: OTHER_VENDOR_PRODUCT },
      { minOrderHalalas: 200000, deliveryFeeHalalas: 2500 },
    );
    expect(pricedShortfall.subtotalHalalas).toBe(130000);
    expect(pricedShortfall.minOrderRemainingHalalas).toBe(70000);
    expect(pricedShortfall.canCheckout).toBe(false);

    // Quantity update & remove
    const updated = updateGuestCartQuantity(replaced.state, replaced.state.entries[0].id, 2);
    expect(updated.entries[0].item.quantity).toBe(2);
    const emptied = removeGuestCartItem(updated, updated.entries[0].id);
    expect(emptied.entries).toHaveLength(0);
    expect(emptied.version).toBe(GUEST_CART_VERSION);
  });
});

async function assertCleanAxe(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(result.violations).toEqual([]);
}

const HIDE_STICKY_STYLE = "[data-sticky-bar] { display: none !important; }";

async function waitForVisualReady(page: Page, scrollTop = true) {
  if (scrollTop) await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
}

test("a card says what weight its price buys, and nothing when the weight is not known", async ({ page }) => {
  await page.route("**/bff/catalog/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const card = {
      id: SAMPLE_PRODUCT.id, vendor: VENDOR_A, name: SAMPLE_PRODUCT.name, categoryId: CAT_SHEEP.id, meatTypeId: null, status: "published",
      isAvailable: true, minPriceHalalas: 9000, minPriceWeightGrams: 1000, coverUrl: null, createdAt: "2026-12-17T08:00:00Z",
    };
    const items = path.endsWith("/products/") ? [card, { ...card, id: UNAVAILABLE_PRODUCT.id, minPriceWeightGrams: null }] : [];
    return route.fulfill({ json: { items, nextCursor: null } });
  });
  await page.goto("/en/products/");
  const cards = page.locator("main a.product-link");
  await expect(cards).toHaveCount(2);
  await expect(cards.first().getByTestId("card-weight")).toHaveText(/1\s*kg/);
  await expect(cards.last().getByTestId("card-weight")).toHaveCount(0);
});

for (const lang of ["ar", "en"] as const) {
  for (const width of [375, 1440]) {
    test(`phase5 catalog, product configurator, and cart (${lang} ${width})`, async ({ page }) => {
      test.setTimeout(180000);
      const compareShot = async (file:string, options:Parameters<Page["screenshot"]>[0])=>{
        const png = await page.screenshot({...options,path:"screens/"+file});
        expect.soft(png).toMatchSnapshot([file],{maxDiffPixels:0});
      };
      await page.setViewportSize({ width, height: 900 });
      await page.clock.setFixedTime(new Date("2026-12-17T08:00:00Z"));

      await page.route("**/bff/me/**", (route) =>
        route.fulfill({ status: 401, json: { code: "UNAUTHENTICATED" } }),
      );
      await page.route("**/bff/settings/client/**", (route) =>
        route.fulfill({
          json: {
            deliveryWindow: { start: "09:00", end: "21:00" },
            bookingHorizonDays: 7,
            minOrderHalalas: 200000,
            deliveryFeeHalalas: 2500,
            codEnabled: true,
            codMaxOrderHalalas: 150000,
            paused: { isPaused: false, messageAr: null, messageEn: null },
          },
        }),
      );
      await page.route("**/bff/catalog/**", (route) => {
        const u = new URL(route.request().url());
        if (u.pathname.endsWith("/categories/")) {
          return route.fulfill({ json: { items: [CAT_SHEEP] } });
        }
        if (u.pathname.endsWith("/vendors/")) {
          return route.fulfill({ json: { items: [VENDOR_A, VENDOR_B], nextCursor: null } });
        }
        if (u.pathname.endsWith("/settings/")) {
          return route.fulfill({
            json: {
              deliveryWindow: { start: "09:00", end: "21:00" },
              bookingHorizonDays: 7,
              minOrderHalalas: 200000,
              deliveryFeeHalalas: 2500,
              codEnabled: true,
              codMaxOrderHalalas: 150000,
              paused: { active: false, message: null },
            },
          });
        }
        if (u.pathname.includes(SAMPLE_PRODUCT.id)) {
          return route.fulfill({ json: SAMPLE_PRODUCT });
        }
        if (u.pathname.includes(UNAVAILABLE_PRODUCT.id)) {
          return route.fulfill({ json: UNAVAILABLE_PRODUCT });
        }
        if (u.pathname.includes(OTHER_VENDOR_PRODUCT.id)) {
          return route.fulfill({ json: OTHER_VENDOR_PRODUCT });
        }
        return route.fulfill({
          json: {
            items: [
              {
                id: SAMPLE_PRODUCT.id,
                vendor: VENDOR_A,
                name: SAMPLE_PRODUCT.name,
                categoryId: CAT_SHEEP.id,
                meatTypeId: null,
                status: "published",
                isAvailable: true,
                minPriceHalalas: SAMPLE_PRODUCT.minPriceHalalas,
                coverUrl: "/images/lamb-raw.jpg",
                createdAt: "2026-12-17T08:00:00Z",
              },
              {
                id: UNAVAILABLE_PRODUCT.id,
                vendor: VENDOR_A,
                name: UNAVAILABLE_PRODUCT.name,
                categoryId: CAT_SHEEP.id,
                meatTypeId: null,
                status: "published",
                isAvailable: false,
                minPriceHalalas: 180000,
                coverUrl: "/images/lamb-raw.jpg",
                createdAt: "2026-12-17T08:00:00Z",
              },
            ],
            nextCursor: null,
          },
        });
      });

      // 1. Catalog list
      await page.goto(`/${lang}/products/`);
      await expect(page.getByText(SAMPLE_PRODUCT.name[lang]).first()).toBeVisible();
      await waitForVisualReady(page);
      await compareShot(`phase5-catalog-list-${lang}-${width}.png`, {
        fullPage: true,
        animations: "disabled",
      });
      await assertCleanAxe(page);

      // 2. Product page — partially chosen (cut required)
      await page.goto(`/${lang}/products/item/?id=${SAMPLE_PRODUCT.id}`);
      await expect(page.locator("h1")).toContainText(SAMPLE_PRODUCT.name[lang]);
      await waitForVisualReady(page);
      await compareShot(`phase5-product-partial-${lang}-${width}.png`, {
        fullPage: true,
        animations: "disabled",
        style: HIDE_STICKY_STYLE,
      });
      if (width === 375) {
        await compareShot(`phase5-sticky-partial-${lang}-375.png`, {
          fullPage: false,
          animations: "disabled",
        });
      }
      await assertCleanAxe(page);

      // 3. Product page — conflict state (Mufattah disables vacuum)
      await page.getByLabel(new RegExp(SAMPLE_PRODUCT.cuttings[1].name[lang])).check();
      await waitForVisualReady(page);
      await compareShot(`phase5-product-conflict-${lang}-${width}.png`, {
        fullPage: true,
        animations: "disabled",
        style: HIDE_STICKY_STYLE,
      });

      // 4. Product page — fully chosen & add to cart
      await page.getByLabel(new RegExp(SAMPLE_PRODUCT.cuttings[0].name[lang])).check();
      await waitForVisualReady(page);
      await compareShot(`phase5-product-ready-${lang}-${width}.png`, {
        fullPage: true,
        animations: "disabled",
        style: HIDE_STICKY_STYLE,
      });
      if (width === 375) {
        await compareShot(`phase5-sticky-ready-${lang}-375.png`, {
          fullPage: false,
          animations: "disabled",
        });
      }
      const addBtn = page.getByRole("button", { name: lang === "ar" ? "أضف للسلة" : "Add to cart" }).first();
      await addBtn.click();
      const checkCart = async (link: ReturnType<Page["locator"]>) => {
        const badge = link.getByTestId("header-cart-count");
        await expect(badge).toHaveText("1");
        await expect(badge).toBeVisible();
        await expect(link).not.toHaveAttribute("aria-label");
        const copy = cartCopy[lang];
        await expect(link).toHaveAccessibleName(new RegExp(copy.cartWord + ".*1.*" + copy.itemsWord(1)));
        await expect(link.locator("svg")).toHaveCSS("width", "22px");
        await expect(link).toHaveCSS("height", "44px");
        await expect(link).toHaveCSS("width", "44px");
      };
      await checkCart(page.locator('header a[href$="/cart/"]'));
      if (width === 375) {
        await page.getByTestId("menu-open").click();
        const menu = page.getByRole("dialog");
        // The product page has its own bottom bar, so the tab bar steps aside.
        await expect(page.locator(".tab-bar")).toBeHidden();
        await expect(menu.locator('a[data-category]')).toHaveCount(1);
        await waitForVisualReady(page);
        await page.screenshot({
          path: `screens/menu-filled-${lang}-375.png`,
          animations: "disabled",
        });
        await page.keyboard.press("Escape");
        await expect(menu).toBeHidden();
      }

      // 5. Product page — unavailable
      await page.goto(`/${lang}/products/item/?id=${UNAVAILABLE_PRODUCT.id}`);
      await expect(page.locator("h1")).toContainText(UNAVAILABLE_PRODUCT.name[lang]);
      await waitForVisualReady(page);
      await compareShot(`phase5-product-unavailable-${lang}-${width}.png`, {
        fullPage: true,
        animations: "disabled",
        style: HIDE_STICKY_STYLE,
      });

      // 6. Store-replace dialog
      await page.goto(`/${lang}/products/item/?id=${OTHER_VENDOR_PRODUCT.id}`);
      await expect(page.locator("h1")).toContainText(OTHER_VENDOR_PRODUCT.name[lang]);
      await page.getByRole("button", { name: lang === "ar" ? "أضف للسلة" : "Add to cart" }).first().click();
      await expect(page.locator("dialog[open]")).toBeVisible();
      await waitForVisualReady(page, false);
      await compareShot(`phase5-store-replace-${lang}-${width}.png`, {
        fullPage: false,
        animations: "disabled",
      });

      // 7. Guest cart (below minimum + remove/undo)
      await page.goto(`/${lang}/cart/`);
      await expect(page.getByText(SAMPLE_PRODUCT.name[lang])).toBeVisible();
      await waitForVisualReady(page);
      await compareShot(`phase5-cart-guest-${lang}-${width}.png`, {
        fullPage: true,
        animations: "disabled",
      });
      await assertCleanAxe(page);

      // Remove -> Undo toast
      await page.getByRole("button", { name: lang === "ar" ? "حذف" : "Remove" }).click();
      await expect(page.getByRole("button", { name: lang === "ar" ? "تراجع" : "Undo" })).toBeVisible();
      await waitForVisualReady(page);
      await compareShot(`phase5-cart-undo-${lang}-${width}.png`, {
        fullPage: true,
        animations: "disabled",
      });

      // Empty cart state
      await page.evaluate((k) => localStorage.removeItem(k), GUEST_CART_STORAGE_KEY);
      await page.reload();
      await waitForVisualReady(page);
      await compareShot(`phase5-cart-empty-${lang}-${width}.png`, {
        fullPage: true,
        animations: "disabled",
      });
    });
  }
}
