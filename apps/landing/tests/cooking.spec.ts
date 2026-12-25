import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { components } from "@jazlah/api-client";
import { cookingCopy } from "../src/content/cooking";
import { products } from "../src/content/products";
import { systemCopy } from "../src/content/system";

type OrderDto = components["schemas"]["OrderResponseDto"];
type MeDto = components["schemas"]["CustomerMeResponseDto"];

const DISH_MANDI = "11111111-1111-4111-8111-111111111101";
const DISH_KABSA = "11111111-1111-4111-8111-111111111102";
const VENDOR_ID = "22222222-2222-4222-8222-222222222201";
const CATEGORY_ID = "33333333-3333-4333-8333-333333333301";
const PROD_COOKED = "44444444-4444-4444-8444-444444444401";
const PROD_RAW = "44444444-4444-4444-8444-444444444402";
const SIZE_ID = "55555555-5555-4555-8555-555555555501";
const ORDER_ID = "66666666-6666-4666-8666-666666666601";

const meFixture: MeDto = {
  userId: "u1",
  phone: "+966500000001",
  audience: "customer",
  organisationId: null,
  sessionId: "sess-1",
  fullName: "أحمد العتيبي",
  email: null,
  preferredLanguage: "ar",
  profileComplete: true,
  marketingConsent: { granted: false, changedAt: null },
};

const cookedCard = {
  id: PROD_COOKED,
  name: { ar: "مندي لحم بلدي", en: "Local lamb mandi" },
  coverUrl: null,
  minPriceHalalas: 35000,
  isAvailable: true,
  fulfilment: "delivery",
  orderType: "cooked",
  dishId: DISH_MANDI,
  dish: { id: DISH_MANDI, name: { ar: "مندي", en: "Mandi" } },
  servesPeople: 4,
  cookReadyDate: "2026-12-26",
  readyInMinutes: 120,
  ratingAvg: null,
  ratingCount: 0,
  vendor: { id: VENDOR_ID, name: { ar: "جزلة", en: "Jazla" } },
  category: { id: CATEGORY_ID, name: { ar: "أطباق", en: "Dishes" }, slug: "dishes" },
};

const rawProduct = {
  id: PROD_RAW,
  name: { ar: "نعيمي بلدي", en: "Local Naeemi" },
  description: { ar: "ذبيحة طازجة", en: "Fresh carcass" },
  images: [],
  minPriceHalalas: 150000,
  isAvailable: true,
  fulfilment: "both",
  orderType: "ready_meat",
  dishId: null,
  dish: null,
  servesPeople: null,
  cookReadyDate: "2026-12-26",
  readyInMinutes: 120,
  cookOptions: [
    {
      dishId: DISH_KABSA,
      name: { ar: "كبسة", en: "Kabsa" },
      servesPeople: 6,
      extraPriceHalalas: 6000,
    },
  ],
  cookAvailability: { earliestDate: "2026-12-26", sameDayCutoff: "18:00" },
  ratingAvg: null,
  ratingCount: 0,
  vendor: { id: VENDOR_ID, name: { ar: "جزلة", en: "Jazla" } },
  category: { id: CATEGORY_ID, name: { ar: "ذبايح", en: "Livestock" }, slug: "livestock" },
  defaultSizeId: SIZE_ID,
  sizes: [
    {
      id: SIZE_ID,
      tag: { ar: "وسط", en: "Medium" },
      approxWeightGrams: 18000,
      priceHalalas: 150000,
      isAvailable: true,
    },
  ],
  cuttings: [],
  packagings: [],
  exclusions: [],
  incompatiblePairs: [],
};

const cookingOrderFixture: OrderDto = {
  id: ORDER_ID,
  number: "JZ-261224-0042",
  status: "preparing",
  orderType: "cooked",
  fulfilment: "delivery",
  fulfilmentDate: "2026-12-26",
  window: { start: "16:00", end: "20:00" },
  vendor: { id: VENDOR_ID, name: { ar: "جزلة", en: "Jazla" }, phone: null, location: null, city: null },
  customer: { id: "u1", name: "أحمد العتيبي", phone: "+966500000001" },
  address: {
    label: "المنزل",
    location: { latitude: 24.7136, longitude: 46.6753 },
    city: "الرياض",
    district: "النرجس",
    street: "شارع 1",
    building: "12",
    shortNationalAddress: null,
    driverInstructions: null,
  },
  pickupPoint: null,
  courier: null,
  items: [
    {
      id: "item-1",
      productId: PROD_RAW,
      name: { ar: "نعيمي بلدي", en: "Local Naeemi" },
      imageUrl: null,
      quantity: 1,
      unitPriceHalalas: 156000,
      totalHalalas: 156000,
      size: { id: SIZE_ID, tag: { ar: "وسط", en: "Medium" }, approxWeightGrams: 18000 },
      cutting: null,
      packaging: null,
      exclusions: [],
      cook: { id: DISH_KABSA, name: { ar: "كبسة", en: "Kabsa" } },
      notes: null,
    },
  ],
  subtotalHalalas: 156000,
  discountHalalas: 0,
  pointsDiscountHalalas: 0,
  serviceFeeHalalas: 0,
  deliveryFeeHalalas: 2500,
  totalHalalas: 158500,
  paidHalalas: 158500,
  cashToCollectHalalas: 0,
  vatHalalas: 20674,
  couponCode: null,
  internalNote: null,
  expiresAt: null,
  occasionRequestId: null,
  allowedTransitions: [],
  paymentMethod: "mada",
  payment: {
    paymentId: "pay-1",
    method: "mada",
    status: "captured",
    walletHalalas: 0,
    walletRestoredHalalas: 0,
    walletPaidHalalas: 0,
    cardOrCashPaidHalalas: 158500,
    walletGivenBackHalalas: 0,
    cardLast4: "4242",
  },
  refunds: [],
  refundableHalalas: 158500,
  refundableCardHalalas: 158500,
  canCancel: false,
  canComplain: false,
  cancelReason: null,
  notes: null,
  history: [],
  timeline: [],
  freshness: null,
  adha: null,
  createdAt: "2026-12-25T10:00:00.000Z",
  cookingJob: {
    stage: "cooking",
    kitchenName: { ar: "مطبخ الريان", en: "Al Rayyan Kitchen" },
    dueAt: "2026-12-26T13:00:00.000Z",
    stages: [
      { stage: "preparing", at: "2026-12-26T06:10:00.000Z" },
      { stage: "at_kitchen", at: "2026-12-26T08:05:00.000Z" },
      { stage: "cooking", at: "2026-12-26T09:40:00.000Z" },
      { stage: "ready", at: null },
      { stage: "on_the_way", at: null },
    ],
    job: null,
  },
};

async function mockBase(page: Page, kitchensEnabled: boolean) {
  await page.route("**/bff/settings/client/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        features: {
          kitchens: kitchensEnabled,
          adha: false,
          charity: false,
          wallet: false,
          loyalty: false,
          cancellation: false,
          complaints: false,
          ratings: false,
        },
        paused: { isPaused: false, messageAr: null, messageEn: null },
        deliveryWindow: { start: "16:00", end: "20:00" },
        bookingHorizonDays: 7,
        minOrderHalalas: 0,
        deliveryFeeHalalas: 2500,
        codEnabled: true,
        codMaxOrderHalalas: null,
      }),
    }),
  );
  await page.route("**/bff/catalog/categories/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) }),
  );
  await page.route("**/bff/catalog/vendors/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [], nextCursor: null }) }),
  );
  await page.route("**/bff/me/**", (route) =>
    route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ code: "UNAUTHORIZED" }) }),
  );
  await page.route("**/bff/session/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ csrfToken: "test-csrf" }) }),
  );
}

test.describe("Kitchens & cooked dishes", () => {
  test("flag off hides /dishes/ and shows not-found", async ({ page }) => {
    await mockBase(page, false);
    await page.goto("/ar/dishes/");
    await expect(page.getByRole("link", { name: "أطباق مطبوخة" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: systemCopy.ar.notFound.title })).toBeVisible();
  });

  test("dishes page lists chips, filters by dish, shows card details, and passes axe", async ({ page }) => {
    await mockBase(page, true);
    await page.route("**/bff/catalog/dishes/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            { id: DISH_MANDI, name: { ar: "مندي", en: "Mandi" }, servesPeople: 4 },
            { id: DISH_KABSA, name: { ar: "كبسة", en: "Kabsa" }, servesPeople: 6 },
          ],
        }),
      }),
    );
    await page.route("**/bff/catalog/products/**", (route) => {
      const url = new URL(route.request().url());
      const dishId = url.searchParams.get("dishId");
      const items = dishId === DISH_KABSA ? [] : [cookedCard];
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items, nextCursor: null }),
      });
    });

    await page.goto("/ar/dishes/");
    await expect(page.getByRole("heading", { level: 1, name: cookingCopy.ar.title })).toBeVisible();
    await expect(page.getByText("مندي لحم بلدي")).toBeVisible();
    await expect(page.getByText("يكفي 4 أشخاص")).toBeVisible();

    await page.getByRole("button", { name: "كبسة" }).click();
    await expect(page.getByText(cookingCopy.ar.empty.title)).toBeVisible();

    await page.getByRole("button", { name: cookingCopy.ar.empty.clearFilter }).click();
    await expect(page.getByText("مندي لحم بلدي")).toBeVisible();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("cook it for me updates price and handles code-only COOKING_CART_ISOLATED dialog", async ({ page }) => {
    await mockBase(page, true);
    await page.route("**/bff/me/**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(meFixture) }),
    );
    await page.route("**/bff/cart/**", (route) => {
      if (route.request().method() === "GET") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            vendor: { id: VENDOR_ID, name: { ar: "جزلة", en: "Jazla" } },
            orderType: "ready_meat",
            lines: [],
            subtotalHalalas: 0,
            discountHalalas: 0,
            deliveryFeeHalalas: 0,
            totalHalalas: 0,
            vatHalalas: 0,
            minOrderRemainingHalalas: 0,
            issues: [],
            canCheckout: false,
            coupon: null,
            fulfilment: null,
          }),
        });
      }
      return route.continue();
    });
    await page.route(`**/bff/catalog/products/${PROD_RAW}/**`, (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(rawProduct) }),
    );

    const bodies: Array<Record<string, unknown>> = [];
    await page.route("**/bff/cart/items/**", async (route) => {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      bodies.push(body);
      if (!body.replaceCart) {
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({ code: "COOKING_CART_ISOLATED" }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          vendor: { id: VENDOR_ID, name: { ar: "جزلة", en: "Jazla" } },
          orderType: "cooked",
          lines: [],
          subtotalHalalas: 156000,
          discountHalalas: 0,
          deliveryFeeHalalas: 2500,
          totalHalalas: 158500,
          vatHalalas: 20674,
          minOrderRemainingHalalas: 0,
          issues: [],
          canCheckout: true,
          coupon: null,
          fulfilment: null,
        }),
      });
    });

    await page.goto(`/ar/products/item/?id=${PROD_RAW}`);
    await expect(page.getByRole("heading", { name: cookingCopy.ar.cookForMe.heading })).toBeVisible();
    await page.getByText("كبسة").click();
    await expect(page.getByTestId("product-display-price")).toContainText("1,560");

    await page.getByRole("button", { name: products.ar.addToCart }).click();
    await expect(page.getByRole("dialog")).toContainText(cookingCopy.ar.isolation.message);
    await page.getByRole("button", { name: cookingCopy.ar.isolation.confirm }).click();

    await expect.poll(() => bodies.length).toBe(2);
    expect(bodies[0]?.cookDishId).toBe(DISH_KABSA);
    expect(bodies[0]?.replaceCart).toBe(false);
    expect(bodies[1]?.cookDishId).toBe(DISH_KABSA);
    expect(bodies[1]?.replaceCart).toBe(true);
  });

  test("order page shows cookingJob five stages and kitchen name, and hides them when cancelled", async ({ page }) => {
    await mockBase(page, true);
    await page.route("**/bff/me/**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(meFixture) }),
    );
    await page.route(`**/bff/orders/${ORDER_ID}/**`, (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(cookingOrderFixture) }),
    );

    await page.goto(`/ar/orders/${ORDER_ID}/`);
    await expect(page.getByText("مطبخ الريان")).toBeVisible();
    await expect(page.getByText(cookingCopy.ar.order.stages.preparing)).toBeVisible();
    await expect(page.getByText(cookingCopy.ar.order.stages.cooking)).toBeVisible();
    await expect(page.getByText("كبسة")).toBeVisible();

    await page.route(`**/bff/orders/${ORDER_ID}/**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...cookingOrderFixture,
          status: "cancelled",
          cookingJob: { ...cookingOrderFixture.cookingJob!, stage: "cancelled" },
        }),
      }),
    );
    await page.reload();
    await expect(page.getByRole("list", { name: cookingCopy.ar.order.heading })).toHaveCount(0);
  });
});
