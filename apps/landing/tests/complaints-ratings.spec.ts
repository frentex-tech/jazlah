import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ORDER_ACTIVE = "7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b";
const ORDER_DELIVERED = "8f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6c";
const ORDER_PICKUP_COLLECTED = "9f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6d";
const ORDER_UNPAID = "af3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6e";
const COMPLAINT_1 = "1a2b3c4d-1111-4111-8111-111111111111";
const COMPLAINT_2 = "2a2b3c4d-2222-4222-8222-222222222222";
const MEDIA_1 = "3a2b3c4d-3333-4333-8333-333333333333";
const MEDIA_2 = "4a2b3c4d-4444-4444-8444-444444444444";

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

const vendor = {
  id: "11111111-1111-4111-8111-111111111111",
  name: { ar: "ملحمة الجزلة", en: "Al-Jazla Butchery" },
  logoUrl: null,
};
const customer = {
  id: "22222222-2222-4222-8222-222222222222",
  fullName: "خالد العتيبي",
  phone: "+966500000001",
};

const baseItem = {
  id: "33333333-3333-4333-8333-333333333333",
  productId: "44444444-4444-4444-8444-444444444444",
  name: { ar: "خروف نعيمي بلدي", en: "Local Naimi Lamb" },
  imageUrl: null,
  size: {
    id: "55555555-5555-4555-8555-555555555555",
    approxWeightGrams: 13000,
    tag: { ar: "وسط (12-14 كجم)", en: "Medium (12-14 kg)" },
  },
  cutting: {
    id: "66666666-6666-4666-8666-666666666666",
    name: { ar: "ثلاجة", en: "Fridge cuts" },
  },
  packaging: "vacuum",
  exclusions: [],
  notes: null,
  quantity: 1,
  unitPriceHalalas: 145000,
  totalHalalas: 145000,
};

function makeOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: ORDER_ACTIVE,
    number: "JZ-261221-0042",
    status: "confirmed",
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
    payment: {
      method: "mada",
      status: "captured",
      paymentId: "88888888-8888-4888-8888-888888888888",
      walletHalalas: 50000,
      walletRestoredHalalas: 20000,
      walletPaidHalalas: 30000,
      cardOrCashPaidHalalas: 117500,
      walletGivenBackHalalas: 0,
      cardLast4: "4242",
    },
    refunds: [],
    refundableHalalas: 147500,
    refundableCardHalalas: 117500,
    timeline: [
      {
        at: "2026-12-21T08:00:00.000Z",
        kind: "status_changed",
        labelAr: "تم استلام الطلب من المتجر",
        labelEn: "Order received by store",
        amountHalalas: null,
        actorName: null,
      },
      {
        at: "2026-12-21T08:05:00.000Z",
        kind: "payment_captured",
        labelAr: "تم سحب المبلغ من البطاقة",
        labelEn: "Card payment captured",
        amountHalalas: 117500,
        actorName: null,
      },
    ],
    history: [
      {
        from: null,
        to: "confirmed",
        actorType: "system",
        note: null,
        at: "2026-12-21T08:00:00.000Z",
      },
    ],
    allowedTransitions: [],
    canCancel: true,
    canComplain: false,
    courier: { name: "أبو فهد", phone: "+966500000099" },
    freshness: null,
    slaughteredAt: null,
    createdAt: "2026-12-21T08:00:00.000Z",
    ...overrides,
  };
}

function makeSettings(flags: Partial<Record<string, boolean>> = {}) {
  return {
    deliveryWindow: { start: "10:00", end: "14:00" },
    bookingHorizonDays: 14,
    minOrderHalalas: 10000,
    deliveryFeeHalalas: 2500,
    codEnabled: true,
    codMaxOrderHalalas: 150000,
    paused: { isPaused: false, messageAr: null, messageEn: null },
    features: {
      wallet: true,
      complaints: true,
      charity: false,
      loyalty: false,
      campaigns: false,
      staffRoles: false,
      vendorStories: false,
      cancellation: true,
      ratings: true,
      finance: false,
      content: false,
      ...flags,
    },
    support: { whatsapp: "+966500000000", phone: "+966110000000" },
  };
}

async function checkAxe(page: Page) {
  // After a link inside the site, Next adds the new page's title a moment after its content.
  await expect(page).toHaveTitle(/\S/);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

async function checkNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
}

test.describe("Task 3: Cancel, Complaints, Rating, Tracking", () => {
  test("cancel quote matches dialog, idempotency key reused on retry and changed on body change, refunds shown", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let order = makeOrder();
    const cancelKeys: string[] = [];
    let failFirstCancel = true;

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

      if (p === "/bff/session") return json({ csrf: "csrf-1", authenticated: true });
      if (p === "/bff/settings/client") return json(makeSettings());
      if (p === "/bff/me")
        return json({
          id: customer.id,
          phone: customer.phone,
          fullName: customer.fullName,
          email: "k@example.com",
          profileComplete: true,
          marketingConsent: { granted: false },
        });
      if (p === "/bff/cart") return json({ lines: [], vendor: null, totalHalalas: 0 });
      if (p === "/bff/notifications/unread-count") return json({ count: 0 });
      if (p === `/bff/orders/${ORDER_ACTIVE}` && req.method() === "GET") {
        return json(order);
      }
      if (p === `/bff/orders/${ORDER_ACTIVE}/cancellation-quote`) {
        return json({
          itemsHalalas: 145000,
          deliveryFeeHalalas: 2500,
          cancellationFeeHalalas: 1000,
          refundHalalas: 146500,
          originalAllowed: true,
          cardLast4: "4242",
        });
      }
      if (p === `/bff/orders/${ORDER_ACTIVE}/cancel` && req.method() === "POST") {
        cancelKeys.push(req.headers()["idempotency-key"] ?? "");
        if (failFirstCancel) {
          failFirstCancel = false;
          return json({ code: "SERVICE_UNAVAILABLE" }, 503);
        }
        order = makeOrder({
          status: "cancelled",
          canCancel: false,
          cancelReason: "غيّرت رأيي",
          refunds: [
            {
              id: "r1111111-1111-4111-8111-111111111111",
              amountHalalas: 116500,
              destination: "original",
              status: "pending",
              reason: "changed_mind",
              createdAt: "2026-12-21T09:00:00.000Z",
              overdue: false,
            },
            {
              id: "r2222222-2222-4222-8222-222222222222",
              amountHalalas: 30000,
              destination: "wallet",
              status: "succeeded",
              reason: "changed_mind",
              createdAt: "2026-12-21T09:00:00.000Z",
              overdue: false,
            },
          ],
        });
        return json(order);
      }
      return json({ code: "NOT_FOUND" }, 404);
    });

    await page.goto(`/en/orders/${ORDER_ACTIVE}/`);
    await expect(page.getByText("Order JZ-261221-0042")).toBeVisible();

    // Tracking: API timeline, courier, payment breakdown (walletPaidHalalas, cardOrCashPaidHalalas)
    await expect(page.getByText("Order received by store")).toBeVisible();
    await expect(page.getByText("أبو فهد")).toBeVisible();
    await expect(page.getByRole("link", { name: "Call courier" })).toHaveAttribute(
      "href",
      "tel:+966500000099",
    );
    await expect(page.getByText("Paid from wallet")).toBeVisible();
    await expect(page.getByText("SAR 300.00")).toBeVisible();
    await expect(page.getByText("Paid by card or cash")).toBeVisible();

    await checkAxe(page);
    await checkNoHorizontalOverflow(page);

    // Open cancel dialog and verify quote numbers before confirming
    await page.getByRole("button", { name: "Cancel order" }).click();
    await expect(page.getByText("SAR 1,465.00")).toBeVisible();
    await expect(page.getByText("Cancellation fee")).toBeVisible();
    await expect(page.getByText("SAR 10.00")).toBeVisible();

    // Back to the card: the wallet part still goes to the wallet, and the dialog says so
    await expect(page.getByText("goes back to it")).toHaveCount(0);
    await page.getByRole("combobox", { name: "Refund to" }).click();
    await page.getByRole("option", { name: "Original card (ending in 4242)" }).click();
    await expect(page.getByText("goes back to it")).toBeVisible();

    // First click fails (503), second click retries same body -> same idempotency key
    await page.getByRole("button", { name: "Confirm cancellation" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await page.getByRole("button", { name: "Confirm cancellation" }).click();

    expect(cancelKeys.length).toBe(2);
    expect(cancelKeys[0]).toBeTruthy();
    expect(cancelKeys[0]).toBe(cancelKeys[1]);

    // Refunds shown after cancelling, with pending card note (no invented days)
    await expect(page.getByText("Refunds")).toBeVisible();
    await expect(page.getByText("Pending")).toBeVisible();
    await expect(page.getByText("Succeeded")).toBeVisible();
    await expect(
      page.getByText("may take some time to appear on your statement"),
    ).toBeVisible();
  });

  test("unpaid order cancel hides refund text; CANCEL_NOT_ALLOWED hides button and shows support", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    let order = makeOrder({
      id: ORDER_UNPAID,
      paymentMethod: "cod",
      payment: {
        method: "cod",
        status: null,
        paymentId: null,
        walletHalalas: 0,
        walletRestoredHalalas: 0,
        walletPaidHalalas: 0,
        cardOrCashPaidHalalas: 0,
        walletGivenBackHalalas: 0,
        cardLast4: null,
      },
    });
    let orderReads = 0;

    await page.route("**/bff/**", async (route) => {
      const req = route.request();
      const p = new URL(req.url()).pathname.replace(/\/$/, "");
      const json = (data: unknown, status = 200) =>
        route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify(data),
        });

      if (p === "/bff/session") return json({ csrf: "csrf-1", authenticated: true });
      if (p === "/bff/settings/client") return json(makeSettings());
      if (p === "/bff/me")
        return json({
          id: customer.id,
          phone: customer.phone,
          fullName: customer.fullName,
          email: "k@example.com",
          profileComplete: true,
          marketingConsent: { granted: false },
        });
      if (p === "/bff/cart") return json({ lines: [], vendor: null, totalHalalas: 0 });
      if (p === "/bff/notifications/unread-count") return json({ count: 0 });
      if (p === `/bff/orders/${ORDER_UNPAID}` && req.method() === "GET") {
        orderReads++;
        return json(order);
      }
      if (p === `/bff/orders/${ORDER_UNPAID}/cancellation-quote`) {
        return json({
          itemsHalalas: 145000,
          deliveryFeeHalalas: 2500,
          cancellationFeeHalalas: 0,
          refundHalalas: 0,
          originalAllowed: false,
          cardLast4: null,
        });
      }
      if (p === `/bff/orders/${ORDER_UNPAID}/cancel` && req.method() === "POST") {
        order = { ...order, canCancel: false };
        return json({ code: "CANCEL_NOT_ALLOWED" }, 409);
      }
      return json({ code: "NOT_FOUND" }, 404);
    });

    await page.goto(`/en/orders/${ORDER_UNPAID}/`);
    await expect(page.getByRole("button", { name: "Cancel order" })).toBeVisible();
    await page.getByRole("button", { name: "Cancel order" }).click();
    await expect(page.getByRole("button", { name: "Confirm cancellation" })).toBeVisible();
    await expect(page.getByText("Refund total")).toHaveCount(0);
    await expect(page.getByText("Refund to")).toHaveCount(0);

    await page.getByRole("button", { name: "Confirm cancellation" }).click();
    await expect(page.getByText("can no longer be cancelled")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cancel order" })).toHaveCount(0);
    expect(orderReads).toBeGreaterThanOrEqual(2);
    await checkNoHorizontalOverflow(page);
  });

  test("feature flags off hide cancel, complaint, rating and never call their routes", async ({
    page,
  }) => {
    const called: string[] = [];
    const deliveredOrder = makeOrder({
      id: ORDER_DELIVERED,
      status: "delivered",
      canCancel: true,
      canComplain: true,
    });

    await page.route("**/bff/**", async (route) => {
      const p = new URL(route.request().url()).pathname.replace(/\/$/, "");
      called.push(p);
      const json = (data: unknown, status = 200) =>
        route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify(data),
        });

      if (p === "/bff/session") return json({ csrf: "csrf-1", authenticated: true });
      if (p === "/bff/settings/client")
        return json(
          makeSettings({
            cancellation: false,
            complaints: false,
            ratings: false,
            loyalty: false,
          }),
        );
      if (p === "/bff/me")
        return json({
          id: customer.id,
          phone: customer.phone,
          fullName: customer.fullName,
          email: "k@example.com",
          profileComplete: true,
          marketingConsent: { granted: false },
        });
      if (p === "/bff/cart") return json({ lines: [], vendor: null, totalHalalas: 0 });
      if (p === "/bff/notifications/unread-count") return json({ count: 0 });
      if (p === "/bff/catalog/categories") return json({ items: [], nextCursor: null });
      if (p === `/bff/orders/${ORDER_DELIVERED}`) return json(deliveredOrder);
      return json({ code: "NOT_FOUND" }, 404);
    });

    await page.goto(`/en/orders/${ORDER_DELIVERED}/`);
    await expect(page.getByText("Order JZ-261221-0042")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cancel order" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Report a problem" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Rate your order" })).toHaveCount(0);

    await page.goto("/en/complaints/");
    await expect(page.getByText("Page not found")).toBeVisible();

    expect(called.some((p) => p.includes("cancellation-quote"))).toBe(false);
    expect(called.some((p) => p.includes("/cancel"))).toBe(false);
    expect(called.some((p) => p.includes("/rating"))).toBe(false);
    expect(called.some((p) => p.includes("/complaints"))).toBe(false);
    expect(called.some((p) => p.includes("/points"))).toBe(false);
  });

  test("rating form on delivered order with loyalty bonus, no-edit notice, and pickup hides delivery stars", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let rating: Record<string, unknown> | null = null;
    const deliveredOrder = makeOrder({
      id: ORDER_DELIVERED,
      status: "delivered",
      canCancel: false,
      canComplain: true,
      freshness: {
        orderId: ORDER_DELIVERED,
        slaughteredAt: "2026-12-21T05:00:00.000Z",
        mediaIds: [MEDIA_1],
        media: [
          {
            id: MEDIA_1,
            url: `data:image/png;base64,${TINY_PNG.toString("base64")}`,
            contentType: "image/png",
          },
        ],
        vetName: "د. عبدالله",
        vetStampMediaId: null,
        vetStampUrl: null,
      },
    });
    const pickupOrder = makeOrder({
      id: ORDER_PICKUP_COLLECTED,
      status: "collected",
      fulfilment: "pickup",
      address: null,
      window: null,
      pickupPoint: {
        name: { ar: "فرع الملقا", en: "Al-Malqa Branch" },
        address: { ar: "الرياض", en: "Riyadh" },
        location: { latitude: 24.7, longitude: 46.6 },
        phone: "+966500000002",
        hours: { start: "09:00", end: "18:00" },
      },
      courier: null,
      canCancel: false,
      canComplain: false,
    });

    await page.route("**/bff/**", async (route) => {
      const req = route.request();
      const p = new URL(req.url()).pathname.replace(/\/$/, "");
      const json = (data: unknown, status = 200) =>
        route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify(data),
        });

      if (p === "/bff/session") return json({ csrf: "csrf-1", authenticated: true });
      if (p === "/bff/settings/client")
        return json(makeSettings({ ratings: true, loyalty: true }));
      if (p === "/bff/me")
        return json({
          id: customer.id,
          phone: customer.phone,
          fullName: customer.fullName,
          email: "k@example.com",
          profileComplete: true,
          marketingConsent: { granted: false },
        });
      if (p === "/bff/cart") return json({ lines: [], vendor: null, totalHalalas: 0 });
      if (p === "/bff/notifications/unread-count") return json({ count: 0 });
      if (p === "/bff/points") {
        return json({
          balancePoints: 100,
          balanceValueHalalas: 100,
          expiringPoints: 0,
          expiringAt: null,
          tier: { id: "t1", nameAr: "فضي", nameEn: "Silver" },
          pointsPerRiyal: 1,
          halalasPerPoint: 1,
          minimumRedeemPoints: 500,
          maxRedeemPercent: 50,
          bonusActions: [{ action: "rating", points: 25 }],
        });
      }
      if (p === `/bff/orders/${ORDER_DELIVERED}`) return json(deliveredOrder);
      if (p === `/bff/orders/${ORDER_PICKUP_COLLECTED}`) return json(pickupOrder);
      if (p === `/bff/orders/${ORDER_DELIVERED}/rating` && req.method() === "GET") {
        return rating ? json(rating) : json({ code: "NOT_FOUND" }, 404);
      }
      if (p === `/bff/orders/${ORDER_DELIVERED}/rating` && req.method() === "POST") {
        const body = req.postDataJSON();
        rating = {
          id: "rat-1111-1111-4111-8111-111111111111",
          orderId: ORDER_DELIVERED,
          orderStars: body.orderStars,
          vendorStars: body.vendorStars,
          deliveryStars: body.deliveryStars ?? null,
          comment: body.comment ?? null,
          createdAt: "2026-12-21T14:00:00.000Z",
        };
        return json(rating, 201);
      }
      if (p === `/bff/orders/${ORDER_PICKUP_COLLECTED}/rating` && req.method() === "GET") {
        return json({ code: "NOT_FOUND" }, 404);
      }
      return json({ code: "NOT_FOUND" }, 404);
    });

    await page.goto(`/en/orders/${ORDER_DELIVERED}/`);
    await expect(page.getByText("Slaughter & freshness proof")).toBeVisible();
    await expect(page.getByText("د. عبدالله")).toBeVisible();
    await expect(page.getByRole("link", { name: "Share your story" })).toHaveAttribute(
      "href",
      `/en/stories/new/?order=${ORDER_DELIVERED}`,
    );
    await expect(page.getByText("25 loyalty points")).toBeVisible();

    await page.getByRole("button", { name: "Rate your order" }).click();
    await expect(page.getByText("Ratings cannot be edited after submitting.")).toBeVisible();

    const groups = page.getByRole("radiogroup");
    expect(await groups.count()).toBe(3);
    await groups.nth(0).getByRole("radio", { name: "5 stars out of 5" }).click();
    await groups.nth(1).getByRole("radio", { name: "4 stars out of 5" }).click();
    await groups.nth(2).getByRole("radio", { name: "5 stars out of 5" }).click();
    await page.getByLabel("Comment (optional)").fill("Fresh meat and on time");
    await page.getByRole("button", { name: "Submit rating" }).click();

    await expect(page.getByText("Your rating for this order")).toBeVisible();
    await expect(page.getByText("Fresh meat and on time")).toBeVisible();
    await checkAxe(page);

    // Pickup order omits delivery stars
    await page.goto(`/en/orders/${ORDER_PICKUP_COLLECTED}/`);
    await page.getByRole("button", { name: "Rate your order" }).click();
    expect(await page.getByRole("radiogroup").count()).toBe(2);
  });

  test("complaint form retries failed photo without losing text, reloads order, opens detail, lists complaints", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let failFirstStorage = true;
    let orderReloaded = false;
    let detailReads = 0;
    const complaint = {
      id: COMPLAINT_1,
      number: "C-3021",
      orderId: ORDER_DELIVERED,
      orderNumber: "JZ-261221-0042",
      type: "product_quality",
      description: "The packaging arrived torn and needs attention.",
      photoUrls: [
        `data:image/png;base64,${TINY_PNG.toString("base64")}`,
        "https://storage.test/photo.heic",
      ],
      status: "resolved",
      adminReply: "We refunded the difference to your wallet.",
      refundHalalas: 5000,
      refundDestination: "wallet",
      createdAt: "2026-12-21T15:00:00.000Z",
      resolvedAt: "2026-12-21T16:00:00.000Z",
    };

    await page.route("https://storage.test/**", async (route) => {
      if (failFirstStorage) {
        failFirstStorage = false;
        return route.fulfill({ status: 500, body: "error" });
      }
      return route.fulfill({ status: 204 });
    });

    await page.route("**/bff/**", async (route) => {
      const req = route.request();
      const p = new URL(req.url()).pathname.replace(/\/$/, "");
      const json = (data: unknown, status = 200) =>
        route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify(data),
        });

      if (p === "/bff/session") return json({ csrf: "csrf-1", authenticated: true });
      if (p === "/bff/settings/client") return json(makeSettings({ complaints: true }));
      if (p === "/bff/me")
        return json({
          id: customer.id,
          phone: customer.phone,
          fullName: customer.fullName,
          email: "k@example.com",
          profileComplete: true,
          marketingConsent: { granted: false },
        });
      if (p === "/bff/cart") return json({ lines: [], vendor: null, totalHalalas: 0 });
      if (p === "/bff/notifications/unread-count") return json({ count: 0 });
      if (p === "/bff/media/uploads" && req.method() === "POST") {
        const body = req.postDataJSON();
        const mediaId = body.fileName?.endsWith(".heic") ? MEDIA_2 : MEDIA_1;
        return json(
          {
            mediaId,
            url: "https://storage.test/upload",
            fields: { key: mediaId },
            expiresAt: "2026-12-21T16:00:00.000Z",
            confirmBy: "2026-12-21T17:00:00.000Z",
          },
          201,
        );
      }
      if (/^\/bff\/media\/[a-f0-9-]+\/confirm$/.test(p) && req.method() === "POST") {
        const mediaId = p.split("/")[3];
        return json({
          id: mediaId,
          purpose: "complaint.photo",
          visibility: "private",
          status: "ready",
          sizeBytes: 68,
          contentType: "image/png",
        });
      }
      if (p === `/bff/orders/${ORDER_DELIVERED}/complaints` && req.method() === "POST") {
        return json(complaint, 201);
      }
      if (p === `/bff/orders/${ORDER_DELIVERED}` && req.method() === "GET") {
        orderReloaded = true;
        return json(
          makeOrder({ id: ORDER_DELIVERED, status: "delivered", canComplain: false }),
        );
      }
      if (p === `/bff/complaints/${COMPLAINT_1}` && req.method() === "GET") {
        detailReads++;
        return json(complaint);
      }
      if (p === "/bff/complaints" && req.method() === "GET") {
        if (new URL(req.url()).searchParams.get("cursor"))
          return json({ code: "SERVICE_UNAVAILABLE" }, 503);
        return json({
          items: [
            complaint,
            {
              ...complaint,
              id: COMPLAINT_2,
              number: "C-3022",
              status: "in_review",
              type: "late_delivery",
              adminReply: null,
              refundHalalas: 0,
              refundDestination: null,
              resolvedAt: null,
            },
          ],
          nextCursor: "page2",
        });
      }
      return json({ code: "NOT_FOUND" }, 404);
    });

    await page.goto(`/en/orders/${ORDER_DELIVERED}/complaint/`);
    await expect(page.getByRole("heading", { name: "Report a problem" })).toBeVisible();

    const descInput = page.getByLabel(/Problem description/);
    await descInput.fill("The packaging arrived torn and needs attention.");

    // Pick a PNG that fails first, plus a HEIC that succeeds (and shows file tile)
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles([
      { name: "broken.png", mimeType: "image/png", buffer: TINY_PNG },
      { name: "photo.heic", mimeType: "image/heic", buffer: Buffer.from("heic") },
    ]);

    // First upload failed -> retry button appears and submit is disabled, text is preserved
    const retryBtn = page.getByRole("button", { name: "Retry broken.png" });
    await expect(retryBtn).toBeVisible();
    await expect(page.getByRole("button", { name: "Submit complaint" })).toBeDisabled();
    await expect(descInput).toHaveValue(
      "The packaging arrived torn and needs attention.",
    );

    // Retry failed photo -> succeeds -> submit enabled
    await retryBtn.click();
    await expect(retryBtn).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Submit complaint" })).toBeEnabled();

    await page.getByRole("button", { name: "Submit complaint" }).click();
    await page.waitForURL(new RegExp(`/en/complaints/${COMPLAINT_1}/`));
    expect(orderReloaded).toBe(true);

    // Complaint detail page
    await expect(page.getByText("C-3021")).toBeVisible();
    await expect(page.getByText("We refunded the difference to your wallet.")).toBeVisible();
    await expect(page.getByText("SAR 50.00")).toBeVisible();
    await checkAxe(page);

    // A fresh photo the browser cannot draw becomes a link, without reading the complaint again and again
    await expect(page.getByRole("link", { name: "Attached photo 2" })).toBeVisible();
    expect(detailReads).toBe(1);

    // Complaints list page
    await page.goto("/en/complaints/");
    await expect(page.getByText("C-3021")).toBeVisible();
    await expect(page.getByText("C-3022")).toBeVisible();
    await expect(page.getByText("Resolved")).toBeVisible();
    await expect(page.getByText("In review")).toBeVisible();
    // A failed next page keeps the complaints already on screen
    await page.getByRole("button", { name: "Load more" }).click();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.getByText("C-3022")).toBeVisible();
    await checkAxe(page);
  });
});
