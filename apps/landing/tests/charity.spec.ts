import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { charityCopy } from "../src/content/charity";
import type { CharitySacrifice } from "../src/features/charity/helpers";

const USER_ID = "22222222-2222-4222-8222-222222222222";
const SAC_OPEN_CAMEL = "4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b1";
const SAC_OPEN_COW = "4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b2";
const SAC_OPEN_SHEEP = "4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b3";
const SAC_FULL = "4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b4";
const SAC_EXECUTED = "4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b5";
const SAC_EXECUTED_SPARSE = "4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b6";
const CONTRIB_PAID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c51";
const CONTRIB_PENDING = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c52";
const CONTRIB_FAILED = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c53";
const NOTIF_CHARITY = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa1";
const NOTIF_CAMPAIGN = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa2";
const NOTIF_ORDER = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa3";
const ORDER_ID = "7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b";

const DATA_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const openCamel = {
  id: SAC_OPEN_CAMEL,
  number: 12,
  animal: "camel" as const,
  status: "open" as const,
  totalShares: 7,
  remainingShares: 3,
  maxSharesPerContribution: 2,
  priceHalalasPerShare: 120000,
  executedAt: null,
  slaughteredAt: null,
  distributionArea: null,
  familiesServed: null,
  proof: [],
  createdAt: "2026-12-18T09:00:00.000Z",
};

const openCow = {
  id: SAC_OPEN_COW,
  number: 13,
  animal: "cow" as const,
  status: "open" as const,
  totalShares: 7,
  remainingShares: 5,
  maxSharesPerContribution: 7,
  priceHalalasPerShare: 95000,
  executedAt: null,
  slaughteredAt: null,
  distributionArea: null,
  familiesServed: null,
  proof: [],
  createdAt: "2026-12-19T09:00:00.000Z",
};

const openSheep = {
  id: SAC_OPEN_SHEEP,
  number: 14,
  animal: "sheep" as const,
  status: "open" as const,
  totalShares: 1,
  remainingShares: 1,
  maxSharesPerContribution: 1,
  priceHalalasPerShare: 110000,
  executedAt: null,
  slaughteredAt: null,
  distributionArea: null,
  familiesServed: null,
  proof: [],
  createdAt: "2026-12-19T10:00:00.000Z",
};

const fullSacrifice = {
  id: SAC_FULL,
  number: 11,
  animal: "camel" as const,
  status: "full" as const,
  totalShares: 7,
  remainingShares: 0,
  maxSharesPerContribution: 7,
  priceHalalasPerShare: 120000,
  executedAt: null,
  slaughteredAt: null,
  distributionArea: null,
  familiesServed: null,
  proof: [],
  createdAt: "2026-12-17T09:00:00.000Z",
};

const executedSacrifice = {
  id: SAC_EXECUTED,
  number: 10,
  animal: "cow" as const,
  status: "executed" as const,
  totalShares: 7,
  remainingShares: 0,
  maxSharesPerContribution: 7,
  priceHalalasPerShare: 95000,
  executedAt: "2026-12-16T12:00:00.000Z",
  slaughteredAt: "2026-12-16",
  distributionArea: { ar: "شرق الرياض", en: "East Riyadh" },
  familiesServed: 14,
  proof: [
    { kind: "photo" as const, url: DATA_PNG },
    { kind: "video" as const, url: "https://cdn.example.com/charity/proof.mp4" },
  ],
  createdAt: "2026-12-15T09:00:00.000Z",
};

const executedSparse = {
  id: SAC_EXECUTED_SPARSE,
  number: 9,
  animal: "sheep" as const,
  status: "executed" as const,
  totalShares: 1,
  remainingShares: 0,
  maxSharesPerContribution: 1,
  priceHalalasPerShare: 110000,
  executedAt: "2026-12-14T12:00:00.000Z",
  slaughteredAt: null,
  distributionArea: null,
  familiesServed: null,
  proof: [],
  createdAt: "2026-12-13T09:00:00.000Z",
};

const sacrificeById = new Map<string, CharitySacrifice>([
  [SAC_OPEN_CAMEL, openCamel],
  [SAC_OPEN_COW, openCow],
  [SAC_OPEN_SHEEP, openSheep],
  [SAC_FULL, fullSacrifice],
  [SAC_EXECUTED, executedSacrifice],
  [SAC_EXECUTED_SPARSE, executedSparse],
]);

type MockOptions = {
  charity?: boolean;
  wallet?: boolean;
  signedIn?: boolean;
  walletBalanceHalalas?: number;
  stats?: {
    month: string;
    sharesCount: number;
    sacrificesExecuted: number;
    familiesServed: number;
  };
  openItems?: CharitySacrifice[];
  executedItems?: CharitySacrifice[];
};

async function stubBase(page: Page, opts: MockOptions = {}) {
  const charity = opts.charity ?? true;
  const wallet = opts.wallet ?? true;
  const signedIn = opts.signedIn ?? true;
  let walletBalance = opts.walletBalanceHalalas ?? 250000;

  await page.route("**/bff/settings/client/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        orderingPaused: false,
        pauseMessageAr: null,
        pauseMessageEn: null,
        features: {
          charity,
          wallet,
          loyalty: true,
          complaints: true,
          stories: true,
        },
      }),
    }),
  );

  await page.route("**/bff/session/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        authenticated: signedIn,
        csrf: "test-csrf-token",
      }),
    }),
  );

  await page.route("**/bff/me/**", (route) => {
    if (!signedIn) {
      return route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ code: "UNAUTHORIZED" }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: USER_ID,
        phone: "+966500000001",
        fullName: "خالد العتيبي",
        marketingConsent: false,
      }),
    });
  });

  await page.route("**/bff/notifications/unread-count/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ count: 0 }),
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

  await page.route("**/bff/wallet/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ balanceHalalas: walletBalance }),
    }),
  );

  await page.route("**/bff/catalog/charity/stats/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(
        opts.stats ?? {
          month: "2026-12",
          sharesCount: 42,
          sacrificesExecuted: 6,
          familiesServed: 85,
        },
      ),
    }),
  );

  await page.route("**/bff/catalog/charity/sacrifices/**", (route) => {
    const reqUrl = new URL(route.request().url());
    const matchId = /\/charity\/sacrifices\/([^/]+)\/?$/.exec(reqUrl.pathname);
    if (matchId) {
      const found = sacrificeById.get(matchId[1]);
      if (!found) {
        return route.fulfill({
          status: 404,
          contentType: "application/json",
          body: JSON.stringify({ code: "NOT_FOUND" }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(found),
      });
    }

    const status = reqUrl.searchParams.get("status");
    const items =
      status === "executed"
        ? (opts.executedItems ?? [executedSacrifice, executedSparse])
        : (opts.openItems ?? [openCamel, openCow, openSheep]);

    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items, nextCursor: null }),
    });
  });

  return {
    setWalletBalance(next: number) {
      walletBalance = next;
    },
  };
}

test.describe("Sahm Al-Khair (charity)", () => {
  test("hub renders intro, stats, all three animals, and executed proof in AR and EN with axe check", async ({
    page,
  }) => {
    await stubBase(page);

    for (const lang of ["ar", "en"] as const) {
      const t = charityCopy[lang];
      await page.goto(`/${lang}/charity/`);

      await expect(page.getByRole("heading", { name: t.title, level: 1 })).toBeVisible();
      await expect(page.getByRole("heading", { name: t.how.title })).toBeVisible();
      await expect(page.getByRole("heading", { name: t.stats.title })).toBeVisible();

      // All three animals shown
      await expect(page.getByText(t.animals.camel, { exact: false }).first()).toBeVisible();
      await expect(page.getByText(t.animals.cow, { exact: false }).first()).toBeVisible();
      await expect(page.getByText(t.animals.sheep, { exact: false }).first()).toBeVisible();

      // Executed proof: photo has descriptive alt, video has controls and no autoplay
      const proofImg = page.locator("main img").first();
      await expect(proofImg).toBeVisible();
      const alt = await proofImg.getAttribute("alt");
      expect(alt && alt.length > 5).toBeTruthy();

      const proofVideo = page.locator("main video").first();
      await expect(proofVideo).toBeVisible();
      expect(await proofVideo.getAttribute("controls")).not.toBeNull();
      expect(await proofVideo.getAttribute("autoplay")).toBeNull();

      // Axe accessibility check
      const results = await new AxeBuilder({ page })
        .include("main")
        .analyze();
      expect(results.violations).toEqual([]);
    }
  });

  test("hub hides stats when all figures are zero and shows executed batches when none are open", async ({
    page,
  }) => {
    await stubBase(page, {
      stats: {
        month: "2026-12",
        sharesCount: 0,
        sacrificesExecuted: 0,
        familiesServed: 0,
      },
      openItems: [],
    });

    const t = charityCopy.en;
    await page.goto("/en/charity/");

    await expect(page.getByRole("heading", { name: t.hub.openEmptyTitle })).toBeVisible();
    await expect(page.getByRole("heading", { name: t.stats.title })).toHaveCount(0);
    await expect(page.getByText(t.batchLabel(t.animals.cow, 10))).toBeVisible();
  });

  test("hub shows not-found when charity feature flag is off", async ({
    page,
  }) => {
    await stubBase(page, { charity: false });
    await page.goto("/en/charity/");
    await expect(page.getByRole("heading", { name: charityCopy.en.title })).toHaveCount(0);
  });

  test("detail page handles full, executed, and open states; self omits onBehalfOf; double click sends one POST", async ({
    page,
  }) => {
    await stubBase(page, { wallet: true, walletBalanceHalalas: 300000 });

    // Full batch
    await page.goto(`/en/charity/${SAC_FULL}/`);
    await expect(
      page.getByRole("heading", { name: charityCopy.en.detail.fullNoticeTitle }),
    ).toBeVisible();

    // Executed batch with proof
    await page.goto(`/en/charity/${SAC_EXECUTED}/`);
    await expect(
      page.getByRole("heading", { name: charityCopy.en.detail.executedTitle }),
    ).toBeVisible();
    await expect(page.getByText("East Riyadh", { exact: false })).toBeVisible();

    // Open batch: wallet payment with self intention + double click creates one POST
    const posts: Array<{ body: Record<string, unknown>; key: string | undefined }> = [];
    await page.route("**/bff/charity/contributions/**", async (route) => {
      if (route.request().method() === "POST") {
        posts.push({
          body: route.request().postDataJSON() as Record<string, unknown>,
          key: route.request().headers()["idempotency-key"],
        });
        await new Promise((r) => setTimeout(r, 150));
        return route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            contribution: {
              id: CONTRIB_PAID,
              sacrifice: openCamel,
              shares: 2,
              amountHalalas: 240000,
              intention: "self",
              onBehalfOf: null,
              status: "paid",
              paidAt: "2026-12-20T10:00:00.000Z",
              expiresAt: null,
              createdAt: "2026-12-20T10:00:00.000Z",
            },
            payment: null,
          }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: CONTRIB_PAID,
          sacrifice: openCamel,
          shares: 2,
          amountHalalas: 240000,
          intention: "self",
          onBehalfOf: null,
          status: "paid",
          paidAt: "2026-12-20T10:00:00.000Z",
          expiresAt: null,
          createdAt: "2026-12-20T10:00:00.000Z",
        }),
      });
    });

    await page.goto(`/en/charity/${SAC_OPEN_CAMEL}/`);
    await expect(
      page.getByRole("heading", { name: charityCopy.en.detail.formTitle }),
    ).toBeVisible();

    // Max shares capped at min(3, 2) = 2
    const plusBtn = page.getByRole("button", { name: charityCopy.en.detail.sharesMore });
    await plusBtn.click();
    await expect(plusBtn).toBeDisabled();

    // Choose wallet
    await page.getByRole("radio", { name: charityCopy.en.detail.walletLabel }).check();

    // Two quick clicks -> one POST
    const submitBtn = page.getByRole("button", { name: charityCopy.en.detail.submitAction });
    await submitBtn.dblclick();

    await expect(page).toHaveURL(new RegExp(`/en/charity/result/\\?contributionId=${CONTRIB_PAID}`));
    await expect(page.getByRole("heading", { name: charityCopy.en.result.paidTitle })).toBeVisible();

    expect(posts).toHaveLength(1);
    expect(posts[0].key).toBeTruthy();
    expect(posts[0].body.shares).toBe(2);
    expect(posts[0].body.intention).toBe("self");
    expect("onBehalfOf" in posts[0].body).toBe(false);
    expect(posts[0].body.paymentMethod).toBe("wallet");
    expect(posts[0].body.channel).toBe("web");
    expect(posts[0].body.locale).toBe("en");

    // Refreshing result page never creates another contribution
    await page.reload();
    await expect(page.getByRole("heading", { name: charityCopy.en.result.paidTitle })).toBeVisible();
    expect(posts).toHaveLength(1);
  });

  test("handles CHARITY_SHARES_UNAVAILABLE, WALLET_INSUFFICIENT, PAYMENT_METHOD_NOT_AVAILABLE, and on_behalf validation", async ({
    page,
  }) => {
    const ctrl = await stubBase(page, { wallet: true, walletBalanceHalalas: 200000 });
    let attemptIndex = 0;
    let walletFetches = 0;

    await page.route("**/bff/wallet/**", (route) => {
      walletFetches += 1;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ balanceHalalas: walletFetches > 1 ? 50000 : 200000 }),
      });
    });

    await page.route("**/bff/charity/contributions/**", (route) => {
      attemptIndex += 1;
      if (attemptIndex === 1) {
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({
            code: "CHARITY_SHARES_UNAVAILABLE",
            details: { remainingShares: 1 },
          }),
        });
      }
      if (attemptIndex === 2) {
        ctrl.setWalletBalance(50000);
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({
            code: "WALLET_INSUFFICIENT",
            details: { balanceHalalas: 50000 },
          }),
        });
      }
      return route.fulfill({
        status: 422,
        contentType: "application/json",
        body: JSON.stringify({
          code: "PAYMENT_METHOD_NOT_AVAILABLE",
        }),
      });
    });

    await page.goto(`/en/charity/${SAC_OPEN_CAMEL}/`);
    await expect(
      page.getByRole("heading", { name: charityCopy.en.detail.formTitle }),
    ).toBeVisible();

    // Switch to on_behalf and test short name validation
    await page.getByRole("radio", { name: charityCopy.en.intentions.on_behalf }).check();
    await page.getByLabel(charityCopy.en.detail.onBehalfLabel).fill("A");
    await page.getByRole("button", { name: charityCopy.en.detail.submitAction }).click();
    await expect(page.getByText(charityCopy.en.detail.onBehalfRequired)).toBeVisible();

    // Enter valid name and trigger CHARITY_SHARES_UNAVAILABLE (1 left)
    await page.getByLabel(charityCopy.en.detail.onBehalfLabel).fill("My late father");
    await page.getByRole("button", { name: charityCopy.en.detail.sharesMore }).click();
    await page.getByRole("button", { name: charityCopy.en.detail.submitAction }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("1 share");

    // Trigger WALLET_INSUFFICIENT -> form kept and wallet refetched
    const fetchesBefore = walletFetches;
    await page.getByRole("radio", { name: charityCopy.en.detail.walletLabel }).check();
    await page.getByRole("button", { name: charityCopy.en.detail.submitAction }).click();
    await expect(page.getByText(charityCopy.en.errors.walletInsufficient)).toBeVisible();
    await expect.poll(() => walletFetches).toBeGreaterThan(fetchesBefore);

    // Trigger PAYMENT_METHOD_NOT_AVAILABLE on card
    await page.getByRole("radio", { name: /card|بطاقة/i }).check();
    await page.getByRole("button", { name: charityCopy.en.detail.submitAction }).click();
    await expect(page.getByText(charityCopy.en.errors.methodUnavailable)).toBeVisible();
  });

  test("wallet option is hidden when wallet flag is off, and signed-out user returns to same choice after login", async ({
    page,
  }) => {
    await stubBase(page, { wallet: false, signedIn: false });
    await page.goto(`/en/charity/${SAC_OPEN_CAMEL}/`);

    await expect(
      page.getByRole("heading", { name: charityCopy.en.detail.formTitle }),
    ).toBeVisible();
    await expect(
      page.getByRole("radio", { name: charityCopy.en.detail.walletLabel }),
    ).toHaveCount(0);

    await page.getByRole("radio", { name: charityCopy.en.intentions.on_behalf }).check();
    await page.getByLabel(charityCopy.en.detail.onBehalfLabel).fill("My mother");
    await page.getByRole("button", { name: charityCopy.en.detail.sharesMore }).click();

    await page.getByRole("button", { name: charityCopy.en.detail.signInAction }).click();
    await expect(page).toHaveURL(/\/en\/login\/\?next=/);

    // Returning to the same page restores the saved choice
    await page.goto(`/en/charity/${SAC_OPEN_CAMEL}/`);
    await expect(page.getByLabel(charityCopy.en.detail.onBehalfLabel)).toHaveValue("My mother");
  });

  test("a batch whose last shares are being paid for by others says so instead of offering them", async ({
    page,
  }) => {
    await stubBase(page);
    await page.route(`**/bff/catalog/charity/sacrifices/${SAC_OPEN_CAMEL}/**`, (route) =>
      route.fulfill({ json: { ...openCamel, remainingShares: 0 } }),
    );
    for (const lang of ["ar", "en"] as const) {
      const t = charityCopy[lang].detail;
      await page.goto(`/${lang}/charity/${SAC_OPEN_CAMEL}/`);
      await expect(page.getByRole("heading", { name: t.heldNoticeTitle })).toBeVisible();
      await expect(page.getByRole("button", { name: t.submitAction })).toHaveCount(0);
    }
  });

  test("the form stays locked while the payment page is opening", async ({ page }) => {
    await stubBase(page);
    let posts = 0;
    await page.route("**/bff/charity/contributions/**", (route) => {
      posts += 1;
      return route.fulfill({
        status: 201,
        json: {
          contribution: {
            id: CONTRIB_PENDING,
            sacrifice: openCamel,
            shares: 1,
            amountHalalas: 120000,
            intention: "self",
            onBehalfOf: null,
            status: "pending_payment",
            paidAt: null,
            expiresAt: "2026-12-20T10:15:00.000Z",
            createdAt: "2026-12-20T10:00:00.000Z",
          },
          payment: {
            id: "9b8c7d6e-5f4a-4b3c-8d2e-1f0a9b8c7d6e",
            method: "mada",
            status: "initiated",
            amountHalalas: 120000,
            nextAction: {
              type: "redirect",
              redirectUrl: "https://pay.example.com/session",
              returnUrl: "https://api.example.com/return",
            },
            createdAt: "2026-12-20T10:00:00.000Z",
          },
        },
      });
    });
    // The payment provider answers slowly: the customer still sees our page and may click again.
    let open = () => {};
    const opened = new Promise<void>((resolve) => (open = resolve));
    await page.route("https://pay.example.com/**", async (route) => {
      await opened;
      await route.fulfill({ contentType: "text/html", body: "<h1>Pay</h1>" });
    });

    await page.goto(`/en/charity/${SAC_OPEN_CAMEL}/`);
    const asked = page.waitForRequest("https://pay.example.com/**");
    await page
      .getByRole("button", { name: charityCopy.en.detail.submitAction })
      .click({ noWaitAfter: true });
    await asked;
    await expect(
      page.getByRole("button", { name: charityCopy.en.detail.submittingAction }),
    ).toBeDisabled();
    open();
    await expect(page.getByRole("heading", { name: "Pay" })).toBeVisible();
    expect(posts).toBe(1);
  });

  test("result page polls pending_payment until paid and handles failed state", async ({
    page,
  }) => {
    await stubBase(page);
    let pollCount = 0;

    await page.route(`**/bff/charity/contributions/${CONTRIB_PENDING}/**`, (route) => {
      pollCount += 1;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: CONTRIB_PENDING,
          sacrifice: openCamel,
          shares: 1,
          amountHalalas: 120000,
          intention: "on_behalf",
          onBehalfOf: "والدي",
          status: pollCount >= 2 ? "paid" : "pending_payment",
          paidAt: pollCount >= 2 ? "2026-12-20T10:02:00.000Z" : null,
          expiresAt: pollCount >= 2 ? null : "2026-12-20T10:15:00.000Z",
          createdAt: "2026-12-20T10:00:00.000Z",
        }),
      });
    });

    await page.route(`**/bff/charity/contributions/${CONTRIB_FAILED}/**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: CONTRIB_FAILED,
          sacrifice: openCamel,
          shares: 1,
          amountHalalas: 120000,
          intention: "self",
          onBehalfOf: null,
          status: "failed",
          paidAt: null,
          expiresAt: null,
          createdAt: "2026-12-20T10:00:00.000Z",
        }),
      }),
    );

    await page.goto(`/ar/charity/result/?contributionId=${CONTRIB_PENDING}`);
    await expect(
      page.getByRole("heading", { name: charityCopy.ar.result.pendingTitle }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: charityCopy.ar.result.paidTitle }),
    ).toBeVisible({ timeout: 8000 });
    expect(pollCount).toBeGreaterThanOrEqual(2);

    await page.goto(`/en/charity/result/?contributionId=${CONTRIB_FAILED}`);
    await expect(
      page.getByRole("heading", { name: charityCopy.en.result.failedTitle }),
    ).toBeVisible();
  });

  test("my contributions page renders paged list inside AccountShell with all statuses and proof", async ({
    page,
  }) => {
    await stubBase(page);

    await page.route("**/bff/charity/contributions/**", (route) => {
      const reqUrl = new URL(route.request().url());
      const cursor = reqUrl.searchParams.get("cursor");
      if (cursor === "page-2") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            items: [
              {
                id: CONTRIB_FAILED,
                sacrifice: openSheep,
                shares: 1,
                amountHalalas: 110000,
                intention: "self",
                onBehalfOf: null,
                status: "failed",
                paidAt: null,
                expiresAt: null,
                createdAt: "2026-12-18T08:00:00.000Z",
              },
            ],
            nextCursor: null,
          }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            {
              id: CONTRIB_PAID,
              sacrifice: executedSacrifice,
              shares: 2,
              amountHalalas: 190000,
              intention: "on_behalf",
              onBehalfOf: "والدي رحمه الله",
              status: "paid",
              paidAt: "2026-12-15T10:00:00.000Z",
              expiresAt: null,
              createdAt: "2026-12-15T09:55:00.000Z",
            },
            {
              id: CONTRIB_PENDING,
              sacrifice: openCamel,
              shares: 1,
              amountHalalas: 120000,
              intention: "self",
              onBehalfOf: null,
              status: "pending_payment",
              paidAt: null,
              expiresAt: "2026-12-20T10:15:00.000Z",
              createdAt: "2026-12-20T10:00:00.000Z",
            },
          ],
          nextCursor: "page-2",
        }),
      });
    });

    await page.goto("/ar/charity/contributions/");
    const t = charityCopy.ar;
    await expect(
      page.getByRole("heading", { name: t.contributions.title, level: 1 }),
    ).toBeVisible();
    await expect(page.getByText(t.contributionStatuses.paid, { exact: true })).toBeVisible();
    await expect(
      page.getByText(t.contributionStatuses.pending_payment, { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("والدي رحمه الله", { exact: false })).toBeVisible();
    await expect(page.getByText("شرق الرياض", { exact: false })).toBeVisible();

    await page.getByRole("button", { name: t.hub.loadMore }).click();
    await expect(page.getByText(t.contributionStatuses.failed, { exact: true })).toBeVisible();

    const results = await new AxeBuilder({ page }).include("main").analyze();
    expect(results.violations).toEqual([]);

    // Proof photos and videos have their own size: they must not widen the page on a phone.
    await page.setViewportSize({ width: 360, height: 800 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      )
      .toBe(0);
  });

  test("notifications route charity target when flag is on, and only mark read when flag is off or campaign", async ({
    page,
  }) => {
    const readIds: string[] = [];

    const stubNotifications = async (charityEnabled: boolean) => {
      await stubBase(page, { charity: charityEnabled });
      await page.route("**/bff/notifications/**", (route) => {
        const reqUrl = new URL(route.request().url());
        if (reqUrl.pathname.endsWith("/unread-count/")) {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ count: 3 }),
          });
        }
        const readMatch = /\/notifications\/([^/]+)\/read\/?$/.exec(reqUrl.pathname);
        if (readMatch && route.request().method() === "POST") {
          readIds.push(readMatch[1]);
          return route.fulfill({ status: 204, body: "" });
        }
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            items: [
              {
                id: NOTIF_CHARITY,
                type: "charity_executed",
                titleAr: "تم تنفيذ ذبيحة سهم الخير",
                titleEn: "Charity sacrifice executed",
                bodyAr: "توثيق التنفيذ متاح الآن.",
                bodyEn: "Execution proof is now available.",
                data: { route: "charity", id: SAC_EXECUTED },
                readAt: null,
                createdAt: "2026-12-20T09:00:00.000Z",
              },
              {
                id: NOTIF_CAMPAIGN,
                type: "campaign",
                titleAr: "عرض موسمي",
                titleEn: "Seasonal campaign",
                bodyAr: "تفاصيل العرض الجديد.",
                bodyEn: "Details of our seasonal campaign.",
                data: { route: "campaign", id: "99999999-9999-4999-8999-999999999999" },
                readAt: null,
                createdAt: "2026-12-20T08:00:00.000Z",
              },
              {
                id: NOTIF_ORDER,
                type: "confirmed",
                titleAr: "تأكد طلبك",
                titleEn: "Order confirmed",
                bodyAr: "طلبك قيد التجهيز.",
                bodyEn: "Your order is being prepared.",
                data: { route: "order", id: ORDER_ID },
                readAt: null,
                createdAt: "2026-12-20T07:00:00.000Z",
              },
            ],
            nextCursor: null,
          }),
        });
      });
    };

    // Flag ON: charity notification navigates to charity/{id}/
    await stubNotifications(true);
    await page.goto("/en/notifications/");
    await expect(page.getByText("Charity sacrifice executed")).toBeVisible();

    // Campaign only marks read, stays on /notifications/
    await page.getByRole("button", { name: /Seasonal campaign/ }).click();
    await expect(page).toHaveURL(/\/en\/notifications\//);
    await expect.poll(() => readIds).toContain(NOTIF_CAMPAIGN);

    // Charity link points to /en/charity/{id}/
    const charityLink = page.getByRole("link", { name: /Charity sacrifice executed/ });
    await expect(charityLink).toHaveAttribute("href", `/en/charity/${SAC_EXECUTED}/`);

    // Order link still points to /en/orders/{id}/
    const orderLink = page.getByRole("link", { name: /Order confirmed/ });
    await expect(orderLink).toHaveAttribute("href", `/en/orders/${ORDER_ID}/`);

    // Flag OFF: charity notification is a button (mark read only, no navigation)
    readIds.length = 0;
    await page.unrouteAll();
    await stubNotifications(false);
    await page.goto("/en/notifications/");
    await expect(page.getByText("Charity sacrifice executed")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Charity sacrifice executed/ }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: /Charity sacrifice executed/ }).click();
    await expect(page).toHaveURL(/\/en\/notifications\//);
    await expect.poll(() => readIds).toContain(NOTIF_CHARITY);
  });

  test("hub has no horizontal overflow across 360, 390, 768, and 1440 px viewports", async ({
    page,
  }) => {
    await stubBase(page);
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/ar/charity/");
      await expect(
        page.getByRole("heading", { name: charityCopy.ar.title, level: 1 }),
      ).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }
  });
});
