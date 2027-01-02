import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { animalsCopy } from "../src/content/animals";

const ANIMAL_ID = "3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d";
const BOOKING_ID = "8a1b2c3d-0000-4e5f-8a9b-0c1d2e3f4a5b";
const ORDER_ID = "2b1c0d9e-8f7a-4b6c-9d5e-4f3a2b1c0d9e";
const OCCASION_ID = "6e5d4c3b-2a1f-4e0d-9c8b-7a6f5e4d3c2b";
const ADDRESS_ID = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";

function makeAnimal(overrides: Record<string, unknown> = {}) {
  return {
    id: ANIMAL_ID,
    number: "AN-000123",
    status: "deposit_paid",
    bookingId: BOOKING_ID,
    vendor: {
      id: "0b9c8d7e-6f5a-4b3c-9d2e-1f0a9b8c7d6e",
      nameAr: "مزرعة الخير",
      nameEn: "Al Khair Farm",
      isPlatform: true,
    },
    product: {
      id: "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a",
      nameAr: "نعيمي",
      nameEn: "Naimi",
      imageUrl: null,
    },
    size: {
      id: "9e8d7c6b-5a4f-4e3d-2c1b-0a9f8e7d6c5b",
      nameAr: "جذع",
      nameEn: "Jadha",
    },
    tagNumber: "SA-4471",
    weightKg: 38.5,
    ageMonths: 14,
    photo: null,
    agreedPriceHalalas: 210000,
    depositHalalas: 50000,
    visitFeeCreditHalalas: 5000,
    remainingBeforeFeesHalalas: 155000,
    depositDueAt: "2027-01-05T09:00:00.000Z",
    depositPayment: null,
    depositPaidWith: "mada",
    paymentPending: false,
    refundStatus: null,
    paymentMethods: null,
    order: null,
    occasionRequestId: null,
    cancelReason: null,
    cancelNote: null,
    allowedActions: ["schedule", "link_occasion", "cancel"],
    registeredAt: "2027-01-01T09:00:00.000Z",
    depositPaidAt: "2027-01-01T10:00:00.000Z",
    scheduledAt: null,
    slaughteredAt: null,
    cancelledAt: null,
    updatedAt: "2027-01-01T10:00:00.000Z",
    ...overrides,
  };
}

async function mockCommon(
  page: Page,
  opts: { visits?: boolean; occasions?: boolean; wallet?: boolean } = {},
) {
  const visits = opts.visits ?? true;
  const occasions = opts.occasions ?? true;
  const wallet = opts.wallet ?? true;

  await page.route("**/bff/session/**", (route) =>
    route.fulfill({ json: { csrf: "test-csrf", authenticated: true } }),
  );
  await page.route("**/bff/me/**", (route) =>
    route.fulfill({
      json: {
        userId: "u-1",
        fullName: "Test Customer",
        phone: "+966500000001",
        profileComplete: true,
      },
    }),
  );
  await page.route("**/bff/settings/client/**", (route) =>
    route.fulfill({
      json: {
        features: {
          visits,
          occasions,
          wallet,
          loyalty: false,
          charity: false,
          complaints: false,
          cancellation: true,
          ratings: false,
          feed: false,
          chat: false,
        },
      },
    }),
  );
  await page.route("**/bff/notifications/unread-count/**", (route) =>
    route.fulfill({ json: { count: 0 } }),
  );
  await page.route("**/bff/addresses/**", (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: ADDRESS_ID,
            label: "Home",
            city: "Riyadh",
            district: "Al Olaya",
            street: "King Fahd Rd",
            building: "12",
            isDefault: true,
            isCovered: true,
          },
        ],
      },
    }),
  );
  await page.route("**/bff/cart/**", (route) =>
    route.fulfill({
      json: {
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
      },
    }),
  );
  await page.route("**/bff/wallet/**", (route) =>
    route.fulfill({ json: { balanceHalalas: 60000 } }),
  );
}

test.describe("Reserved animals (My animals)", () => {
  test("lists animals and opens detail with §4.3 money breakdown and axe check", async ({
    page,
  }) => {
    await mockCommon(page);
    const animal = makeAnimal();

    await page.route("**/bff/animals/?*", (route) =>
      route.fulfill({ json: { items: [animal], nextCursor: null } }),
    );
    await page.route(`**/bff/animals/${ANIMAL_ID}/`, (route) =>
      route.fulfill({ json: animal }),
    );

    await page.goto("/en/animals/");
    await expect(page.getByText("AN-000123")).toBeVisible();
    await expect(page.getByText("SA-4471")).toBeVisible();
    await expect(page.getByText("Deposit paid")).toBeVisible();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);

    await page.getByRole("link", { name: "View details" }).click();
    await expect(page).toHaveURL(new RegExp(`/en/animals/${ANIMAL_ID}/`));
    await expect(page.getByText("38.5 kg")).toBeVisible();
    await expect(page.getByText("14 months")).toBeVisible();
    await expect(page.getByText("2,100")).toBeVisible();
    await expect(page.getByText("1,550")).toBeVisible();
  });

  test("pays deposit by wallet and confirms paid cancel warning", async ({
    page,
  }) => {
    await mockCommon(page);
    let current = makeAnimal({
      status: "reserved",
      depositPaidAt: null,
      depositPaidWith: null,
      allowedActions: ["pay_deposit", "cancel"],
      paymentMethods: {
        items: [
          { method: "mada", isAvailable: true, reason: null },
          { method: "card", isAvailable: true, reason: null },
          { method: "wallet", isAvailable: true, reason: null },
        ],
        walletBalanceHalalas: 60000,
        totalHalalas: 50000,
      },
    });

    await page.route(`**/bff/animals/${ANIMAL_ID}/`, (route) =>
      route.fulfill({ json: current }),
    );
    await page.route(`**/bff/animals/${ANIMAL_ID}/pay-deposit/`, (route) => {
      current = makeAnimal({ status: "deposit_paid", depositPaidWith: "wallet" });
      return route.fulfill({ json: { animal: current, payment: null } });
    });

    await page.goto(`/en/animals/${ANIMAL_ID}/`);
    await page.getByRole("button", { name: "Pay deposit" }).click();
    await expect(
      page.getByText(/non-refundable if you cancel/i),
    ).toBeVisible();
    await page.getByRole("radio", { name: /Wallet/i }).click();
    await page.getByRole("button", { name: "Pay deposit" }).last().click();

    await expect(page.getByText("Deposit paid", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Cancel reservation" }).click();
    await expect(
      page.getByText("The deposit isn't refundable once paid. Cancel anyway?"),
    ).toBeVisible();
  });

  test("schedules slaughter with §4.3 quote (159,000 halalas) and zero-total path", async ({
    page,
  }) => {
    await mockCommon(page);
    const animal = makeAnimal();

    await page.route(`**/bff/animals/${ANIMAL_ID}/`, (route) =>
      route.fulfill({ json: animal }),
    );
    await page.route(`**/bff/animals/${ANIMAL_ID}/options/`, (route) =>
      route.fulfill({
        json: {
          cuttingStyles: [
            { id: "c1", nameAr: "مفطح", nameEn: "Mafatah cut", isDefault: true },
          ],
          packagings: [
            {
              packaging: "vacuum",
              nameAr: "تفريغ هواء",
              nameEn: "Vacuum",
              priceHalalas: 1500,
              isDefault: true,
            },
          ],
          exclusionItems: [],
          fulfilmentMethods: ["delivery", "pickup"],
          pickupPoint: null,
        },
      }),
    );
    await page.route(`**/bff/animals/${ANIMAL_ID}/days/?*`, (route) =>
      route.fulfill({
        json: {
          items: [
            {
              date: "2027-01-04",
              isAvailable: true,
              reason: null,
              slots: [],
            },
          ],
        },
      }),
    );
    let quotes = 0;
    let free = false;
    await page.route(`**/bff/animals/${ANIMAL_ID}/quote/`, (route) => {
      quotes += 1;
      return route.fulfill({
        json: {
          agreedPriceHalalas: 210000,
          packagingHalalas: 1500,
          deliveryFeeHalalas: 2500,
          depositHalalas: 50000,
          visitFeeCreditHalalas: 5000,
          totalHalalas: free ? 0 : 159000,
          vatHalalas: 27913,
          isAvailable: true,
          reason: null,
          paymentMethods: {
            items: [{ method: "mada", isAvailable: true, reason: null }],
            walletBalanceHalalas: 0,
            totalHalalas: free ? 0 : 159000,
          },
        },
      });
    });
    const sent: unknown[] = [];
    await page.route(`**/bff/animals/${ANIMAL_ID}/schedule/`, (route) => {
      sent.push(route.request().postDataJSON());
      return route.fulfill({
        status: 201,
        json: { order: { id: ORDER_ID }, payment: null },
      });
    });

    await page.goto(`/en/animals/${ANIMAL_ID}/schedule/`);
    await page.getByRole("radio", { name: /4 January/i }).click();
    await expect(page.getByText("1,590").first()).toBeVisible();

    // One set of choices asks for its price once; the notes do not change it.
    await page.getByRole("textbox", { name: /notes/i }).fill("No fat");
    await page.waitForTimeout(1500);
    expect(quotes).toBe(1);

    // Nothing left to pay: no payment choice, one request, straight to the order.
    free = true;
    await page.getByRole("radio", { name: /Pickup/i }).click();
    await page.getByRole("radio", { name: /4 January/i }).click();
    const confirm = page.getByRole("button", { name: "Confirm order now" });
    await expect(confirm).toBeVisible();
    await expect(page.getByRole("radio", { name: /mada/i })).toHaveCount(0);
    await confirm.dblclick();
    await expect(page).toHaveURL(new RegExp(`/en/orders/${ORDER_ID}/`));
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      fulfilment: { method: "pickup", date: "2027-01-04" },
      cuttingStyleId: "c1",
      packaging: "vacuum",
      notes: "No fat",
      channel: "web",
      locale: "en",
    });
  });

  test("a deposit paid since the page was read warns again before cancelling", async ({
    page,
  }) => {
    await mockCommon(page);
    let current = makeAnimal({
      status: "reserved",
      depositPaidAt: null,
      depositPaidWith: null,
      allowedActions: ["pay_deposit", "cancel"],
    });
    let cancels = 0;
    await page.route(`**/bff/animals/${ANIMAL_ID}/`, (route) =>
      route.fulfill({ json: current }),
    );
    await page.route(`**/bff/animals/${ANIMAL_ID}/cancel/`, (route) => {
      cancels += 1;
      current = makeAnimal({
        status: "cancelled",
        cancelReason: "customer_cancelled",
        allowedActions: [],
      });
      return route.fulfill({ json: current });
    });

    await page.goto(`/en/animals/${ANIMAL_ID}/`);
    await page.getByRole("button", { name: "Cancel reservation" }).click();
    await expect(
      page.getByText("Are you sure you want to cancel this animal reservation?"),
    ).toBeVisible();
    current = makeAnimal();
    const confirm = page.getByRole("button", { name: "Confirm cancellation" });
    await confirm.click();
    await expect(
      page.getByText("The deposit isn't refundable once paid. Cancel anyway?"),
    ).toBeVisible();
    expect(cancels).toBe(0);
    await confirm.click();
    await expect(page.getByText("You cancelled it")).toBeVisible();
    expect(cancels).toBe(1);
  });

  test("the result page waits while confirming, then says the deposit was not paid", async ({
    page,
  }) => {
    await mockCommon(page);
    let reads = 0;
    await page.route(`**/bff/animals/${ANIMAL_ID}/`, (route) => {
      reads += 1;
      return route.fulfill({
        json: makeAnimal({
          status: "reserved",
          depositPaidAt: null,
          depositPaidWith: null,
          paymentPending: reads === 1,
          allowedActions: ["pay_deposit", "cancel"],
        }),
      });
    });
    await page.goto(`/en/animals/result/?animalId=${ANIMAL_ID}`);
    await expect(
      page.getByRole("heading", { name: animalsCopy.en.result.pendingTitle }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: animalsCopy.en.result.unpaidTitle }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(
      page.getByRole("link", { name: "Pay deposit" }),
    ).toHaveAttribute("href", `/en/animals/${ANIMAL_ID}/`);
  });

  test("hides animals when visits flag is off", async ({ page }) => {
    await mockCommon(page, { visits: false });
    await page.goto("/en/animals/");
    await expect(page.getByRole("link", { name: "My animals" })).toHaveCount(0);
  });

  test("shows §4.3 deposit and visit credit on animal order page", async ({
    page,
  }) => {
    await mockCommon(page);
    await page.route(`**/bff/orders/${ORDER_ID}/`, (route) =>
      route.fulfill({
        json: {
          id: ORDER_ID,
          number: "JZ-270104-0042",
          status: "confirmed",
          source: "animal",
          orderType: "carcass",
          reservedAnimalId: ANIMAL_ID,
          vendor: {
            id: "0b9c8d7e-6f5a-4b3c-9d2e-1f0a9b8c7d6e",
            name: { ar: "مزرعة الخير", en: "Al Khair Farm" },
            logoUrl: null,
          },
          customer: { id: "u-1", fullName: "Test Customer", phone: "+966500000001" },
          fulfilment: "delivery",
          fulfilmentDate: "2027-01-04",
          window: null,
          address: {
            label: "Home",
            city: "Riyadh",
            district: "Al Olaya",
            street: "King Fahd Rd",
            building: "12",
            apartment: null,
          },
          pickupPoint: null,
          items: [],
          subtotalHalalas: 211500,
          discountHalalas: 0,
          pointsDiscountHalalas: 0,
          depositHalalas: 50000,
          visitFeeCreditHalalas: 5000,
          deliveryFeeHalalas: 2500,
          totalHalalas: 159000,
          vatHalalas: 27913,
          couponCode: null,
          notes: null,
          internalNote: null,
          cancelReason: null,
          expiresAt: null,
          paymentMethod: "mada",
          payment: {
            method: "mada",
            status: "captured",
            paymentId: "88888888-8888-4888-8888-888888888888",
            walletHalalas: 0,
            walletRestoredHalalas: 0,
            walletPaidHalalas: 0,
            cardOrCashPaidHalalas: 159000,
            walletGivenBackHalalas: 0,
            cardLast4: "4242",
          },
          refunds: [],
          refundableHalalas: 0,
          refundableCardHalalas: 0,
          history: [],
          timeline: [],
          allowedTransitions: [],
          canCancel: false,
          canComplain: false,
          courier: null,
          createdAt: "2027-01-02T10:00:00.000Z",
        },
      }),
    );

    await page.goto(`/en/orders/${ORDER_ID}/`);
    await expect(page.getByText("Deposit paid")).toBeVisible();
    await expect(page.getByText("Visit fee credit")).toBeVisible();
    await expect(page.getByText("1,590").first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "View reserved animal" }),
    ).toBeVisible();
  });

  test("shows §4.4 linked animal and due amounts (65,000 and 280,000) on occasion page", async ({
    page,
  }) => {
    await mockCommon(page);
    await page.route(`**/bff/occasions/${OCCASION_ID}/`, (route) =>
      route.fulfill({
        json: {
          id: OCCASION_ID,
          number: "OC-0001",
          status: "quoted",
          type: {
            id: "5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10",
            code: "wedding",
            name: { ar: "زواج", en: "Wedding" },
          },
          summary: { ar: "1 × نعيمي", en: "1 × Naimi" },
          hostName: "Ali",
          guestCount: 50,
          carcasses: 2,
          city: { ar: "الرياض", en: "Riyadh" },
          eventDate: "2027-01-10",
          window: { start: "18:00", end: "20:00" },
          fulfilment: "delivery",
          address: null,
          pickupPoint: null,
          locationNote: null,
          notes: null,
          lines: [],
          breakdown: [],
          estimateHalalas: 400000,
          quotedHalalas: 400000,
          totalHalalas: 400000,
          vatHalalas: 52174,
          reviewReason: null,
          changeRequestNote: null,
          quote: null,
          quoteExpiresAt: "2027-01-05T10:00:00.000Z",
          depositPct: 30,
          depositHalalas: 120000,
          balanceHalalas: 280000,
          prepaidHalalas: 55000,
          depositDueHalalas: 65000,
          balanceDueHalalas: 280000,
          paidHalalas: 0,
          balanceStatus: null,
          balanceOpensAt: null,
          balanceDueAt: null,
          balanceMethod: null,
          paymentMethods: ["mada", "card"],
          refunds: [],
          refundOnCancelHalalas: 0,
          linkedAnimal: {
            id: ANIMAL_ID,
            number: "AN-000123",
            product: { id: "p1", nameAr: "نعيمي", nameEn: "Naimi" },
            size: { id: "s1", nameAr: "جذع", nameEn: "Jadha" },
            tagNumber: "SA-4471",
            agreedPriceHalalas: 210000,
            depositHalalas: 50000,
            visitFeeCreditHalalas: 5000,
            prepaidHalalas: 55000,
          },
          payments: [],
          allowedActions: ["accept", "request_change", "cancel"],
          timeline: [],
          orderId: null,
          orderNumber: null,
          cancelledBy: null,
          cancelReason: null,
          createdAt: "2027-01-01T10:00:00.000Z",
          updatedAt: "2027-01-01T10:00:00.000Z",
        },
      }),
    );

    await page.goto(`/en/occasions/${OCCASION_ID}/`);
    await expect(page.getByText("Linked reserved animal")).toBeVisible();
    await expect(page.getByText("650.00")).toBeVisible();
    await expect(page.getByText("2,800.00")).toBeVisible();
  });
});
