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
    directionsUrl: "https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753",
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
    directionsUrl: "https://www.google.com/maps/dir/?api=1&destination=24.72,46.68",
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
        { start: "09:00", end: "12:00", capacity: 10, remaining: 0, available: false },
      ],
    },
    {
      date: "2027-01-10",
      closed: false,
      slots: [
        { start: "09:00", end: "12:00", capacity: 20, remaining: 15, available: true },
        { start: "16:00", end: "19:00", capacity: 20, remaining: 2, available: true },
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
      directionsUrl: "https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753",
    },
    payment: null,
    paymentExpiresAt: null,
    freeCancelUntil: "2027-01-09T06:00:00.000Z",
    allowedActions: ["cancel"],
    ...overrides,
  };
}

async function mockCommon(
  page: Page,
  opts: { visitsEnabled?: boolean; signedIn?: boolean; walletHalalas?: number } = {},
) {
  const visitsEnabled = opts.visitsEnabled ?? true;
  const signedIn = opts.signedIn ?? false;

  await page.route("**/bff/settings/client/**", (route) =>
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

  await page.route("**/bff/session/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ csrf: "test-csrf", authenticated: signedIn }),
    }),
  );

  await page.route("**/bff/me/**", (route) =>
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

  await page.route("**/bff/wallet/**", (route) =>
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
      body: JSON.stringify({ items: [paidVendor, freeVendor], nextCursor: null }),
    }),
  );

  await page.goto("/en/visits/");
  await expect(page.getByText("Al-Khair Farm")).toBeVisible();
  await expect(page.getByText(visitsCopy.en.hub.feeCreditNote)).toBeVisible();
  await expect(page.getByText("Al-Nakheel Farm")).toBeVisible();
  await expect(page.getByText(visitsCopy.en.hub.free)).toBeVisible();
});

test("visits flag off shows not found page on /ar/visits/", async ({ page }) => {
  await mockCommon(page, { visitsEnabled: false });
  await page.goto("/ar/visits/");
  await expect(
    page.getByRole("heading", { name: visitsCopy.ar.hub.title }),
  ).toHaveCount(0);
});

test("booking page shows day states and completes wallet booking", async ({
  page,
}) => {
  await mockCommon(page, { visitsEnabled: true, signedIn: true, walletHalalas: 10000 });
  await page.route("**/bff/catalog/visit-vendors/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [paidVendor], nextCursor: null }),
    }),
  );
  await page.route(`**/bff/catalog/vendors/${VENDOR_PAID}/visit-slots/**`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(sampleSlots),
    }),
  );
  await page.route("**/bff/visits", (route) => {
    if (route.request().method() === "POST") {
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(makeBooking()),
      });
    }
    return route.continue();
  });
  await page.route(`**/bff/visits/${BOOKING_ID}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(makeBooking()),
    }),
  );

  await page.goto(`/en/visits/${VENDOR_PAID}/`);
  await expect(page.getByText(visitsCopy.en.booking.dayClosed)).toBeVisible();
  await expect(page.getByText(visitsCopy.en.booking.dayFull)).toBeVisible();
  await expect(page.getByText(visitsCopy.en.booking.dayNoSlots)).toBeVisible();

  await page.getByRole("radio", { name: /9:00/ }).click();
  await page.getByRole("radio", { name: /Wallet/ }).click();
  await page.getByRole("button", { name: visitsCopy.en.booking.confirmWallet }).click();

  await expect(page).toHaveURL(new RegExp(`/en/visits/my/${BOOKING_ID}/`));
  await expect(page.getByText("VS-1042")).toBeVisible();
});

test("result page shows booked confirmation from server", async ({ page }) => {
  await mockCommon(page, { visitsEnabled: true, signedIn: true });
  await page.route(`**/bff/visits/${BOOKING_ID}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(makeBooking()),
    }),
  );

  await page.goto(`/en/visits/result/?bookingId=${BOOKING_ID}`);
  await expect(
    page.getByRole("heading", { name: visitsCopy.en.result.bookedTitle }),
  ).toBeVisible();
  await expect(page.getByText("VS-1042")).toBeVisible();
});
