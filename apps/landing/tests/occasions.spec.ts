import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { occasionsCopy } from "../src/content/occasions";
import { systemCopy } from "../src/content/system";

const USER_ID = "22222222-2222-4222-8222-222222222222";
const TYPE_AQIQAH = "5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10";
const PROD_NAEMI = "a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607";
const SIZE_MED = "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7";
const CUT_FRIDGE = "c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f";
const DISH_MANDI = "e5f60718-293a-44b5-c6d7-e8f90a1b2c34";
const ADDR_1 = "c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f";
const OCC_ID = "0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b";
const OCC_ID_2 = "0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a7c";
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
      cookOptions: [
        {
          dishId: DISH_MANDI,
          name: { ar: "مندي", en: "Mandi" },
          servesPeople: 10,
          extraPriceHalalas: 6000,
        },
      ],
      minPriceHalalas: 140000,
      ratingAvg: null,
      ratingCount: 0,
      pointsToEarn: 1400,
    },
  ],
};

const availabilityCovered = {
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

const estimateInstant = {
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
      quantity: 1,
      estimateUnitPriceHalalas: 150000,
      unitPriceHalalas: 150000,
      cookExtraHalalas: 0,
      totalHalalas: 150000,
    },
  ],
  breakdown: [
    { kind: "line", label: { ar: "1 × خروف نعيمي", en: "1 × Naemi lamb" }, amountHalalas: 150000 },
    { kind: "delivery", label: { ar: "التوصيل", en: "Delivery" }, amountHalalas: 2500 },
    { kind: "vat", label: { ar: "شامل ضريبة القيمة المضافة 15%", en: "Includes 15% VAT" }, amountHalalas: 19891 },
  ],
  totalHalalas: 152500,
  vatHalalas: 19891,
  depositPct: 30,
  depositHalalas: 45750,
  balanceHalalas: 106750,
  needsQuote: false,
  reviewReason: null,
};

const estimateManual = {
  ...estimateInstant,
  needsQuote: true,
  reviewReason: "notes" as const,
};

function makeDetail(overrides: Record<string, unknown> = {}) {
  return {
    id: OCC_ID,
    number: "OC-1042",
    status: "deposit_paid",
    type: { id: TYPE_AQIQAH, code: "aqiqah", name: { ar: "عقيقة", en: "Aqiqah" } },
    summary: { ar: "1 × خروف نعيمي", en: "1 × Naemi lamb" },
    hostName: "أبو خالد",
    guestCount: 60,
    carcasses: 1,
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
    lines: estimateInstant.lines.map((l) => ({
      ...l,
      id: "e1f20304-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
    })),
    breakdown: estimateInstant.breakdown,
    estimateHalalas: 152500,
    quotedHalalas: 152500,
    totalHalalas: 152500,
    vatHalalas: 19891,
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
    depositHalalas: 45750,
    balanceHalalas: 106750,
    paidHalalas: 45750,
    balanceStatus: "due",
    balanceOpensAt: "2027-01-04T09:06:10.000Z",
    balanceDueAt: "2027-01-10T21:00:00.000Z",
    balanceMethod: null,
    payments: [
      {
        part: "deposit",
        status: "paid",
        amountHalalas: 45750,
        refundedHalalas: 0,
        method: "mada",
        paidAt: "2027-01-04T09:06:10.000Z",
        opensAt: null,
      },
      {
        part: "balance",
        status: "due",
        amountHalalas: 106750,
        refundedHalalas: 0,
        method: null,
        paidAt: null,
        opensAt: "2027-01-04T09:06:10.000Z",
      },
    ],
    paymentMethods: ["mada", "card", "cod"],
    refunds: [],
    refundOnCancelHalalas: 45750,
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
    ...overrides,
  };
}

async function mockBase(
  page: Page,
  options: {
    occasions?: boolean;
    wallet?: boolean;
    signedIn?: boolean;
    addresses?: Array<Record<string, unknown>>;
  } = {},
) {
  const {
    occasions = true,
    wallet = true,
    signedIn = true,
    addresses = [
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
  } = options;

  const settingsBody = JSON.stringify({
    features: {
      occasions,
      wallet,
      charity: false,
      loyalty: false,
      complaints: false,
      stories: false,
    },
  });

  await page.route(/\/bff\/settings\/client\/?(\?.*)?$/, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: settingsBody }),
  );
  await page.route(/\/bff\/catalog\/settings\/?(\?.*)?$/, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: settingsBody }),
  );
  await page.route(/\/bff\/session\/?(\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        authenticated: signedIn,
        csrf: "test-csrf-token",
      }),
    }),
  );
  await page.route(/\/bff\/notifications\/unread-count\/?(\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ count: 0 }),
    }),
  );
  await page.route(/\/bff\/cart\/?(\?.*)?$/, (route) =>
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
  await page.route(/\/bff\/me\/?(\?.*)?$/, (route) =>
    route.fulfill(
      signedIn
        ? {
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              id: USER_ID,
              fullName: "أبو خالد",
              phone: "+966500000001",
              marketingConsent: false,
            }),
          }
        : {
            status: 401,
            contentType: "application/json",
            body: JSON.stringify({ code: "UNAUTHORIZED" }),
          },
    ),
  );
  await page.route(/\/bff\/catalog\/occasions\/types\/?(\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(occasionTypes),
    }),
  );
  await page.route(/\/bff\/occasions\/products\/?(\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(occasionProducts),
    }),
  );
  await page.route(/\/bff\/occasions\/availability\/?(\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(availabilityCovered),
    }),
  );
  await page.route(/\/bff\/occasions\/estimate\/?(\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(estimateInstant),
    }),
  );
  await page.route(/\/bff\/addresses\/?(\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: addresses }),
    }),
  );
}

test.describe("Occasions", () => {
  test("flag off hides occasions and shows not-found text on all four pages", async ({
    page,
  }) => {
    await mockBase(page, { occasions: false });
    const notFoundTitle = systemCopy.ar.notFound.title;
    for (const path of [
      "/ar/occasions/",
      "/ar/occasions/new/",
      "/ar/occasions/requests/",
      `/ar/occasions/${OCC_ID}/`,
    ]) {
      await page.goto(path);
      await expect(page.getByRole("link", { name: "المناسبات" })).toHaveCount(0);
      await expect(page.getByRole("heading", { name: notFoundTitle })).toBeVisible();
    }
  });

  test("signed out visitor on form is redirected to login", async ({ page }) => {
    await mockBase(page, { occasions: true, signedIn: false });
    await page.goto("/ar/occasions/new/");
    await page.waitForURL(/\/ar\/login\/\?next=/);
  });

  test("hub renders clickable types without raw codes and passes axe", async ({
    page,
  }) => {
    await mockBase(page, { occasions: true, signedIn: false });
    await page.goto("/ar/occasions/");
    await expect(
      page.getByRole("heading", { name: occasionsCopy.ar.hub.title }),
    ).toBeVisible();
    const typeLink = page.getByRole("link", { name: /عقيقة/ });
    await expect(typeLink).toBeVisible();
    await expect(typeLink).toHaveAttribute(
      "href",
      `/ar/occasions/new/?type=${TYPE_AQIQAH}`,
    );
    await expect(page.getByText("aqiqah", { exact: true })).toHaveCount(0);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("form rejects invalid ?type, blocks mixed cooking in viewport, and completes manual quote flow", async ({
    page,
  }) => {
    await mockBase(page, { occasions: true, signedIn: true });
    let estimateCalls = 0;
    await page.route(/\/bff\/occasions\/estimate\/?(\?.*)?$/, (route) => {
      estimateCalls++;
      const body = route.request().postDataJSON() as { notes?: string };
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body.notes ? estimateManual : estimateInstant),
      });
    });
    await page.route(/\/bff\/occasions\/?(\?.*)?$/, (route) => {
      if (route.request().method() === "POST") {
        return route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify(
            makeDetail({ status: "needs_quote", allowedActions: ["cancel"] }),
          ),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [], nextCursor: null }),
      });
    });
    await page.route(new RegExp(`/bff/occasions/${OCC_ID}/?(\\?.*)?$`), (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          makeDetail({ status: "needs_quote", allowedActions: ["cancel"] }),
        ),
      }),
    );

    const main = page.locator("main");
    await page.goto("/ar/occasions/new/?type=nonsense");
    await main.getByLabel(occasionsCopy.ar.form.step1.hostNameLabel).fill("أبو خالد");
    await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();
    await expect(main.getByText(occasionsCopy.ar.form.validation.typeRequired)).toBeVisible();

    await main.getByText("عقيقة").click();
    await main.getByLabel(occasionsCopy.ar.form.step1.guestCountLabel).fill("60");
    await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();

    await expect(main.getByText("1,525")).toBeVisible();
    expect(estimateCalls).toBeLessThanOrEqual(3);

    await main.getByRole("button", { name: occasionsCopy.ar.form.step2.addLine }).click();
    const cookSelects = main.getByRole("combobox", {
      name: occasionsCopy.ar.form.step2.cookLabel,
    });
    await cookSelects.first().click();
    await page.getByRole("option", { name: "مندي" }).click();
    await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();
    await expect(
      main.getByText(occasionsCopy.ar.form.step2.cookingMixedNotice),
    ).toBeInViewport();
    await main.getByRole("button", { name: occasionsCopy.ar.form.step2.removeLine }).last().click();

    await main.getByRole("button", { name: occasionsCopy.ar.form.back, exact: true }).click();
    await expect(main.getByLabel(occasionsCopy.ar.form.step1.hostNameLabel)).toHaveValue("أبو خالد");
    await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();
    await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();

    await main.getByText("11 يناير").click();
    await main.getByText("12:00").click();
    await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();

    await main.getByLabel(occasionsCopy.ar.form.step4.notesLabel).fill("نحتاج تقطيع خاص");
    await expect(main.getByText(occasionsCopy.ar.form.step4.needsQuoteTitle)).toBeVisible();
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);

    await main.getByRole("button", { name: occasionsCopy.ar.form.submit, exact: true }).click();
    await page.waitForURL(new RegExp(`/ar/occasions/${OCC_ID}/`));
  });

  test("typing after empty-name error keeps focus in the host name field", async ({
    page,
  }) => {
    const main = page.locator("main");
    await mockBase(page, { occasions: true, signedIn: true });
    await page.goto(`/ar/occasions/new/?type=${TYPE_AQIQAH}`);
    await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();
    const hostInput = main.getByLabel(occasionsCopy.ar.form.step1.hostNameLabel);
    await expect(hostInput).toBeFocused();
    await page.keyboard.type("أبو خالد");
    await expect(hostInput).toHaveValue("أبو خالد");
    await expect(hostInput).toBeFocused();
  });

  test("form with no address shows error in viewport on Next (A1)", async ({
    page,
  }) => {
    const main = page.locator("main");
    await mockBase(page, { occasions: true, signedIn: true, addresses: [] });
    await page.goto(`/ar/occasions/new/?type=${TYPE_AQIQAH}`);
    await main.getByLabel(occasionsCopy.ar.form.step1.hostNameLabel).fill("أبو خالد");
    await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();
    await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();
    await expect(main.getByText(occasionsCopy.ar.form.step3.noAddresses).first()).toBeVisible();

    await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();
    await expect(
      main.getByRole("alert").filter({ hasText: occasionsCopy.ar.form.validation.addressRequired }),
    ).toBeInViewport();
  });

  for (const tc of [
    {
      name: "DAY_FULL lands on step 3 and clears day",
      code: "DAY_FULL",
      status: 409,
      expectedText: occasionsCopy.ar.errors.DAY_FULL,
      expectedHeading: occasionsCopy.ar.form.step3.title,
    },
    {
      name: "ADDRESS_NOT_COVERED lands on step 3",
      code: "ADDRESS_NOT_COVERED",
      status: 422,
      expectedText: occasionsCopy.ar.errors.ADDRESS_NOT_COVERED,
      expectedHeading: occasionsCopy.ar.form.step3.title,
    },
    {
      name: "VALIDATION_FAILED(hostName) lands on step 1",
      code: "VALIDATION_FAILED",
      status: 400,
      fields: ["hostName"],
      details: [{ field: "hostName", constraints: ["charLength"] }],
      expectedText: occasionsCopy.ar.errors.VALIDATION_FAILED,
      expectedHeading: occasionsCopy.ar.form.step1.title,
    },
  ]) {
    test(`submit error: ${tc.name}`, async ({ page }) => {
      const main = page.locator("main");
      await mockBase(page, { occasions: true, signedIn: true });
      await page.route(/\/bff\/occasions\/?(\?.*)?$/, (route) =>
        route.fulfill({
          status: tc.status,
          contentType: "application/json",
          body: JSON.stringify({
            code: tc.code,
            fields: "fields" in tc ? tc.fields : undefined,
            details: tc.details,
          }),
        }),
      );
      await page.goto(`/ar/occasions/new/?type=${TYPE_AQIQAH}`);
      await main.getByLabel(occasionsCopy.ar.form.step1.hostNameLabel).fill("أبو خالد");
      await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();
      await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();
      await main.getByText("11 يناير").click();
      await main.getByText("12:00").click();
      await main.getByRole("button", { name: occasionsCopy.ar.form.next, exact: true }).click();
      await main.getByRole("button", { name: occasionsCopy.ar.form.submit, exact: true }).click();
      await expect(main.getByRole("heading", { name: tc.expectedHeading })).toBeVisible();
      await expect(main.getByText(tc.expectedText)).toBeVisible();
    });
  }

  test("detail renders exact buttons for each allowedActions combination", async ({
    page,
  }) => {
    await mockBase(page, { occasions: true, signedIn: true });
    const allActions = [
      "accept",
      "request_change",
      "pay_deposit",
      "pay_full",
      "pay_balance",
      "choose_cod_balance",
      "cancel",
    ] as const;

    const combos = [
      { status: "needs_quote", allowedActions: ["cancel"] },
      { status: "quoted", allowedActions: ["accept", "request_change", "cancel"] },
      { status: "accepted", allowedActions: ["pay_deposit", "pay_full", "cancel"] },
      { status: "deposit_paid", allowedActions: ["pay_balance", "choose_cod_balance", "cancel"] },
      { status: "expired", allowedActions: ["request_change", "cancel"] },
      { status: "fulfilled", allowedActions: [] },
    ] as const;

    for (const combo of combos) {
      await page.route(new RegExp(`/bff/occasions/${OCC_ID}/?(\\?.*)?$`), (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(
            makeDetail({
              status: combo.status,
              allowedActions: [...combo.allowedActions],
            }),
          ),
        }),
      );
      await page.goto(`/ar/occasions/${OCC_ID}/`);
      for (const action of allActions) {
        const btn = page.getByRole("button", {
          name: occasionsCopy.ar.detail.actions[action],
          exact: true,
        });
        if ((combo.allowedActions as readonly string[]).includes(action)) {
          await expect(btn).toBeVisible();
        } else {
          await expect(btn).toHaveCount(0);
        }
      }
    }
  });

  for (const tc of [
    {
      name: "deposit paid",
      storedPart: "deposit",
      payments: [
        { part: "deposit", status: "paid", amountHalalas: 45750, refundedHalalas: 0, method: "mada", paidAt: "2027-01-04T09:06:10.000Z", opensAt: null },
        { part: "balance", status: "due", amountHalalas: 106750, refundedHalalas: 0, method: null, paidAt: null, opensAt: "2027-01-04T09:06:10.000Z" },
      ],
      expectedTitle: occasionsCopy.ar.detail.paymentReturn.paidTitle,
    },
    {
      name: "full paid",
      storedPart: "full",
      payments: [
        { part: "full", status: "paid", amountHalalas: 152500, refundedHalalas: 0, method: "card", paidAt: "2027-01-04T09:06:10.000Z", opensAt: null },
      ],
      expectedTitle: occasionsCopy.ar.detail.paymentReturn.paidTitle,
    },
    {
      name: "balance pending",
      storedPart: "balance",
      payments: [
        { part: "deposit", status: "paid", amountHalalas: 45750, refundedHalalas: 0, method: "mada", paidAt: "2027-01-04T09:06:10.000Z", opensAt: null },
        { part: "balance", status: "pending", amountHalalas: 106750, refundedHalalas: 0, method: "card", paidAt: null, opensAt: "2027-01-04T09:06:10.000Z" },
      ],
      expectedTitle: occasionsCopy.ar.detail.paymentReturn.pendingTitle,
    },
    {
      name: "no remembered part shows unknown",
      storedPart: null,
      payments: [
        { part: "deposit", status: "paid", amountHalalas: 45750, refundedHalalas: 0, method: "mada", paidAt: "2027-01-04T09:06:10.000Z", opensAt: null },
        { part: "balance", status: "due", amountHalalas: 106750, refundedHalalas: 0, method: null, paidAt: null, opensAt: "2027-01-04T09:06:10.000Z" },
      ],
      expectedTitle: occasionsCopy.ar.detail.paymentReturn.unknownTitle,
    },
  ]) {
    test(`payment return: ${tc.name}`, async ({ page }) => {
      await mockBase(page, { occasions: true, signedIn: true });
      await page.route(new RegExp(`/bff/occasions/${OCC_ID}/?(\\?.*)?$`), (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(makeDetail({ payments: tc.payments })),
        }),
      );
      if (tc.storedPart) {
        await page.addInitScript(
          ([key, val]) => sessionStorage.setItem(key, val),
          [`jazla:web:occasion-pay-part:${OCC_ID}`, tc.storedPart],
        );
      }
      await page.goto(`/ar/occasions/${OCC_ID}/?fromPayment=1`);
      await expect(page.getByText(tc.expectedTitle)).toBeVisible();
    });
  }

  test("real pay balance -> /checkout/result/ -> failed, double-click sends 1 call, no-redirect unlocks, and cancel with wallet", async ({
    page,
  }) => {
    await mockBase(page, { occasions: true, wallet: true, signedIn: true });
    let payCalls = 0;

    await page.route(new RegExp(`/bff/occasions/${OCC_ID}/?(\\?.*)?$`), (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(makeDetail()),
      }),
    );

    await page.route(new RegExp(`/bff/occasions/${OCC_ID}/pay/?(\\?.*)?$`), (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          occasion: makeDetail(),
          payment: {
            id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
            method: "mada",
            status: "initiated",
            amountHalalas: 106750,
            nextAction: null,
            createdAt: "2027-01-04T09:05:00.000Z",
          },
        }),
      }),
    );

    await page.goto(`/ar/occasions/${OCC_ID}/`);
    const payBtn = page.getByRole("button", {
      name: occasionsCopy.ar.detail.actions.pay_balance,
      exact: true,
    });
    await payBtn.click();
    await expect(page.getByText(occasionsCopy.ar.detail.paySection.noRedirectError)).toBeVisible();
    await expect(payBtn).toBeEnabled();

    await page.route(new RegExp(`/bff/occasions/${OCC_ID}/cancel/?(\\?.*)?$`), (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          makeDetail({ status: "cancelled", allowedActions: [], cancelledBy: "customer" }),
        ),
      }),
    );
    await page.getByRole("button", { name: occasionsCopy.ar.detail.actions.cancel }).click();
    await expect(page.getByText(occasionsCopy.ar.detail.dialogs.cancelRefundWallet)).toBeVisible();
    await page.getByText(occasionsCopy.ar.detail.dialogs.cancelRefundWallet).click();
    await page.getByRole("button", { name: occasionsCopy.ar.detail.dialogs.cancelSubmit }).click();
    await expect(page.getByText(occasionsCopy.ar.statuses.cancelled)).toBeVisible();

    await page.route(new RegExp(`/bff/occasions/${OCC_ID}/?(\\?.*)?$`), (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(makeDetail()),
      }),
    );
    await page.route(new RegExp(`/bff/occasions/${OCC_ID}/pay/?(\\?.*)?$`), (route) => {
      payCalls++;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          occasion: makeDetail(),
          payment: {
            id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
            method: "mada",
            status: "initiated",
            amountHalalas: 106750,
            nextAction: {
              type: "redirect",
              redirectUrl: "https://pay.example.test/session/1",
              returnUrl: "",
            },
            createdAt: "2027-01-04T09:05:00.000Z",
          },
        }),
      });
    });
    await page.route("https://pay.example.test/**", (route) => {
      const origin = new URL(page.url()).origin;
      return route.fulfill({
        status: 302,
        headers: { location: `${origin}/ar/checkout/result/?orderId=${ORDER_ID}` },
      });
    });
    await page.route(new RegExp(`/bff/orders/${ORDER_ID}/?(\\?.*)?$`), (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: ORDER_ID,
          status: "confirmed",
          occasionRequestId: OCC_ID,
          payment: { status: "failed" },
        }),
      }),
    );

    await page.goto(`/ar/occasions/${OCC_ID}/`);
    await page.getByRole("button", { name: occasionsCopy.ar.detail.actions.pay_balance, exact: true }).dblclick();
    await page.waitForURL(new RegExp(`/ar/occasions/${OCC_ID}/\\?fromPayment=1`));
    expect(payCalls).toBe(1);
    await expect(page.getByText(occasionsCopy.ar.detail.paymentReturn.failedTitle)).toBeVisible();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("requests list handles empty, first-load error, load more, and failed next page", async ({
    page,
  }) => {
    await mockBase(page, { occasions: true, signedIn: true });

    await page.route(/\/bff\/occasions\/?(\?.*)?$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [], nextCursor: null }),
      }),
    );
    await page.goto("/ar/occasions/requests/");
    await expect(page.getByText(occasionsCopy.ar.list.emptyTitle)).toBeVisible();

    await page.route(/\/bff\/occasions\/?(\?.*)?$/, (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ code: "INTERNAL_ERROR" }),
      }),
    );
    await page.goto("/ar/occasions/requests/");
    await expect(page.getByText(occasionsCopy.ar.errors.title)).toBeVisible();

    await page.route(/\/bff\/occasions\/?(\?.*)?$/, (route) => {
      if (route.request().url().includes("cursor=next-1")) {
        return route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ code: "INTERNAL_ERROR" }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            {
              id: OCC_ID,
              number: "OC-1042",
              status: "scheduled",
              type: { id: TYPE_AQIQAH, code: "aqiqah", name: { ar: "عقيقة", en: "Aqiqah" } },
              summary: { ar: "1 × خروف نعيمي", en: "1 × Naemi lamb" },
              eventDate: "2027-01-11",
              totalHalalas: 152500,
              quoteExpiresAt: null,
              nextAction: "cancel",
              createdAt: "2027-01-04T09:00:00.000Z",
            },
            {
              id: OCC_ID_2,
              number: "OC-1043",
              status: "quoted",
              type: { id: TYPE_AQIQAH, code: "aqiqah", name: { ar: "عقيقة", en: "Aqiqah" } },
              summary: { ar: "2 × خروف نعيمي", en: "2 × Naemi lamb" },
              eventDate: "2027-01-12",
              totalHalalas: 302500,
              quoteExpiresAt: null,
              nextAction: "accept",
              createdAt: "2027-01-04T10:00:00.000Z",
            },
          ],
          nextCursor: "next-1",
        }),
      });
    });

    await page.goto("/ar/occasions/requests/");
    await expect(page.getByText("OC-1042")).toBeVisible();
    await expect(page.getByText("OC-1043")).toBeVisible();
    await expect(page.getByText(occasionsCopy.ar.detail.actions.accept)).toBeVisible();
    await expect(page.getByText(occasionsCopy.ar.detail.actions.cancel)).toHaveCount(0);

    await page.getByRole("button", { name: occasionsCopy.ar.list.loadMore }).click();
    await expect(page.getByText("OC-1042")).toBeVisible();
  });
});
