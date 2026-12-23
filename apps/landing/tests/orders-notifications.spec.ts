import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import path from "node:path";

const ORDER_ACTIVE = "7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b";
const ORDER_DELIVERED = "8f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6c";
const ORDER_CANCELLED = "9f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6d";
const ORDER_FAILED_PAY = "af3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6e";
const NOTIF_1 = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const NOTIF_2 = "bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb";

const vendor = { id: "11111111-1111-4111-8111-111111111111", name: { ar: "ملحمة الجزلة", en: "Al-Jazla Butchery" }, logoUrl: null };
const customer = { id: "22222222-2222-4222-8222-222222222222", fullName: "خالد العتيبي", phone: "+966500000001" };

const baseItem = {
  id: "33333333-3333-4333-8333-333333333333",
  productId: "44444444-4444-4444-8444-444444444444",
  name: { ar: "خروف نعيمي بلدي", en: "Local Naimi Lamb" },
  imageUrl: null,
  size: { id: "55555555-5555-4555-8555-555555555555", approxWeightGrams: 13000, tag: { ar: "وسط (12-14 كجم)", en: "Medium (12-14 kg)" } },
  cutting: { id: "66666666-6666-4666-8666-666666666666", name: { ar: "ثلاجة", en: "Fridge cuts" } },
  packaging: "vacuum",
  exclusions: [{ id: "77777777-7777-4777-8777-777777777777", name: { ar: "بدون شحم", en: "No fat" } }],
  notes: "تقطيع متوسط",
  quantity: 1,
  unitPriceHalalas: 145000,
  totalHalalas: 145000,
};

const baseOrder = {
  orderType: "carcass",
  fulfilment: "delivery",
  fulfilmentDate: "2026-12-25",
  vendor,
  customer,
  paymentMethod: "mada",
  subtotalHalalas: 145000,
  discountHalalas: 0,
  pointsDiscountHalalas: 0,
  deliveryFeeHalalas: 2500,
  vatHalalas: 19239,
  totalHalalas: 147500,
  couponCode: null,
  notes: null,
  internalNote: null,
  cancelReason: null,
  expiresAt: null,
  address: {
    label: "المنزل",
    city: "الرياض",
    district: "الملقا",
    street: "طريق أنس بن مالك",
    building: "12",
    apartment: null,
  },
  pickupPoint: null,
  window: { start: "10:00", end: "14:00" },
  items: [baseItem],
  refunds: [],
  refundableHalalas: 0,
  refundableCardHalalas: 0,
  timeline: [],
  allowedTransitions: [],
  canComplain: false,
  courier: null,
  createdAt: "2026-12-21T08:00:00.000Z",
};

const orderDetails: Record<string, unknown> = {
  [ORDER_ACTIVE]: {
    ...baseOrder,
    id: ORDER_ACTIVE,
    number: "JZ-261221-0042",
    status: "confirmed",
    canCancel: true,
    payment: {
      method: "mada",
      status: "captured",
      paymentId: "88888888-8888-4888-8888-888888888888",
      walletHalalas: 0,
      walletRestoredHalalas: 0,
      walletPaidHalalas: 0,
      cardOrCashPaidHalalas: 147500,
      walletGivenBackHalalas: 0,
      cardLast4: "4242",
    },
    history: [
      { from: null, to: "pending_payment", actorType: "customer", note: null, at: "2026-12-21T08:00:00.000Z" },
      { from: "pending_payment", to: "confirmed", actorType: "system", note: null, at: "2026-12-21T08:02:00.000Z" },
    ],
  },
  [ORDER_DELIVERED]: {
    ...baseOrder,
    id: ORDER_DELIVERED,
    number: "JZ-261218-0011",
    status: "delivered",
    canCancel: false,
    payment: {
      method: "mada",
      status: "captured",
      paymentId: "88888888-8888-4888-8888-888888888889",
      walletHalalas: 0,
      walletRestoredHalalas: 0,
      walletPaidHalalas: 0,
      cardOrCashPaidHalalas: 147500,
      walletGivenBackHalalas: 0,
      cardLast4: "4242",
    },
    history: [
      { from: null, to: "confirmed", actorType: "system", note: null, at: "2026-12-18T08:00:00.000Z" },
      { from: "confirmed", to: "preparing", actorType: "vendor", note: null, at: "2026-12-18T09:00:00.000Z" },
      { from: "preparing", to: "out_for_delivery", actorType: "admin", note: null, at: "2026-12-18T11:00:00.000Z" },
      { from: "out_for_delivery", to: "delivered", actorType: "admin", note: null, at: "2026-12-18T12:30:00.000Z" },
    ],
  },
  [ORDER_CANCELLED]: {
    ...baseOrder,
    id: ORDER_CANCELLED,
    number: "JZ-261215-0007",
    status: "cancelled",
    cancelReason: "غيّرت رأيي",
    canCancel: false,
    payment: {
      method: "mada",
      status: "refunded",
      paymentId: "88888888-8888-4888-8888-88888888888a",
      walletHalalas: 0,
      walletRestoredHalalas: 0,
      walletPaidHalalas: 0,
      cardOrCashPaidHalalas: 0,
      walletGivenBackHalalas: 0,
      cardLast4: "4242",
    },
    history: [
      { from: null, to: "confirmed", actorType: "system", note: null, at: "2026-12-15T08:00:00.000Z" },
      { from: "confirmed", to: "cancelled", actorType: "customer", note: "غيّرت رأيي", at: "2026-12-15T08:20:00.000Z" },
    ],
  },
  [ORDER_FAILED_PAY]: {
    ...baseOrder,
    id: ORDER_FAILED_PAY,
    number: "JZ-261221-0099",
    status: "pending_payment",
    canCancel: true,
    payment: {
      method: "mada",
      status: "failed",
      paymentId: "88888888-8888-4888-8888-88888888888b",
      walletHalalas: 0,
      walletRestoredHalalas: 0,
      walletPaidHalalas: 0,
      cardOrCashPaidHalalas: 0,
      walletGivenBackHalalas: 0,
      cardLast4: null,
    },
    history: [
      { from: null, to: "pending_payment", actorType: "customer", note: null, at: "2026-12-21T08:00:00.000Z" },
    ],
  },
};

const currentSummary = {
  id: ORDER_ACTIVE,
  number: "JZ-261221-0042",
  status: "confirmed",
  orderType: "carcass",
  fulfilment: "delivery",
  fulfilmentDate: "2026-12-25",
  vendor,
  customer,
  paymentMethod: "mada",
  totalHalalas: 147500,
  imageUrl: null,
  itemCount: 2,
  itemNames: [{ ar: "خروف نعيمي بلدي", en: "Local Naimi Lamb" }],
  createdAt: "2026-12-21T08:00:00.000Z",
};

const pastSummary = {
  ...currentSummary,
  id: ORDER_DELIVERED,
  number: "JZ-261218-0011",
  status: "delivered",
  fulfilmentDate: "2026-12-18",
};

async function mockBff(
  page: Page,
  opts: {
    authenticated?: boolean;
    emptyOrders?: boolean;
    unreadCount?: number;
    allRead?: boolean;
  } = {},
) {
  const authenticated = opts.authenticated ?? true;
  let allRead = opts.allRead ?? false;
  let unreadCount = opts.unreadCount ?? 2;

  await page.route("**/bff/**", async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const p = u.pathname.replace(/\/$/, "");
    const json = (data: unknown, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(data),
      });

    if (p === "/bff/session") {
      return json({ csrf: "test-csrf", authenticated });
    }
    if (p === "/bff/settings/client") {
      return json({
        deliveryWindow: { start: "10:00", end: "14:00" },
        bookingHorizonDays: 14,
        minOrderHalalas: 10000,
        deliveryFeeHalalas: 2500,
        codEnabled: true,
        codMaxOrderHalalas: 150000,
        paused: { isPaused: false, messageAr: null, messageEn: null },
        features: {
          wallet: false,
          complaints: false,
          charity: false,
          loyalty: false,
          campaigns: false,
          staffRoles: false,
          vendorStories: false,
          cancellation: false,
          ratings: false,
          finance: false,
          content: false,
        },
        support: { whatsapp: null, phone: null },
      });
    }
    if (p === "/bff/catalog/categories" || p === "/bff/catalog/stores" || p === "/bff/catalog/products") {
      return json({ items: [], nextCursor: null });
    }
    if (p === "/bff/coverage/cities") {
      return json({ items: [] });
    }
    if (!authenticated) {
      return json({ code: "UNAUTHORIZED" }, 401);
    }
    if (p === "/bff/me") {
      return json({
        id: customer.id,
        phone: customer.phone,
        fullName: customer.fullName,
        email: "khalid@example.com",
        profileComplete: true,
        marketingConsent: { granted: false },
      });
    }
    if (p === "/bff/cart") {
      return json({ lines: [], vendor: null, fulfilment: null, coupon: null, totalHalalas: 0 });
    }
    if (p === "/bff/orders" && req.method() === "GET") {
      if (opts.emptyOrders) return json({ items: [], nextCursor: null });
      const scope = u.searchParams.get("scope");
      return json({
        items: scope === "past" ? [pastSummary] : [currentSummary],
        nextCursor: null,
      });
    }
    const orderMatch = p.match(/^\/bff\/orders\/([a-f0-9-]+)$/);
    if (orderMatch && req.method() === "GET") {
      const detail = orderDetails[orderMatch[1]];
      return detail ? json(detail) : json({ code: "NOT_FOUND" }, 404);
    }
    if (p === "/bff/notifications/unread-count") {
      return json({ count: allRead ? 0 : unreadCount });
    }
    if (p === "/bff/notifications" && req.method() === "GET") {
      return json({
        items: [
          {
            id: NOTIF_1,
            type: "confirmed",
            titleAr: "تأكد طلبك",
            titleEn: "Order confirmed",
            bodyAr: "طلبك رقم JZ-261221-0042 تأكد وبنجهزه لك في الموعد.",
            bodyEn: "Your order JZ-261221-0042 is confirmed for your selected date.",
            data: { route: "order", id: ORDER_ACTIVE },
            readAt: allRead ? "2026-12-21T09:00:00.000Z" : null,
            createdAt: "2026-12-21T08:05:00.000Z",
          },
          {
            id: NOTIF_2,
            type: "delivered",
            titleAr: "تم تسليم طلبك",
            titleEn: "Order delivered",
            bodyAr: "نتمنى لك وجبة شهية! تم تسليم طلبك بنجاح.",
            bodyEn: "Enjoy your meal! Your order has been delivered.",
            data: { route: "order", id: ORDER_DELIVERED },
            readAt: "2026-12-18T13:00:00.000Z",
            createdAt: "2026-12-18T12:35:00.000Z",
          },
        ],
        nextCursor: null,
      });
    }
    if (p === "/bff/notifications/read-all" && req.method() === "POST") {
      allRead = true;
      unreadCount = 0;
      return route.fulfill({ status: 204 });
    }
    if (/^\/bff\/notifications\/[a-f0-9-]+\/read$/.test(p) && req.method() === "POST") {
      unreadCount = Math.max(0, unreadCount - 1);
      return route.fulfill({ status: 204 });
    }
    return json({ code: "NOT_FOUND" }, 404);
  });
}

async function checkAxe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

function shotPath(name: string) {
  const dir = path.join(process.cwd(), "screens");
  mkdirSync(dir, { recursive: true });
  return path.join(dir, `${name}.png`);
}

test.describe("Phase 7: Orders and Notifications", () => {
  test("unauthenticated user on /ar/orders/ is redirected to login", async ({ page }) => {
    await mockBff(page, { authenticated: false });
    await page.goto("/ar/orders/");
    await page.waitForURL(/\/ar\/login\//);
    expect(page.url()).toContain("next=");
  });

  for (const lang of ["ar", "en"] as const) {
    for (const width of [375, 1440] as const) {
      test(`orders list current/past + axe (${lang} ${width})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await mockBff(page);
        await page.goto(`/${lang}/orders/`);
        await expect(page.getByText("JZ-261221-0042")).toBeVisible();
        await checkAxe(page);
        await page.screenshot({ path: shotPath(`orders-list-${lang}-${width}`), fullPage: true });

        // Switch to Past tab
        const pastTab = page.getByRole("tab", { name: lang === "ar" ? "السابقة" : "Past" });
        await pastTab.click();
        await expect(page.getByText("JZ-261218-0011")).toBeVisible();
      });

      test(`orders empty state (${lang} ${width})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await mockBff(page, { emptyOrders: true });
        await page.goto(`/${lang}/orders/`);
        await expect(
          page.getByText(lang === "ar" ? "لا توجد طلبات بعد" : "No orders yet"),
        ).toBeVisible();
        await checkAxe(page);
        await page.screenshot({ path: shotPath(`orders-empty-${lang}-${width}`), fullPage: true });
      });

      test(`order detail active + delivered + cancelled + payment-failed (${lang} ${width})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await mockBff(page);

        // By its number, as every link writes it; the ones below come in by the id and move to the number.
        await page.goto(`/${lang}/orders/JZ-261221-0042/`);
        await expect(page.getByText("JZ-261221-0042")).toBeVisible();
        await checkAxe(page);
        await page.screenshot({ path: shotPath(`order-detail-active-${lang}-${width}`), fullPage: true });

        await page.goto(`/${lang}/orders/${ORDER_DELIVERED}/`);
        await expect(page.getByText("JZ-261218-0011")).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`/${lang}/orders/JZ-261218-0011/$`));
        await page.screenshot({ path: shotPath(`order-detail-delivered-${lang}-${width}`), fullPage: true });

        await page.goto(`/${lang}/orders/${ORDER_CANCELLED}/`);
        await expect(page.getByText("JZ-261215-0007")).toBeVisible();
        await page.screenshot({ path: shotPath(`order-detail-cancelled-${lang}-${width}`), fullPage: true });

        await page.goto(`/${lang}/orders/${ORDER_FAILED_PAY}/`);
        await expect(
          page.getByRole("link", { name: lang === "ar" ? "إعادة محاولة الدفع" : "Retry payment" }),
        ).toBeVisible();
        await page.screenshot({ path: shotPath(`order-detail-retry-${lang}-${width}`), fullPage: true });
      });

      test(`notifications inbox + mark all read + axe (${lang} ${width})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await mockBff(page);
        await page.goto(`/${lang}/notifications/`);
        await expect(page.getByTestId("header-notifications-count")).toHaveText("2");
        await expect(
          page.getByText(lang === "ar" ? "تأكد طلبك" : "Order confirmed"),
        ).toBeVisible();
        await checkAxe(page);
        await page.screenshot({ path: shotPath(`notifications-${lang}-${width}`), fullPage: true });

        await page
          .getByRole("button", { name: lang === "ar" ? "تحديد الكل كمقروء" : "Mark all as read" })
          .click();
        await expect(page.getByTestId("header-notifications-count")).toHaveText("");
      });
    }
  }
});
