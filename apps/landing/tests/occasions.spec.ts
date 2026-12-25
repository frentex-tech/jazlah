import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { occasionsCopy } from "../src/content/occasions";

const USER_ID = "22222222-2222-4222-8222-222222222222";
const TYPE_AQIQAH = "5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10";
const PROD_NAEMI = "a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607";
const SIZE_MED = "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7";
const CUT_FRIDGE = "c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f";
const ADDR_1 = "c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f";
const OCC_ID = "0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b";
const ORDER_ID = "7f1e2d3c-4b5a-4968-8776-655443322110";

const occasionTypes = {
  items: [
    {
      id: TYPE_AQIQAH,
      code: "aqiqah",
      name: { ar: "عقيقة", en: "Aqiqah" },
      description: { ar: "ذبيحة المولود", en: "For a newborn" },
      imageUrl: null,
    },
  ],
};

const occasionProducts = {
  items: [
    {
      id: PROD_NAEMI,
      vendor: {
        id: "11111111-2222-4333-8444-555555555555",
        name: { ar: "جزلة", en: "Jazlah" },
      },
      name: { ar: "خروف نعيمي", en: "Naemi lamb" },
      description: { ar: "خروف نعيمي بلدي", en: "Local Naemi lamb" },
      category: {
        id: "c0ffee00-1111-4222-8333-444455556666",
        name: { ar: "ذبائح", en: "Carcasses" },
      },
      meatType: {
        id: "beef0000-1111-4222-8333-444455556666",
        name: { ar: "غنم", en: "Lamb" },
      },
      fulfilment: "both",
      isAvailable: true,
      images: [],
      sizes: [
        {
          id: SIZE_MED,
          approxWeightGrams: 18000,
          priceHalalas: 140000,
          tag: { ar: "وسط", en: "Medium" },
          isAvailable: true,
        },
      ],
      defaultSizeId: SIZE_MED,
      cuttings: [
        {
          cuttingStyleId: CUT_FRIDGE,
          name: { ar: "تقطيع ثلاجة", en: "Fridge cut" },
          extraPriceHalalas: 5000,
        },
      ],
      packagings: [{ packaging: "vacuum", extraPriceHalalas: 5000 }],
      exclusions: [],
      incompatiblePairs: [],
      cookOptions: [],
      minPriceHalalas: 140000,
      ratingAvg: null,
      ratingCount: 0,
      pointsToEarn: 1400,
    },
  ],
};

const availability = {
  covered: true,
  earliestDate: "2027-01-11",
  days: [
    { date: "2027-01-11", status: "available", remaining: 14 },
    { date: "2027-01-12", status: "full", remaining: 0 },
  ],
  arrivalWindows: [
    { start: "08:00", end: "10:00" },
    { start: "12:00", end: "14:00" },
  ],
  pickupPoint: null,
};

const estimateResponse = {
  lines: [
    {
      id: null,
      productId: PROD_NAEMI,
      name: { ar: "خروف نعيمي", en: "Naemi lamb" },
      imageUrl: null,
      size: { id: SIZE_MED, approxWeightGrams: 18000, tag: { ar: "وسط", en: "Medium" } },
      cutting: { id: CUT_FRIDGE, name: { ar: "تقطيع ثلاجة", en: "Fridge cut" } },
      packaging: "vacuum",
      exclusions: [],
      cookDish: null,
      quantity: 2,
      estimateUnitPriceHalalas: 150000,
      unitPriceHalalas: 150000,
      cookExtraHalalas: 0,
      totalHalalas: 300000,
    },
  ],
  breakdown: [
    { kind: "line", label: { ar: "2 × خروف نعيمي", en: "2 × Naemi lamb" }, amountHalalas: 300000 },
    { kind: "delivery", label: { ar: "التوصيل", en: "Delivery" }, amountHalalas: 2500 },
    { kind: "vat", label: { ar: "شامل ضريبة القيمة المضافة 15%", en: "Includes 15% VAT" }, amountHalalas: 39457 },
  ],
  totalHalalas: 302500,
  vatHalalas: 39457,
  depositPct: 30,
  depositHalalas: 90750,
  balanceHalalas: 211750,
  needsQuote: false,
  reviewReason: null,
};

const detailDepositPaid = {
  id: OCC_ID,
  number: "OC-1042",
  status: "deposit_paid",
  type: { id: TYPE_AQIQAH, code: "aqiqah", name: { ar: "عقيقة", en: "Aqiqah" } },
  summary: { ar: "2 × خروف نعيمي", en: "2 × Naemi lamb" },
  hostName: "أبو خالد",
  guestCount: 60,
  carcasses: 2,
  city: { ar: "الرياض", en: "الرياض" },
  eventDate: "2027-01-11",
  window: { start: "12:00", end: "14:00" },
  fulfilment: "delivery",
  address: {
    savedAddressId: ADDR_1,
    label: "البيت",
    city: "الرياض",
    district: "الياسمين",
    text: "الرياض، الياسمين، شارع 12",
    latitude: 24.82,
    longitude: 46.64,
  },
  pickupPoint: null,
  locationNote: null,
  notes: null,
  lines: estimateResponse.lines.map((l) => ({
    ...l,
    id: "e1f20304-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
  })),
  breakdown: estimateResponse.breakdown,
  estimateHalalas: 302500,
  quotedHalalas: 302500,
  totalHalalas: 302500,
  vatHalalas: 39457,
  reviewReason: null,
  changeRequestNote: null,
  quote: {
    carcassUnitHalalas: null,
    servicesHalalas: 0,
    deliveryHalalas: 2500,
    note: null,
    quotedAt: "2027-01-04T09:00:00.000Z",
    expiresAt: "2027-01-06T09:00:00.000Z",
  },
  quoteExpiresAt: "2027-01-06T09:00:00.000Z",
  depositPct: 30,
  depositHalalas: 90750,
  balanceHalalas: 211750,
  paidHalalas: 90750,
  balanceStatus: "due",
  balanceOpensAt: "2027-01-04T09:06:10.000Z",
  balanceDueAt: "2027-01-10T21:00:00.000Z",
  balanceMethod: null,
  payments: [
    {
      part: "deposit",
      status: "paid",
      amountHalalas: 90750,
      refundedHalalas: 0,
      method: "mada",
      paidAt: "2027-01-04T09:06:10.000Z",
      opensAt: null,
    },
    {
      part: "balance",
      status: "due",
      amountHalalas: 211750,
      refundedHalalas: 0,
      method: null,
      paidAt: null,
      opensAt: "2027-01-04T09:06:10.000Z",
    },
  ],
  paymentMethods: ["mada", "card", "cod"],
  refunds: [],
  refundOnCancelHalalas: 90750,
  allowedActions: ["pay_balance", "choose_cod_balance", "cancel"],
  orderId: ORDER_ID,
  orderNumber: "JZ-270104-0007",
  cancelledBy: null,
  cancelReason: null,
  timeline: [
    {
      kind: "created",
      at: "2027-01-04T09:00:00.000Z",
      actor: { type: "customer", name: "أبو خالد" },
      note: null,
    },
  ],
  createdAt: "2027-01-04T09:00:00.000Z",
  updatedAt: "2027-01-04T09:06:10.000Z",
};

async function mockBase(
  page: Page,
  options: { occasions?: boolean; wallet?: boolean; signedIn?: boolean } = {},
) {
  const { occasions = true, wallet = true, signedIn = true } = options;

  await page.route("**/bff/settings/client/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        features: {
          occasions,
          wallet,
          charity: false,
          loyalty: false,
          complaints: false,
          stories: false,
        },
      }),
    }),
  );

  await page.route("**/bff/catalog/settings/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        features: {
          occasions,
          wallet,
          charity: false,
          loyalty: false,
          complaints: false,
          stories: false,
        },
      }),
    }),
  );

  await page.route("**/bff/me/**", (route) =>
    route.fulfill(
      signedIn
        ? {
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              id: USER_ID,
              fullName: "أبو خالد",
              phone: "+966500000001",
            }),
          }
        : {
            status: 401,
            contentType: "application/json",
            body: JSON.stringify({ code: "UNAUTHORIZED" }),
          },
    ),
  );

  await page.route("**/bff/catalog/occasions/types/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(occasionTypes),
    }),
  );

  await page.route("**/bff/occasions/products/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(occasionProducts),
    }),
  );

  await page.route("**/bff/occasions/availability/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(availability),
    }),
  );

  await page.route("**/bff/occasions/estimate/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(estimateResponse),
    }),
  );

  await page.route("**/bff/addresses/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        items: [
          {
            id: ADDR_1,
            label: "البيت",
            city: "الرياض",
            district: "الياسمين",
            street: "شارع 12",
            building: null,
            isDefault: true,
          },
        ],
      }),
    }),
  );
}

test.describe("Occasions", () => {
  test("flag off hides occasions and shows not-found page", async ({ page }) => {
    await mockBase(page, { occasions: false });
    await page.goto("/ar/occasions/");
    await expect(page.getByRole("link", { name: "المناسبات" })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("hub renders types, sequence, CTA, and passes axe", async ({ page }) => {
    await mockBase(page, { occasions: true, signedIn: false });
    await page.goto("/ar/occasions/");
    await expect(
      page.getByRole("heading", { name: occasionsCopy.ar.hub.title }),
    ).toBeVisible();
    await expect(page.getByText("عقيقة")).toBeVisible();
    await expect(
      page.getByRole("link", { name: occasionsCopy.ar.hub.startCta }),
    ).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("hub shows empty types message when list is empty", async ({ page }) => {
    await mockBase(page, { occasions: true, signedIn: false });
    await page.route("**/bff/catalog/occasions/types/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [] }),
      }),
    );
    await page.goto("/ar/occasions/");
    await expect(page.getByText(occasionsCopy.ar.hub.typesEmpty)).toBeVisible();
  });

  test("detail renders allowedActions only and handles payment return redirect from checkout/result", async ({
    page,
  }) => {
    await mockBase(page, { occasions: true, signedIn: true });
    await page.route(`**/bff/orders/${ORDER_ID}/**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: ORDER_ID,
          status: "confirmed",
          occasionRequestId: OCC_ID,
          payment: { status: "failed", occasionPart: "balance" },
        }),
      }),
    );
    await page.route(`**/bff/occasions/${OCC_ID}/**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(detailDepositPaid),
      }),
    );

    await page.goto(`/ar/checkout/result/?orderId=${ORDER_ID}`);
    await page.waitForURL(new RegExp(`/ar/occasions/${OCC_ID}/`));
    await expect(
      page.getByText(occasionsCopy.ar.detail.paymentReturn.failedTitle),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: occasionsCopy.ar.detail.actions.pay_balance }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: occasionsCopy.ar.detail.actions.choose_cod_balance,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: occasionsCopy.ar.detail.actions.cancel }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: occasionsCopy.ar.detail.actions.accept }),
    ).toHaveCount(0);
  });
});
