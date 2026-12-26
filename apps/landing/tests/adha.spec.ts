import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { components } from "@jazlah/api-client";
import { adhaCopy } from "../src/content/adha";
import { products } from "../src/content/products";
import { systemCopy } from "../src/content/system";
import { ordersCopy } from "../src/content/orders";

type OrderDto = components["schemas"]["OrderResponseDto"];
type MeDto = components["schemas"]["CustomerMeResponseDto"];

const VENDOR_ID = "22222222-2222-4222-8222-222222222201";
const CATEGORY_ID = "33333333-3333-4333-8333-333333333301";
const PROD_ADHA = "77777777-7777-4777-8777-777777777701";
const SIZE_ID = "55555555-5555-4555-8555-555555555501";
const CUT_ALLOWED = "88888888-8888-4888-8888-888888888801";
const CUT_BLOCKED = "88888888-8888-4888-8888-888888888802";
const SLOT_FULL = "a1b2c3d4-0000-4000-8000-000000000001";
const SLOT_OPEN = "a1b2c3d4-0000-4000-8000-000000000002";
const ORDER_ID = "99999999-9999-4999-8999-999999999901";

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

const seasonFixture = {
  hijriYear: 1448,
  phase: "early",
  bookingOpensAt: "2027-04-25T21:00:00.000Z",
  earlyBookingEndsAt: "2027-05-05T20:59:59.000Z",
  lastBookingDate: "2027-05-15",
  eidDate: "2027-05-16",
  cancelUntilHoursBefore: 48,
  days: [
    {
      date: "2027-05-16",
      label: { ar: "يوم العيد", en: "Eid day" },
      hijriDay: 10,
      methods: "both",
      cookingAllowed: false,
      slots: [
        { start: "07:00", end: "11:00" },
        { start: "13:00", end: "17:00" },
      ],
    },
  ],
};

const adhaProduct = {
  id: PROD_ADHA,
  name: { ar: "أضحية نعيمي", en: "Naeemi Adha" },
  description: { ar: "أضحية مطابقة للشروط الشرعية", en: "Sharia-compliant sacrifice" },
  images: [],
  minPriceHalalas: 165000,
  isAvailable: true,
  fulfilment: "both",
  orderType: "adha",
  dishId: null,
  dish: null,
  servesPeople: null,
  cookReadyDate: null,
  readyInMinutes: null,
  cookOptions: [],
  cookAvailability: null,
  ratingAvg: null,
  ratingCount: 0,
  vendor: { id: VENDOR_ID, name: { ar: "جزلة", en: "Jazla" } },
  category: { id: CATEGORY_ID, name: { ar: "الأضاحي", en: "Adha" }, slug: "adha" },
  defaultSizeId: SIZE_ID,
  sizes: [
    {
      id: SIZE_ID,
      tag: { ar: "كبير", en: "Large" },
      approxWeightGrams: 24000,
      priceHalalas: 165000,
      isAvailable: true,
    },
  ],
  cuttings: [
    { cuttingStyleId: CUT_ALLOWED, name: { ar: "أرباع", en: "Quarters" }, extraPriceHalalas: 0 },
    { cuttingStyleId: CUT_BLOCKED, name: { ar: "مفروم", en: "Minced" }, extraPriceHalalas: 0 },
  ],
  packagings: [],
  exclusions: [],
  incompatiblePairs: [],
};

const adhaOrderFixture: OrderDto = {
  id: ORDER_ID,
  number: "JZ-270510-0042",
  status: "confirmed",
  orderType: "adha",
  fulfilment: "delivery",
  fulfilmentDate: "2027-05-16",
  window: { start: "13:00", end: "17:00" },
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
  items: [],
  subtotalHalalas: 165000,
  discountHalalas: 0,
  pointsDiscountHalalas: 0,
  serviceFeeHalalas: 0,
  deliveryFeeHalalas: 2500,
  totalHalalas: 167500,
  paidHalalas: 167500,
  cashToCollectHalalas: 0,
  vatHalalas: 21848,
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
    cardOrCashPaidHalalas: 167500,
    walletGivenBackHalalas: 0,
    cardLast4: "4242",
  },
  refunds: [],
  refundableHalalas: 167500,
  refundableCardHalalas: 167500,
  canCancel: true,
  canComplain: false,
  cancelReason: null,
  notes: null,
  history: [],
  timeline: [],
  freshness: null,
  cookingJob: null,
  createdAt: "2027-05-10T10:00:00.000Z",
  adha: {
    slotId: SLOT_OPEN,
    slotStart: "13:00",
    slotEnd: "17:00",
    cancelUntil: "2027-05-14T10:00:00.000Z",
  },
};

async function mockBase(page: Page, adhaEnabled: boolean, signedIn = false) {
  await page.route(/\/bff\/settings\/client\/?(\?|$)/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        features: {
          kitchens: false,
          adha: adhaEnabled,
          charity: false,
          wallet: true,
          loyalty: false,
          cancellation: true,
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
  await page.route(/\/bff\/catalog\/categories\/?(\?|$)/, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) }),
  );
  await page.route(/\/bff\/catalog\/vendors\/?(\?|$)/, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [], nextCursor: null }) }),
  );
  await page.route(/\/bff\/session\/?(\?|$)/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ authenticated: signedIn, csrf: "test-csrf-token" }),
    }),
  );
  await page.route(/\/bff\/me\/?(\?|$)/, (route) =>
    signedIn
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(meFixture) })
      : route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ code: "UNAUTHORIZED" }) }),
  );
}

test.describe("Eid al-Adha season", () => {
  test("flag off hides /adha/ and shows not-found", async ({ page }) => {
    await mockBase(page, false);
    await page.goto("/ar/adha/");
    await expect(page.getByRole("link", { name: "الأضاحي" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: systemCopy.ar.notFound.title })).toBeVisible();
  });

  test("NOT_FOUND season shows calm empty state and no header link", async ({ page }) => {
    await mockBase(page, true);
    await page.route("**/bff/catalog/adha-season/**", (route) =>
      route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "NOT_FOUND" }) }),
    );
    await page.goto("/ar/adha/");
    await expect(page.getByText(adhaCopy.ar.noSeason.title)).toBeVisible();
    await expect(page.getByRole("link", { name: "الأضاحي" })).toHaveCount(0);
  });

  test("active season page shows year, phase, dates, slots, products, and passes axe", async ({ page }) => {
    await mockBase(page, true);
    await page.route("**/bff/catalog/adha-season/**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(seasonFixture) }),
    );
    await page.route("**/bff/catalog/products/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            {
              id: PROD_ADHA,
              name: adhaProduct.name,
              coverUrl: null,
              minPriceHalalas: 165000,
              isAvailable: true,
              fulfilment: "both",
              orderType: "adha",
              dishId: null,
              dish: null,
              servesPeople: null,
              cookReadyDate: null,
              readyInMinutes: null,
              ratingAvg: null,
              ratingCount: 0,
              vendor: adhaProduct.vendor,
              category: adhaProduct.category,
            },
          ],
          nextCursor: null,
        }),
      }),
    );

    await page.goto("/ar/adha/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("1448");
    await expect(page.getByText(adhaCopy.ar.phases.early)).toBeVisible();
    await expect(page.getByText("يوم العيد", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("أضحية نعيمي")).toBeVisible();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("a signed-out answer does not leave the Adha days loading forever", async ({ page }) => {
    await mockBase(page, true);
    await page.route(new RegExp(`/bff/catalog/products/${PROD_ADHA}/?(\\?|$)`), (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(adhaProduct) }),
    );
    // The 401 lands while the days are still on their way, as on a slow connection.
    let daysAsked!: () => void;
    const daysPending = new Promise<void>((resolve) => (daysAsked = resolve));
    const signedOut = page.waitForResponse(/\/bff\/me\/?(\?|$)/);
    await page.route(/\/bff\/me\/?(\?|$)/, async (route) => {
      await daysPending;
      await route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ code: "UNAUTHORIZED" }) });
    });
    await page.route(/\/bff\/catalog\/adha-season\/days\/?(\?|$)/, async (route) => {
      daysAsked();
      await signedOut;
      await new Promise((resolve) => setTimeout(resolve, 300));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ vendorId: VENDOR_ID, phase: "direct", days: [] }),
      });
    });

    await page.goto(`/ar/products/${PROD_ADHA}/`);
    await expect(page.getByText(adhaCopy.ar.noDaysOpen).first()).toBeVisible();
  });

  test("Adha product page blocks disallowed cut, disables full slot, and handles code-only ADHA_CART_ISOLATED", async ({ page }) => {
    await mockBase(page, true, true);
    await page.route(/\/bff\/cart\/?(\?|$)/, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          vendor: null,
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
      }),
    );
    await page.route(new RegExp(`/bff/catalog/products/${PROD_ADHA}/?(\\?|$)`), (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(adhaProduct) }),
    );
    await page.route(/\/bff\/catalog\/adha-season\/?(\?|$)/, (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(seasonFixture) }),
    );
    await page.route(/\/bff\/catalog\/adha-season\/days\/?(\?|$)/, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          vendorId: VENDOR_ID,
          phase: "direct",
          days: [
            {
              date: "2027-05-16",
              label: { ar: "يوم العيد", en: "Eid day" },
              hijriDay: 10,
              methods: "both",
              cookingAllowed: false,
              capacity: 50,
              remaining: 12,
              isAvailable: true,
              slots: [
                { id: SLOT_FULL, start: "07:00", end: "11:00", capacity: 30, remaining: 0, isAvailable: false },
                { id: SLOT_OPEN, start: "13:00", end: "17:00", capacity: 20, remaining: 12, isAvailable: true },
              ],
              cuts: [
                { cutId: CUT_ALLOWED, name: { ar: "أرباع", en: "Quarters" }, available: true, unavailableReason: null },
                {
                  cutId: CUT_BLOCKED,
                  name: { ar: "مفروم", en: "Minced" },
                  available: false,
                  unavailableReason: { ar: "هذا التقطيع غير متاح في هذا اليوم", en: "This cut is not available on this day" },
                },
              ],
            },
          ],
        }),
      }),
    );

    const bodies: Array<Record<string, unknown>> = [];
    await page.route(/\/bff\/cart\/items\/?(\?|$)/, async (route) => {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      bodies.push(body);
      if (!body.replaceCart) {
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({ code: "ADHA_CART_ISOLATED" }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          vendor: adhaProduct.vendor,
          orderType: "adha",
          lines: [],
          subtotalHalalas: 165000,
          discountHalalas: 0,
          deliveryFeeHalalas: 0,
          totalHalalas: 165000,
          vatHalalas: 21522,
          minOrderRemainingHalalas: 0,
          issues: [],
          canCheckout: true,
          coupon: null,
          fulfilment: null,
        }),
      });
    });

    await page.goto(`/ar/products/item/?id=${PROD_ADHA}`);
    await expect(page.getByText("هذا التقطيع غير متاح في هذا اليوم").first()).toBeVisible();
    await expect(page.locator(`input[value="${SLOT_FULL}"]`)).toBeDisabled();

    // Selecting blocked cut disables add-to-cart
    await page.getByText("مفروم", { exact: true }).click();
    await expect(page.getByRole("button", { name: products.ar.addToCart })).toBeDisabled();

    // Selecting allowed cut re-enables add-to-cart
    await page.getByText("أرباع", { exact: true }).click();
    await page.locator(`input[value="${SLOT_OPEN}"]`).check({ force: true });
    await page.getByRole("button", { name: products.ar.addToCart }).click();

    await expect(page.getByRole("dialog")).toContainText(adhaCopy.ar.isolation.message);
    await page.getByRole("button", { name: adhaCopy.ar.isolation.confirm }).click();
    await expect.poll(() => bodies.length).toBe(2);
    expect(bodies[1]?.replaceCart).toBe(true);
  });

  test("Adha order page shows slot, cancelUntil, and handles ADHA_CANCEL_WINDOW_CLOSED", async ({ page }) => {
    await mockBase(page, true, true);
    await page.route(new RegExp(`/bff/orders/${ORDER_ID}/?(\\?|$)`), (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(adhaOrderFixture) }),
    );
    await page.route(new RegExp(`/bff/orders/${ORDER_ID}/cancellation-quote/?(\\?|$)`), (route) =>
      route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ code: "ADHA_CANCEL_WINDOW_CLOSED" }),
      }),
    );

    await page.goto(`/ar/orders/${ORDER_ID}/`);
    await expect(page.getByText(adhaCopy.ar.order.slotLabel)).toBeVisible();
    await expect(page.getByText(/يمكنك الإلغاء حتى/)).toBeVisible();

    await page.getByRole("button", { name: ordersCopy.ar.cancel.button }).click();
    await expect(page.getByText(adhaCopy.ar.order.cancelWindowClosed)).toBeVisible();
  });
});
