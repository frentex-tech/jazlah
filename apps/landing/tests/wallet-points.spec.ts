import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { walletCopy } from "../src/content/wallet";
import { loyaltyCopy, type LoyaltyTier } from "../src/content/loyalty";
import { systemCopy } from "../src/content/system";
import { sar } from "../../../packages/ui/format";

const ORDER_ID = "7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b";
const USER_ID = "22222222-2222-4222-8222-222222222222";

const walletPage1 = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    kind: "admin_credit",
    amountHalalas: 15000,
    balanceAfterHalalas: 15000,
    orderId: null,
    note: "تعويض عن تأخير",
    createdAt: "2026-12-20T09:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111112",
    kind: "admin_debit",
    amountHalalas: -2000,
    balanceAfterHalalas: 13000,
    orderId: null,
    note: "تسوية رصيد",
    createdAt: "2026-12-20T10:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111113",
    kind: "order_payment",
    amountHalalas: -5000,
    balanceAfterHalalas: 8000,
    orderId: ORDER_ID,
    note: null,
    createdAt: "2026-12-20T11:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111114",
    kind: "payment_restored",
    amountHalalas: 5000,
    balanceAfterHalalas: 13000,
    orderId: ORDER_ID,
    note: null,
    createdAt: "2026-12-20T11:30:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111115",
    kind: "order_refund",
    amountHalalas: 4500,
    balanceAfterHalalas: 17500,
    orderId: ORDER_ID,
    note: null,
    createdAt: "2026-12-20T12:00:00.000Z",
  },
];

const walletPage2 = [
  {
    id: "11111111-1111-4111-8111-111111111116",
    kind: "charity_payment",
    amountHalalas: -2500,
    balanceAfterHalalas: 15000,
    orderId: null,
    note: null,
    createdAt: "2026-12-20T13:00:00.000Z",
  },
];

const pointsPage1 = [
  {
    id: "21111111-1111-4111-8111-111111111111",
    type: "earn",
    points: 240,
    balanceAfterPoints: 1850,
    orderId: ORDER_ID,
    orderNumber: "JZ-261220-0011",
    orderAmountHalalas: 24000,
    note: null,
    expiresAt: "2027-12-20T21:00:00.000Z",
    createdAt: "2026-12-20T09:00:00.000Z",
  },
  {
    id: "21111111-1111-4111-8111-111111111112",
    type: "bonus",
    points: 75,
    balanceAfterPoints: 1925,
    orderId: null,
    orderNumber: null,
    orderAmountHalalas: null,
    note: null,
    expiresAt: "2027-12-20T21:00:00.000Z",
    createdAt: "2026-12-20T10:00:00.000Z",
  },
  {
    id: "21111111-1111-4111-8111-111111111113",
    type: "redeem",
    points: -500,
    balanceAfterPoints: 1425,
    orderId: ORDER_ID,
    orderNumber: "JZ-261220-0012",
    orderAmountHalalas: 19500,
    note: null,
    expiresAt: null,
    createdAt: "2026-12-20T11:00:00.000Z",
  },
  {
    id: "21111111-1111-4111-8111-111111111114",
    type: "expire",
    points: -125,
    balanceAfterPoints: 1300,
    orderId: null,
    orderNumber: null,
    orderAmountHalalas: null,
    note: null,
    expiresAt: null,
    createdAt: "2026-12-20T12:00:00.000Z",
  },
  {
    id: "21111111-1111-4111-8111-111111111115",
    type: "reversal",
    points: -100,
    balanceAfterPoints: 1200,
    orderId: ORDER_ID,
    orderNumber: "JZ-261220-0013",
    orderAmountHalalas: 10000,
    note: null,
    expiresAt: null,
    createdAt: "2026-12-20T13:00:00.000Z",
  },
];

const pointsPage2 = [
  {
    id: "21111111-1111-4111-8111-111111111116",
    type: "admin_credit",
    points: 300,
    balanceAfterPoints: 1500,
    orderId: null,
    orderNumber: null,
    orderAmountHalalas: null,
    note: "مكافأة عميل",
    expiresAt: "2027-12-20T21:00:00.000Z",
    createdAt: "2026-12-20T14:00:00.000Z",
  },
  {
    id: "21111111-1111-4111-8111-111111111117",
    type: "admin_debit",
    points: -50,
    balanceAfterPoints: 1450,
    orderId: null,
    orderNumber: null,
    orderAmountHalalas: null,
    note: "تصحيح رصيد",
    expiresAt: null,
    createdAt: "2026-12-20T15:00:00.000Z",
  },
];

function buildTier(tier: LoyaltyTier) {
  if (tier === "silver") {
    return {
      current: "silver" as const,
      nextTier: "gold" as const,
      pointsToNext: 1200,
      earnedPoints12m: 800,
      nextThreshold: 2000,
    };
  }
  if (tier === "gold") {
    return {
      current: "gold" as const,
      nextTier: "platinum" as const,
      pointsToNext: 2500,
      earnedPoints12m: 2500,
      nextThreshold: 5000,
    };
  }
  return {
    current: "platinum" as const,
    nextTier: null,
    pointsToNext: null,
    earnedPoints12m: 7200,
    nextThreshold: null,
  };
}

async function mockBff(
  page: Page,
  opts: {
    authenticated?: boolean;
    walletFlag?: boolean;
    loyaltyFlag?: boolean;
    walletBalance?: number;
    emptyWallet?: boolean;
    walletError?: "500" | "429" | null;
    tier?: LoyaltyTier;
    emptyPoints?: boolean;
    pointsError?: "500" | "429" | null;
  } = {},
) {
  const authenticated = opts.authenticated ?? true;
  const walletFlag = opts.walletFlag ?? true;
  const loyaltyFlag = opts.loyaltyFlag ?? true;
  const walletBalance = opts.walletBalance ?? 15000;
  let walletError = opts.walletError ?? null;
  let pointsError = opts.pointsError ?? null;
  const tier = opts.tier ?? "gold";

  await page.route("**/bff/**", async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const p = u.pathname.replace(/\/$/, "");
    const json = (
      data: unknown,
      status = 200,
      headers: Record<string, string> = {},
    ) =>
      route.fulfill({
        status,
        contentType: "application/json",
        headers,
        body: JSON.stringify(data),
      });

    if (p === "/bff/session") {
      return json({ csrf: "test-csrf", authenticated });
    }
    if (p === "/bff/settings/client") {
      return json({
        paused: { isPaused: false, messageAr: null, messageEn: null },
        codEnabled: true,
        codMaxOrderHalalas: 100000,
        features: {
          wallet: walletFlag,
          loyalty: loyaltyFlag,
          charity: false,
          complaints: false,
          stories: false,
          ratings: false,
          banners: false,
          popups: false,
        },
        support: { phone: null, whatsapp: null, email: null },
      });
    }
    if (
      p === "/bff/catalog/categories" ||
      p === "/bff/catalog/stores" ||
      p === "/bff/catalog/products"
    ) {
      return json({ items: [], nextCursor: null });
    }
    if (!authenticated) {
      return json({ code: "UNAUTHORIZED" }, 401);
    }
    if (p === "/bff/me") {
      return json({
        id: USER_ID,
        phone: "+966500000001",
        fullName: "خالد العتيبي",
        email: "khalid@example.com",
        profileComplete: true,
        marketingConsent: { granted: false },
      });
    }
    if (p === "/bff/cart") {
      return json({
        lines: [],
        vendor: null,
        fulfilment: null,
        coupon: null,
        subtotalHalalas: 0,
        discountHalalas: 0,
        deliveryFeeHalalas: 0,
        totalHalalas: 0,
        vatHalalas: 0,
        minOrderHalalas: 0,
        minOrderRemainingHalalas: 0,
        issues: [],
        canCheckout: false,
      });
    }
    if (p === "/bff/notifications/unread-count") {
      return json({ count: 0 });
    }
    if (p === "/bff/wallet") {
      if (!walletFlag)
        return json(
          { code: "FEATURE_DISABLED", details: { feature: "wallet" } },
          404,
        );
      if (walletError === "429") {
        walletError = null;
        return json({ code: "RATE_LIMITED" }, 429, { "Retry-After": "45" });
      }
      if (walletError === "500") {
        walletError = null;
        return json({ code: "INTERNAL_ERROR" }, 500);
      }
      return json({ balanceHalalas: walletBalance });
    }
    if (p === "/bff/wallet/transactions") {
      if (!walletFlag)
        return json(
          { code: "FEATURE_DISABLED", details: { feature: "wallet" } },
          404,
        );
      if (opts.emptyWallet) return json({ items: [], nextCursor: null });
      const cursor = u.searchParams.get("cursor");
      if (cursor === "page2") {
        return json({ items: walletPage2, nextCursor: null });
      }
      return json({ items: walletPage1, nextCursor: "page2" });
    }
    if (p === "/bff/points") {
      if (!loyaltyFlag)
        return json(
          { code: "FEATURE_DISABLED", details: { feature: "loyalty" } },
          404,
        );
      if (pointsError === "429") {
        pointsError = null;
        return json({ code: "RATE_LIMITED" }, 429, { "Retry-After": "30" });
      }
      if (pointsError === "500") {
        pointsError = null;
        return json({ code: "INTERNAL_ERROR" }, 500);
      }
      return json({
        balancePoints: 1450,
        balanceValueHalalas: 2900,
        expiringPoints: 300,
        expiringAt: "2027-01-15T21:00:00.000Z",
        tier: buildTier(tier),
        pointsPerRiyal: 2,
        halalasPerPoint: 2,
        minimumRedeemPoints: 500,
        maxRedeemPercent: 40,
        bonusActions: [
          { action: "story_published", points: 75 },
          { action: "rating", points: 35 },
          { action: "referral", points: 0 },
          { action: "charity_contribution", points: 60 },
        ],
      });
    }
    if (p === "/bff/points/transactions") {
      if (!loyaltyFlag)
        return json(
          { code: "FEATURE_DISABLED", details: { feature: "loyalty" } },
          404,
        );
      if (opts.emptyPoints) return json({ items: [], nextCursor: null });
      const cursor = u.searchParams.get("cursor");
      if (cursor === "page2") {
        return json({ items: pointsPage2, nextCursor: null });
      }
      return json({ items: pointsPage1, nextCursor: "page2" });
    }
    return json({ code: "NOT_FOUND" }, 404);
  });
}

for (const lang of ["ar", "en"] as const) {
  test(`wallet page renders balance, all 6 kinds, pagination, order link, and passes axe (${lang})`, async ({
    page,
  }) => {
    await mockBff(page);
    const t = walletCopy[lang];
    await page.goto(`/${lang}/account/wallet/`);

    await expect(page.getByText(sar(15000, lang)).first()).toBeVisible();
    await expect(page.getByText(t.balanceSource)).toBeVisible();
    await expect(page.getByText(t.kinds.admin_credit, { exact: true })).toBeVisible();
    await expect(page.getByText(t.kinds.admin_debit, { exact: true })).toBeVisible();
    await expect(page.getByText(t.kinds.order_payment, { exact: true })).toBeVisible();
    await expect(page.getByText(t.kinds.payment_restored, { exact: true })).toBeVisible();
    await expect(page.getByText(t.kinds.order_refund, { exact: true })).toBeVisible();

    const loadMore = page.getByRole("button", { name: t.loadMore });
    await expect(loadMore).toBeVisible();
    await loadMore.click();
    await expect(page.getByText(t.kinds.charity_payment, { exact: true })).toBeVisible();

    const orderLink = page.getByRole("link", { name: new RegExp(t.kinds.order_payment) });
    await expect(orderLink).toHaveAttribute("href", `/${lang}/orders/${ORDER_ID}/`);

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });

  test(`points page renders balance, API rules, bonus actions, all 7 tx types, and passes axe (${lang})`, async ({
    page,
  }) => {
    await mockBff(page, { tier: "gold" });
    const t = loyaltyCopy[lang];
    await page.goto(`/${lang}/account/points/`);

    await expect(page.getByText(t.pointsCount("1450"))).toBeVisible();
    await expect(page.getByText(sar(2900, lang))).toBeVisible();
    await expect(page.getByText(t.tiers.gold, { exact: true })).toBeVisible();
    await expect(page.getByText(t.earnRate("2")).first()).toBeVisible();
    await expect(page.getByText(t.bonusActions.story_published)).toBeVisible();
    await expect(page.getByText(t.bonusActions.rating)).toBeVisible();
    await expect(page.getByText(t.bonusActions.charity_contribution)).toBeVisible();
    await expect(page.getByText(t.bonusActions.referral)).toHaveCount(0);

    await expect(page.getByText(t.txTypes.earn, { exact: true })).toBeVisible();
    await expect(page.getByText(t.txTypes.bonus, { exact: true })).toBeVisible();
    await expect(page.getByText(t.txTypes.redeem, { exact: true })).toBeVisible();
    await expect(page.getByText(t.txTypes.expire, { exact: true })).toBeVisible();
    await expect(page.getByText(t.txTypes.reversal, { exact: true })).toBeVisible();
    await expect(page.getByText("JZ-261220-0011")).toBeVisible();

    const loadMore = page.getByRole("button", { name: t.loadMore });
    await expect(loadMore).toBeVisible();
    await loadMore.click();
    await expect(page.getByText(t.txTypes.admin_credit, { exact: true })).toBeVisible();
    await expect(page.getByText(t.txTypes.admin_debit, { exact: true })).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });

  for (const tier of ["silver", "gold", "platinum"] as const) {
    test(`points page handles ${tier} tier (${lang})`, async ({ page }) => {
      await mockBff(page, { tier });
      const t = loyaltyCopy[lang];
      await page.goto(`/${lang}/account/points/`);

      await expect(page.getByText(t.tiers[tier], { exact: true })).toBeVisible();
      if (tier === "platinum") {
        await expect(page.getByText(t.tierTopReached("7200"))).toBeVisible();
      } else {
        await expect(page.getByRole("progressbar")).toBeVisible();
      }
    });
  }
}

test("wallet and points empty, error with retry, 429, and feature-off states", async ({
  page,
}) => {
  await mockBff(page, { emptyWallet: true, walletBalance: 0 });
  await page.goto("/en/account/wallet/");
  await expect(page.getByText(walletCopy.en.empty.title)).toBeVisible();

  await mockBff(page, { walletError: "429" });
  await page.goto("/en/account/wallet/");
  await expect(
    page.getByText(walletCopy.en.error.rateLimited("45")),
  ).toBeVisible();
  await page.getByRole("button", { name: walletCopy.en.retry }).click();
  await expect(page.getByText(sar(15000, "en")).first()).toBeVisible();

  await mockBff(page, { walletFlag: false });
  await page.goto("/en/account/wallet/");
  await expect(page.getByText(systemCopy.en.notFound.title)).toBeVisible();

  await mockBff(page, { emptyPoints: true });
  await page.goto("/en/account/points/");
  await expect(page.getByText(loyaltyCopy.en.empty.title)).toBeVisible();

  await mockBff(page, { pointsError: "429" });
  await page.goto("/en/account/points/");
  await expect(
    page.getByText(loyaltyCopy.en.error.rateLimited("30")),
  ).toBeVisible();
  await page.getByRole("button", { name: loyaltyCopy.en.retry }).click();
  await expect(page.getByText(loyaltyCopy.en.pointsCount("1450"))).toBeVisible();

  await mockBff(page, { loyaltyFlag: false });
  await page.goto("/en/account/points/");
  await expect(page.getByText(systemCopy.en.notFound.title)).toBeVisible();
});

for (const width of [360, 390, 768, 1440]) {
  test(`wallet and points have no horizontal overflow at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await mockBff(page);

    await page.goto("/ar/account/wallet/");
    await expect(page.getByText(walletCopy.ar.balanceSource)).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);

    await page.goto("/ar/account/points/");
    await expect(page.getByText(loyaltyCopy.ar.tierTitle)).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}
