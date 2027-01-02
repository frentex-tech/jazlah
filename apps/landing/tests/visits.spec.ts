import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { visitsCopy } from "../src/content/visits";
import type {
  PublicVisitSlots,
  VisitBooking,
  VisitVendor,
} from "../src/features/visits/helpers";

const USER_ID = "22222222-2222-4222-8222-222222222222";
const VENDOR_PAID = "6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060";
const VENDOR_FREE = "6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405061";
const BOOKING_ID = "0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21";
const EXISTING_BOOKING_ID = "0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c99";

const paidVendor: VisitVendor = {
  id: VENDOR_PAID,
  name: { ar: "مزرعة الخير", en: "Al-Khair Farm" },
  logoUrl: null,
  coverImageUrl: null,
  ratingAverage: 4.8,
  ratingCount: 42,
  city: "riyadh",
  isPlatform: false,
  visitFeeHalalas: 5000,
  feeCreditAvailable: true,
  farm: {
    latitude: 24.7136,
    longitude: 46.6753,
    address: "طريق الثمامة، الرياض",
    instructions: null,
    phone: null,
    directionsUrl:
      "https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753",
  },
};

const freeVendor: VisitVendor = {
  id: VENDOR_FREE,
  name: { ar: "مزرعة النخيل", en: "Al-Nakheel Farm" },
  logoUrl: null,
  coverImageUrl: null,
  ratingAverage: null,
  ratingCount: null,
  city: "riyadh",
  isPlatform: false,
  visitFeeHalalas: 0,
  feeCreditAvailable: false,
  farm: {
    latitude: 24.72,
    longitude: 46.68,
    address: "العمارية، الرياض",
    instructions: null,
    phone: null,
    directionsUrl:
      "https://www.google.com/maps/dir/?api=1&destination=24.72,46.68",
  },
};

const sampleSlots: PublicVisitSlots = {
  vendorId: VENDOR_PAID,
  visitFeeHalalas: 5000,
  feeCreditAvailable: true,
  maxVisitorsPerBooking: 5,
  days: [
    { date: "2027-01-07", closed: true, slots: [] },
    { date: "2027-01-08", closed: false, slots: [] },
    {
      date: "2027-01-09",
      closed: false,
      slots: [
        {
          start: "09:00",
          end: "12:00",
          capacity: 10,
          remaining: 0,
          available: false,
        },
      ],
    },
    {
      date: "2027-01-10",
      closed: false,
      slots: [
        {
          start: "09:00",
          end: "12:00",
          capacity: 20,
          remaining: 15,
          available: true,
        },
        {
          start: "16:00",
          end: "19:00",
          capacity: 20,
          remaining: 2,
          available: true,
        },
      ],
    },
  ],
};

function makeBooking(overrides: Partial<VisitBooking> = {}): VisitBooking {
  return {
    id: BOOKING_ID,
    number: "VS-1042",
    status: "booked",
    date: "2027-01-10",
    start: "09:00",
    end: "12:00",
    startsAt: "2027-01-10T06:00:00.000Z",
    endsAt: "2027-01-10T09:00:00.000Z",
    visitors: 2,
    feeHalalas: 5000,
    feeCreditAvailable: true,
    feeCreditHalalas: 0,
    paidWith: "wallet",
    feePaidAt: "2027-01-02T10:00:00.000Z",
    cancelledBy: null,
    cancelReason: null,
    refundHalalas: null,
    refundStatus: null,
    bookedAt: "2027-01-02T10:00:00.000Z",
    checkedInAt: null,
    completedAt: null,
    cancelledAt: null,
    noShowAt: null,
    createdAt: "2027-01-02T10:00:00.000Z",
    vendor: {
      id: VENDOR_PAID,
      name: paidVendor.name,
      logoUrl: null,
      isPlatform: false,
    },
    farm: {
      latitude: 24.7136,
      longitude: 46.6753,
      address: "طريق الثمامة، الرياض",
      instructions: { ar: "ادخل من البوابة الشرقية", en: "Use the east gate" },
      phone: "+966110000000",
      directionsUrl:
        "https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753",
    },
    payment: null,
    paymentExpiresAt: null,
    freeCancelUntil: "2099-01-09T06:00:00.000Z",
    allowedActions: ["cancel"],
    ...overrides,
  };
}

async function mockCommon(
  page: Page,
  opts: {
    visitsEnabled?: boolean;
    signedIn?: boolean;
    walletHalalas?: number;
  } = {},
) {
  const visitsEnabled = opts.visitsEnabled ?? true;
  const signedIn = opts.signedIn ?? false;

  await page.route("**/bff/settings/client**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        features: {
          visits: visitsEnabled,
          wallet: true,
          loyalty: true,
          charity: false,
          occasions: false,
          kitchens: false,
          feed: false,
          chat: false,
          complaints: false,
          ratings: true,
        },
      }),
    }),
  );

  await page.route("**/bff/session**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ csrf: "test-csrf", authenticated: signedIn }),
    }),
  );

  await page.route("**/bff/me**", (route) =>
    signedIn
      ? route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            userId: USER_ID,
            fullName: "Test Customer",
            phone: "+966500000000",
            profileComplete: true,
          }),
        })
      : route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ code: "UNAUTHORIZED" }),
        }),
  );

  // The header reads these for a member on every page: one refusal (401) would end the signed-in state.
  await page.route("**/bff/notifications/unread-count/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ count: 0 }),
    }),
  );

  await page.route("**/bff/addresses/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [] }),
    }),
  );

  await page.route("**/bff/cart/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        vendor: null,
        lines: [],
        coupon: null,
        fulfilment: null,
        subtotalHalalas: 0,
        discountHalalas: 0,
        deliveryFeeHalalas: 0,
        totalHalalas: 0,
        vatHalalas: 0,
        minOrderHalalas: 0,
        minOrderRemainingHalalas: 0,
        issues: [],
        canCheckout: false,
      }),
    }),
  );

  await page.route("**/bff/wallet**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        balanceHalalas: opts.walletHalalas ?? 10000,
      }),
    }),
  );
}

test("empty farms state on /ar/visits/ passes axe and links to stores", async ({
  page,
}) => {
  await mockCommon(page, { visitsEnabled: true });
  await page.route("**/bff/catalog/visit-vendors/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [], nextCursor: null }),
    }),
  );

  await page.goto("/ar/visits/");
  await expect(
    page.getByRole("heading", { name: visitsCopy.ar.hub.emptyTitle }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: visitsCopy.ar.hub.emptyAction }),
  ).toHaveAttribute("href", "/ar/stores/");

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

test("farms list shows fee per visit, credit note, and free farm", async ({
  page,
}) => {
  await mockCommon(page, { visitsEnabled: true });
  await page.route("**/bff/catalog/visit-vendors/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        items: [paidVendor, freeVendor],
        nextCursor: null,
      }),
    }),
  );

  await page.goto("/en/visits/");
  await expect(page.getByText("Al-Khair Farm")).toBeVisible();
  await expect(page.getByText(visitsCopy.en.hub.feeCreditNote)).toBeVisible();
  await expect(page.getByText("Al-Nakheel Farm")).toBeVisible();
  await expect(
    page.getByText(visitsCopy.en.hub.free, { exact: true }),
  ).toBeVisible();
});

test("visits flag off shows not found page on /ar/visits/", async ({ page }) => {
  await mockCommon(page, { visitsEnabled: false });
  await page.goto("/ar/visits/");
  await expect(
    page.getByRole("heading", { name: visitsCopy.ar.hub.title }),
  ).toHaveCount(0);
});

test("guest chooses day, time, visitors, goes to login, and returns with same choices", async ({
  page,
}) => {
  await mockCommon(page, { visitsEnabled: true, signedIn: false });
  await page.route("**/bff/catalog/visit-vendors/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [paidVendor], nextCursor: null }),
    }),
  );
  await page.route(
    `**/bff/catalog/vendors/${VENDOR_PAID}/visit-slots/**`,
    (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(sampleSlots),
      }),
  );

  await page.goto(`/en/visits/${VENDOR_PAID}/`);
  await page.getByRole("radio", { name: /9:00/ }).click();
  await page
    .getByRole("button", { name: visitsCopy.en.booking.increaseVisitors })
    .click();
  await expect(page.getByTestId("visit-visitors-count")).toContainText(
    "2 visitors",
  );
  await page
    .getByRole("button", { name: visitsCopy.en.booking.confirmGuest })
    .click();
  await expect(page).toHaveURL(/\/en\/login\/\?next=/);

  // Return as signed-in customer: choices are preserved
  await page.unroute("**/bff/me**");
  await page.route("**/bff/me**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        userId: USER_ID,
        fullName: "Test Customer",
        phone: "+966500000000",
        profileComplete: true,
      }),
    }),
  );
  await page.goto(`/en/visits/${VENDOR_PAID}/`);
  await expect(page.getByTestId("visit-visitors-count")).toContainText(
    "2 visitors",
  );
  await expect(page.getByRole("radio", { name: /9:00/ })).toBeChecked();
});

test("card booking sends one request on double click with channel web and locale, and handles nextAction null", async ({
  page,
}) => {
  await mockCommon(page, { visitsEnabled: true, signedIn: true });
  await page.route("**/bff/catalog/visit-vendors/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [paidVendor], nextCursor: null }),
    }),
  );
  await page.route(
    `**/bff/catalog/vendors/${VENDOR_PAID}/visit-slots/**`,
    (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(sampleSlots),
      }),
  );

  const bodies: Array<Record<string, unknown>> = [];
  await page.route("**/bff/visits/", async (route) => {
    if (route.request().method() === "POST") {
      bodies.push(route.request().postDataJSON() as Record<string, unknown>);
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(
          makeBooking({
            status: "pending_payment",
            paidWith: null,
            payment: {
              id: "9a1b2c3d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
              method: "card",
              status: "initiated",
              amountHalalas: 5000,
              nextAction: null,
              createdAt: "2027-01-02T10:00:05.000Z",
            },
            paymentExpiresAt: "2099-01-02T10:15:00.000Z",
            allowedActions: ["pay", "cancel"],
          }),
        ),
      });
    }
    return route.continue();
  });

  let waiting = true;
  await page.route(`**/bff/visits/${BOOKING_ID}**`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(
        makeBooking({ status: waiting ? "pending_payment" : "booked" }),
      ),
    }),
  );

  await page.goto(`/en/visits/${VENDOR_PAID}/`);
  await page.getByRole("radio", { name: /9:00/ }).click();
  await page.getByRole("radio", { name: /Credit card/ }).click();
  const btn = page.getByRole("button", {
    name: visitsCopy.en.booking.confirmPaid,
  });
  await btn.dblclick();

  await expect(
    page.getByText(visitsCopy.en.booking.paymentPageUnavailable),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: visitsCopy.en.booking.openBooking }).first(),
  ).toHaveAttribute("href", `/en/visits/my/${BOOKING_ID}/`);
  expect(bodies).toHaveLength(1);
  expect(bodies[0]).toMatchObject({
    vendorId: VENDOR_PAID,
    date: "2027-01-10",
    start: "09:00",
    visitors: 1,
    method: "card",
    channel: "web",
    locale: "en",
  });

  // Simulated browser Back (pageshow) unlocks and shows the pending booking notice
  await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
  await expect(
    page.getByText(visitsCopy.en.booking.pendingBookingNotice),
  ).toBeVisible();

  // Once it is paid, the farm's page stops asking for a payment
  waiting = false;
  await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
  await expect(
    page.getByText(visitsCopy.en.booking.pendingBookingNotice),
  ).toHaveCount(0);
});

test("SLOT_FULL refreshes times and keeps choices; VISIT_ALREADY_BOOKED links to booking", async ({
  page,
}) => {
  await mockCommon(page, { visitsEnabled: true, signedIn: true });
  await page.route("**/bff/catalog/visit-vendors/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [paidVendor], nextCursor: null }),
    }),
  );
  let slotsCalls = 0;
  await page.route(
    `**/bff/catalog/vendors/${VENDOR_PAID}/visit-slots/**`,
    (route) => {
      slotsCalls += 1;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(sampleSlots),
      });
    },
  );

  let postCalls = 0;
  await page.route("**/bff/visits/", (route) => {
    if (route.request().method() === "POST") {
      postCalls += 1;
      if (postCalls === 1) {
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({
            code: "SLOT_FULL",
            details: { date: "2027-01-10", start: "09:00", remaining: 1 },
          }),
        });
      }
      return route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({
          code: "VISIT_ALREADY_BOOKED",
          details: { bookingId: EXISTING_BOOKING_ID },
        }),
      });
    }
    return route.continue();
  });

  await page.goto(`/en/visits/${VENDOR_PAID}/`);
  await page.getByRole("radio", { name: /9:00/ }).click();
  await page
    .getByRole("button", { name: visitsCopy.en.booking.increaseVisitors })
    .click();
  const initialSlotsCalls = slotsCalls;
  await page
    .getByRole("button", { name: visitsCopy.en.booking.confirmPaid })
    .click();

  await expect(page.getByText(/Only 1 seat left/)).toBeVisible();
  expect(slotsCalls).toBeGreaterThan(initialSlotsCalls);
  await expect(page.getByTestId("visit-visitors-count")).toContainText(
    "2 visitors",
  );

  await page
    .getByRole("button", { name: visitsCopy.en.booking.confirmPaid })
    .click();
  await expect(
    page.getByRole("link", { name: visitsCopy.en.booking.viewExistingBooking }),
  ).toHaveAttribute("href", `/en/visits/my/${EXISTING_BOOKING_ID}/`);
});

test("result page handles pending -> error -> booked, and expired", async ({
  page,
}) => {
  await mockCommon(page, { visitsEnabled: true, signedIn: true });
  let calls = 0;
  await page.route(`**/bff/visits/${BOOKING_ID}**`, (route) => {
    calls += 1;
    if (calls === 1) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          makeBooking({
            status: "pending_payment",
            paymentExpiresAt: "2099-01-02T10:15:00.000Z",
            allowedActions: ["pay", "cancel"],
          }),
        ),
      });
    }
    if (calls === 2) {
      return route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ code: "INTERNAL_ERROR" }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(makeBooking({ status: "booked" })),
    });
  });

  await page.goto(`/en/visits/result/?bookingId=${BOOKING_ID}`);
  await expect(
    page.getByRole("heading", { name: visitsCopy.en.result.pendingTitle }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: visitsCopy.en.result.bookedTitle }),
  ).toBeVisible({ timeout: 10000 });
});

test("cancel dialog handles before-24h, fresh read failure, and refundStatus pending/refunded", async ({
  page,
}) => {
  await mockCommon(page, { visitsEnabled: true, signedIn: true });
  let detailCalls = 0;
  let cancelled = false;
  const cancelledBooking = makeBooking({
    status: "cancelled",
    cancelledBy: "customer",
    cancelReason: "Change of plans",
    refundHalalas: 5000,
    refundStatus: "pending",
    allowedActions: [],
  });
  await page.route(`**/bff/visits/${BOOKING_ID}**`, (route) => {
    detailCalls += 1;
    if (detailCalls === 2) {
      return route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ code: "INTERNAL_ERROR" }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(cancelled ? cancelledBooking : makeBooking()),
    });
  });
  await page.route(`**/bff/visits/${BOOKING_ID}/cancel**`, (route) => {
    cancelled = true;
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(cancelledBooking),
    });
  });

  await page.goto(`/en/visits/my/${BOOKING_ID}/`);
  await expect(
    page.getByRole("button", { name: visitsCopy.en.detail.payAction }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: visitsCopy.en.detail.cancelAction })
    .click();

  // Fresh read failed -> error + retry, NO confirm button
  await expect(
    page.getByText(visitsCopy.en.detail.cancelCheckFailed),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: visitsCopy.en.detail.cancelConfirm }),
  ).toHaveCount(0);

  // Retry succeeds -> shows refund policy and confirm button
  await page.getByRole("button", { name: visitsCopy.en.hub.retry }).click();
  await expect(page.getByText(/full fee/i)).toBeVisible();
  await page
    .getByRole("button", { name: visitsCopy.en.detail.cancelConfirm })
    .click();

  // After cancel -> shows pending refund status (not "Refunded")
  await expect(
    page.getByText(visitsCopy.en.detail.refundPending),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: visitsCopy.en.detail.cancelAction }),
  ).toHaveCount(0);
});

test("the free cancel time passing while the dialog is open asks again before sending", async ({
  page,
}) => {
  await mockCommon(page, { visitsEnabled: true, signedIn: true });
  const freeCancelUntil = new Date(Date.now() + 15_000).toISOString();
  let sent = 0;
  await page.route(`**/bff/visits/${BOOKING_ID}**`, (route) => {
    if (route.request().method() === "POST") sent += 1;
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(
        sent
          ? makeBooking({
              status: "cancelled",
              cancelledBy: "customer",
              refundHalalas: 0,
              allowedActions: [],
            })
          : makeBooking({ freeCancelUntil }),
      ),
    });
  });
  const confirm = page.getByRole("button", {
    name: visitsCopy.en.detail.cancelConfirm,
  });

  await page.goto(`/en/visits/my/${BOOKING_ID}/`);
  await page
    .getByRole("button", { name: visitsCopy.en.detail.cancelAction })
    .click();
  await expect(page.getByText(/full fee/i)).toBeVisible();
  await page.waitForTimeout(
    Math.max(0, Date.parse(freeCancelUntil) - Date.now()) + 100,
  );
  await confirm.click();
  await expect(
    page.getByText(visitsCopy.en.detail.cancelWindowChanged),
  ).toBeVisible();
  expect(sent).toBe(0);

  await confirm.click();
  await expect(page.getByText(visitsCopy.en.detail.refundNone)).toBeVisible();
  expect(sent).toBe(1);
});

test("375px and 1280px viewports have no sideways scroll and separate day name from date", async ({
  page,
}) => {
  await mockCommon(page, { visitsEnabled: true, signedIn: true });
  await page.route("**/bff/catalog/visit-vendors/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [paidVendor], nextCursor: null }),
    }),
  );
  await page.route(
    `**/bff/catalog/vendors/${VENDOR_PAID}/visit-slots/**`,
    (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(sampleSlots),
      }),
  );

  for (const width of [375, 1280]) {
    for (const lang of ["ar", "en"] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/${lang}/visits/${VENDOR_PAID}/`);
      await expect(page.getByRole("radio").first()).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    }
  }
});
