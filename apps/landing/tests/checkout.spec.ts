import { test, expect, type Page } from "@playwright/test";
import { createServer } from "node:http";
import { once } from "node:events";
import { checkoutCopy } from "../src/content/checkout";
import { sar } from "../../../packages/ui/format";
import AxeBuilder from "@axe-core/playwright";
import { settle } from "./settle";

const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const result = "/checkout/result/?orderId=" + id;
const hosted = "https://gateway.invalid/hosted";
const name = { ar: "خروف نعيمي", en: "Naimi lamb" };
const slot = { start: "10:00", end: "14:00" };
const day = {
  date: "2027-01-12",
  isAvailable: true,
  reason: null,
  window: slot,
};
const line = {
  id,
  productId: id,
  name,
  imageUrl: "/images/lamb-raw.jpg",
  size: { id, tag: { ar: "وسط", en: "Medium" }, approxWeightGrams: 12000 },
  quantity: 1,
  unitPriceHalalas: 95000,
  totalHalalas: 95000,
  exclusions: [],
  packaging: "vacuum",
};
function fixture() {
  return {
    paused: false,
    consumed: false,
    addresses: "covered",
    blocked: false,
    saved: false,
    status: "initiated",
    reads: 0,
    fail: false,
    failCode: null as string | null,
    failDetails: undefined as Record<string, unknown> | undefined,
    hold: false,
    walletFlag: false,
    loyaltyFlag: false,
    walletBalance: 0,
    pointsBalance: 20000,
    keys: [] as string[],
    payments: 0,
    bodies: [] as unknown[],
    queries: [] as string[],
  };
}
let f = fixture();
const api = createServer(async (req, res) => {
  const state = f;
  const path = req.url ?? "";
  state.queries.push(path);
  const send = (data: unknown, code = 200) => {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw || "{}");
  const ar = req.headers["accept-language"] === "ar";
  const address = {
    id,
    label: ar ? "المنزل" : "Home",
    city: ar ? "الرياض" : "Riyadh",
    district: ar ? "الملقا" : "Al Malqa",
    isDefault: true,
    isCovered: state.addresses === "covered",
  };
  if (path === "/v1/public/auth/otp/request")
    return send({ expiresInSeconds: 120, resendAfterSeconds: 60 });
  if (path === "/v1/public/auth/otp/verify")
    return send({
      accessToken: "fixture",
      refreshToken: "fixture",
      accessTokenExpiresInSeconds: 900,
      refreshTokenExpiresInSeconds: 3600,
      principal: { id },
      profileComplete: true,
    });
  if (path === "/v1/public/settings/client")
    return send({
      paused: { isPaused: state.paused },
      codEnabled: true,
      codMaxOrderHalalas: state.blocked ? 50000 : 100000,
      features: {
        wallet: state.walletFlag,
        loyalty: state.loyaltyFlag,
      },
    });
  if (req.headers.authorization !== "Bearer fixture")
    return send({ code: "UNAUTHORIZED" }, 401);
  const route = path.replace("/v1/customer/", "");
  if (route === "me")
    return send({ id, name: "Customer", profileComplete: true });
  if (route === "addresses")
    return send({ items: state.addresses === "none" ? [] : [address] });
  if (route.startsWith("checkout/days?method="))
    return send({
      items: [
        {
          date: "2027-01-11",
          isAvailable: false,
          reason: "FULL",
          window: null,
        },
        day,
      ],
    });
  if (route === "cart/fulfilment") {
    if (
      body.date !== day.date ||
      body.addressId !== id ||
      body.method !== "delivery"
    )
      return send({ code: "VALIDATION_FAILED" }, 400);
    state.saved = true;
  }
  const totalHalalas = state.saved ? 97000 : 95000;
  if (route === "cart" && state.consumed)
    return send({
      lines: [],
      vendor: null,
      fulfilment: null,
      coupon: null,
      subtotalHalalas: 0,
      deliveryFeeHalalas: 0,
      discountHalalas: 0,
      totalHalalas: 0,
      vatHalalas: 0,
      minOrderRemainingHalalas: 0,
      issues: [],
      canCheckout: false,
    });
  if (route === "cart" || route === "cart/fulfilment")
    return send({
      lines: [line],
      vendor: { id, name: { ar: "ملحمة نجد", en: "Najd Butchery" } },
      fulfilment: state.saved
        ? { method: "delivery", date: day.date, addressId: id }
        : null,
      subtotalHalalas: 95000,
      deliveryFeeHalalas: totalHalalas - 95000,
      discountHalalas: 0,
      totalHalalas,
      vatHalalas: state.saved ? 12652 : 12391,
      minOrderRemainingHalalas: 0,
      issues: [],
      canCheckout: true,
    });
  if (route === "points") {
    if (!state.loyaltyFlag)
      return send(
        { code: "FEATURE_DISABLED", details: { feature: "loyalty" } },
        404,
      );
    return send({
      balancePoints: state.pointsBalance,
      balanceValueHalalas: state.pointsBalance,
      expiringPoints: 0,
      expiringAt: null,
      tier: {
        current: "gold",
        nextTier: "platinum",
        pointsToNext: 1000,
        earnedPoints12m: 4000,
        nextThreshold: 5000,
      },
      pointsPerRiyal: 1,
      halalasPerPoint: 1,
      minimumRedeemPoints: 500,
      maxRedeemPercent: 50,
      bonusActions: [],
    });
  }
  if (route.startsWith("checkout/payment-methods")) {
    const baseItems: Array<{
      method: string;
      isAvailable: boolean;
      reason: string | null;
    }> = (route.includes("?") || state.blocked
      ? ["card"]
      : ["cod", "card"]
    ).map((method) => ({ method, isAvailable: true, reason: null }));
    if (state.walletFlag && !route.includes("?")) {
      baseItems.push({
        method: "wallet",
        isAvailable: state.walletBalance >= totalHalalas,
        reason:
          state.walletBalance >= totalHalalas ? null : "INSUFFICIENT_BALANCE",
      });
    }
    return send({
      items: baseItems,
      walletBalanceHalalas: state.walletFlag ? state.walletBalance : 0,
      totalHalalas,
    });
  }
  const order = {
    id,
    number: "JZ-270111-0012",
    status:
      state.status === "captured"
        ? "confirmed"
        : state.status === "cod"
          ? "new"
          : "pending_payment",
    payment: { status: state.status },
    paymentMethod: state.status === "cod" ? "cod" : "card",
    items: [line],
    address,
    fulfilment: "delivery",
    fulfilmentDate: day.date,
    window: slot,
    totalHalalas: 97000,
  };
  if (route === "orders/" + id) {
    state.reads++;
    return state.status === "missing"
      ? send({ code: "NOT_FOUND" }, 404)
      : send(order);
  }
  if (route === "orders" || route === "orders/" + id + "/payments") {
    state.bodies.push(body);
    if (route === "orders")
      state.keys.push(String(req.headers["idempotency-key"] ?? ""));
    else state.payments++;
    while (state.hold && !res.destroyed)
      await new Promise((resolve) => setTimeout(resolve, 30));
    if (state.failCode) {
      const code = state.failCode;
      const details = state.failDetails;
      state.failCode = null;
      state.failDetails = undefined;
      return send(
        { code, ...(details ? { details } : {}) },
        code === "POINTS_REDEMPTION_OUT_OF_RANGE" ? 422 : 409,
      );
    }
    if (state.fail) return send({ code: "SERVICE_UNAVAILABLE" }, 503);
    if (body.paymentMethod === "cod" || body.paymentMethod === "wallet") {
      state.consumed = true;
      state.status = body.paymentMethod === "wallet" ? "captured" : "cod";
      return send(
        {
          order: {
            ...order,
            paymentMethod: body.paymentMethod,
            status: body.paymentMethod === "wallet" ? "confirmed" : "new",
          },
          payment: null,
        },
        201,
      );
    }
    return send(
      { order, payment: { nextAction: { redirectUrl: hosted } } },
      201,
    );
  }
  send({ code: "NOT_FOUND" }, 404);
});
test.beforeAll(async () => {
  expect(process.env.API_ORIGIN).toBe("http://127.0.0.1:3999");
  api.listen(3999, "127.0.0.1");
  await once(api, "listening");
});
test.afterAll(() => {
  api.close();
  api.closeAllConnections();
});
test.beforeEach(async ({ page }) => {
  f = fixture();
  await page.route(hosted, (route) =>
    route.fulfill({ contentType: "text/html", body: "Hosted fixture" }),
  );
});
async function login(page: Page, lang = "en") {
  await page.goto("/" + lang + "/login/");
  await page.getByPlaceholder("05XXXXXXXX").fill("0512345678");
  await page.locator("main button[type=submit]").click();
  await page.getByPlaceholder("000000").fill("123456");
  await page.locator("main button[type=submit]").click();
  await page.waitForURL("**/" + lang + "/account/");
}
const radio = (page: Page, value: string) =>
  page.locator('input[type=radio][value="' + value + '"]');
const place = (page: Page) =>
  page.getByRole("button", { name: "Place order", exact: true });
test("CSRF, double submission and ambiguous refresh", async ({ page }) => {
  await login(page);
  for (const [path, method] of [
    ["orders", "POST"],
    ["cart/fulfilment", "PATCH"],
    ["orders/" + id + "/payments", "POST"],
  ]) {
    expect(
      await page.evaluate(
        async ([p, m]) =>
          (await fetch("/bff/" + p + "/", { method: m })).status,
        [path, method],
      ),
    ).toBe(403);
  }
  await page.goto("/en/checkout/");
  await radio(page, day.date).check();
  await radio(page, "cod").check();
  await expect(place(page)).toBeEnabled();
  f.fail = true;
  await place(page).evaluate((el) => {
    (el as HTMLElement).click();
    (el as HTMLElement).click();
  });
  await expect(
    page.getByText(checkoutCopy.en.errors.SERVICE_UNAVAILABLE),
  ).toBeVisible();
  expect(f.keys).toHaveLength(1);
  f.fail = false;
  await page.reload();
  await radio(page, "cod").check();
  await place(page).click();
  await expect(page.getByText(checkoutCopy.en.placed.codReview)).toBeVisible();
  expect(f.keys[0]).toBeTruthy();
  expect(f.keys).toEqual([f.keys[0], f.keys[0]]);
});
test("redirect and retry keep order", async ({ page }) => {
  await login(page);
  await page.goto("/en/checkout/");
  await radio(page, day.date).check();
  await radio(page, "card").check();
  await place(page).click();
  await expect(page).toHaveURL(hosted);
  f.status = "failed";
  await page.goto("/en" + result + "&status=paid");
  await page.getByRole("button", { name: "Retry payment" }).click();
  await expect(page).toHaveURL(hosted);
  expect(f.keys).toHaveLength(1);
  expect(f.payments).toBe(1);
  expect(f.queries).toContain(
    "/v1/customer/checkout/payment-methods?orderId=" + id,
  );
  expect(f.bodies).toEqual(
    Array(2).fill({ channel: "web", locale: "en", paymentMethod: "card" }),
  );
});
test("resume authenticated return and poll to paid", async ({ page }) => {
  await page.goto("/en" + result);
  await page.waitForURL("**/login/?next=*");
  await page.getByPlaceholder("05XXXXXXXX").fill("0512345678");
  await page.locator("main button[type=submit]").click();
  await page.getByPlaceholder("000000").fill("123456");
  await page.locator("main button[type=submit]").click();
  await expect(
    page.getByText(checkoutCopy.en.result.pending.title),
  ).toBeVisible();
  f.status = "captured";
  await expect(
    page.getByText(checkoutCopy.en.placed.title, { exact: true }),
  ).toBeVisible({ timeout: 12000 });
  expect(f.reads).toBeGreaterThan(1);
});
test("timeout, manual refresh and ownership", async ({ page }) => {
  test.setTimeout(100000);
  await login(page);
  await page.goto("/en" + result);
  const refresh = page.getByRole("button", { name: "Refresh status" });
  await expect(refresh).toBeVisible({ timeout: 75000 });
  expect(f.reads).toBeLessThan(14);
  f.status = "missing";
  await refresh.click();
  await expect(
    page.getByText(checkoutCopy.en.result.notFound.title),
  ).toBeVisible();
});

for (const lang of ["ar", "en"] as const)
  for (const width of [375, 768, 1024, 1440]) {
    test("checkout " + lang + " " + width, async ({ page }) => {
      test.setTimeout(180000);
      await page.setViewportSize({ width, height: 900 });
      await login(page, lang);
      const t = checkoutCopy[lang];
      const base = "/" + lang;
      const submit = page.getByRole("button", {
        name: t.action.place,
        exact: true,
      });
      const cod = radio(page, "cod");
      async function shot(state: string, heading?: string) {
        await page.evaluate(async () => {
          await document.fonts.ready;
          window.scrollTo(0, 0);
        });
        // Keep the complete sticky summary beside the payment options on desktop.
        if (width >= 1024 && heading === t.payment.title)
          heading = t.day.deliveryTitle;
        if (heading)
          await page
            .getByRole("heading", { name: heading, exact: true })
            .first()
            .evaluate((el) =>
              window.scrollBy(0, el.getBoundingClientRect().top - 100),
            );
        await settle(page);
        const file = ["phase6", lang, width, state].join("-") + ".png";
        const png = await page.screenshot({
          path: "screens/" + file,
          animations: "disabled",
          fullPage: state === "placed",
        });
        expect.soft(png).toMatchSnapshot([file], { maxDiffPixels: 0 });
        expect
          .soft(
            await page.evaluate(() => document.documentElement.scrollWidth),
            state,
          )
          .toBeLessThanOrEqual(width);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect
          .soft(
            violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
            state,
          )
          .toEqual([]);
      }
      async function checkout() {
        await page.goto(base + "/checkout/");
        await expect(cod).toBeVisible();
        await expect(
          page.getByText(t.day.reasons.FULL, { exact: true }),
        ).toBeVisible();
        await expect(radio(page, "2027-01-11")).toBeDisabled();
      }
      f.addresses = "none";
      await checkout();
      await expect(page.getByText(t.fulfilment.emptyTitle)).toBeVisible();
      await expect(submit).toBeDisabled();
      await shot("empty");
      f.addresses = "outside";
      await checkout();
      await expect(radio(page, id)).toBeDisabled();
      await shot("outside", t.fulfilment.title);
      f.addresses = "covered";
      f.paused = true;
      await checkout();
      await expect(
        page.getByRole("heading", { name: t.paused.title, exact: true }),
      ).toBeVisible();
      await expect(submit).toBeDisabled();
      const reason =
        width < 768 ? "checkout-missing-mobile" : "checkout-missing-desktop";
      await expect(submit).toHaveAttribute("aria-describedby", reason);
      await expect(page.locator("#" + reason)).toBeVisible();
      await expect(page.locator("#" + reason)).toHaveText(t.paused.fallback);
      await shot("paused");
      f.paused = false;
      f.blocked = true;
      await checkout();
      await expect(cod).toBeDisabled();
      await expect(
        page.getByText(t.payment.codMax(sar(50000, lang))),
      ).toBeVisible();
      await shot("cod-blocked", t.payment.title);
      f.blocked = false;
      await checkout();
      await expect(radio(page, id)).toBeChecked();
      await shot("address");
      await shot("days", t.day.deliveryTitle);
      await shot("sticky-disabled", t.review.title);
      await radio(page, day.date).check();
      await expect(page.getByTestId("checkout-total")).toContainText(
        sar(97000, lang),
      );
      await expect(cod).toBeEnabled();
      await shot("cod-allowed", t.payment.title);
      await cod.check();
      await expect(submit).toBeEnabled();
      await shot("sticky-ready", t.payment.title);
      await shot("review", t.review.title);
      f.hold = true;
      try {
        await submit.click();
        await expect.poll(() => f.keys.length).toBe(1);
        await expect(submit).toBeDisabled();
        await shot("placing", t.review.title);
      } finally {
        f.hold = false;
      }
      await expect(page.getByText(t.placed.codReview)).toBeVisible();
      expect(f.bodies[0]).toEqual({
        channel: "web",
        locale: lang,
        paymentMethod: "cod",
      });
      await expect(page.getByTestId("header-cart-count")).toBeEmpty();
      await shot("placed");
      await expect(
        page.getByRole("link", { name: t.placed.track, exact: true }),
      ).toHaveAttribute("href", `/${lang}/orders/JZ-270111-0012/`);
      await expect(page).toHaveURL(/\/orders\/JZ-270111-0012\/placed\//);
      f.status = "initiated";
      await page.goto(base + result);
      await expect(page.getByText(t.result.pending.title)).toBeVisible();
      await shot("pending");
      f.status = "failed";
      await page.reload();
      await expect(
        page.getByRole("button", { name: t.result.retry.submit }),
      ).toBeVisible();
      await shot("failed");
    });
  }

test("checkout with points, partial wallet, new idempotency key on points change, and error recovery", async ({
  page,
}) => {
  f.loyaltyFlag = true;
  f.walletFlag = true;
  f.walletBalance = 10000;
  f.pointsBalance = 20000;

  await login(page);
  await page.goto("/en/checkout/");
  await expect(page.getByTestId("checkout-points-box")).toBeVisible();

  await radio(page, day.date).check();
  await expect(page.getByTestId("checkout-total")).toContainText(
    sar(97000, "en"),
  );

  // Turn on points: starts at max (20000 pts = SAR 200.00)
  const pointsSwitch = page
    .getByTestId("checkout-points-box")
    .getByRole("switch");
  await pointsSwitch.check();
  await expect(page.getByTestId("checkout-points-discount")).toContainText(
    sar(20000, "en"),
  );
  await expect(page.getByTestId("checkout-total")).toContainText(
    sar(77000, "en"),
  );

  // Change points to 10000 pts (SAR 100.00)
  const pointsField = page
    .getByTestId("checkout-points-box")
    .locator('input[type="number"]');
  await pointsField.fill("10000");
  await expect(page.getByTestId("checkout-points-discount")).toContainText(
    sar(10000, "en"),
  );
  await expect(page.getByTestId("checkout-total")).toContainText(
    sar(87000, "en"),
  );

  // Enable partial wallet (SAR 100.00) + COD
  await page.getByRole("switch", { name: /Use wallet balance/i }).check();
  await expect(page.getByTestId("checkout-wallet-paid")).toContainText(
    sar(10000, "en"),
  );
  await expect(page.getByTestId("checkout-remaining")).toContainText(
    sar(77000, "en"),
  );
  await radio(page, "cod").check();

  // First attempt fails with POINTS_INSUFFICIENT -> lowers balance and keeps day/method
  f.failCode = "POINTS_INSUFFICIENT";
  f.pointsBalance = 6000;
  await place(page).click();
  await expect(
    page.getByText(checkoutCopy.en.errors.POINTS_INSUFFICIENT),
  ).toBeVisible();
  await expect(pointsField).toHaveValue("6000");
  await expect(radio(page, day.date)).toBeChecked();

  // Second attempt fails with POINTS_REDEMPTION_OUT_OF_RANGE -> clamps to details bounds
  f.failCode = "POINTS_REDEMPTION_OUT_OF_RANGE";
  f.failDetails = { minimumPoints: 500, maximumPoints: 4000 };
  await place(page).click();
  await expect(
    page.getByText(checkoutCopy.en.errors.pointsOutOfRange("500", "4000")),
  ).toBeVisible();
  await expect(pointsField).toHaveValue("4000");

  // Third attempt succeeds with new idempotency key (pointsToRedeem changed each time)
  await place(page).click();
  await expect(page.getByText(checkoutCopy.en.placed.codReview)).toBeVisible();
  expect(f.keys).toHaveLength(3);
  expect(new Set(f.keys).size).toBe(3);
  expect(f.bodies[2]).toEqual({
    channel: "web",
    locale: "en",
    paymentMethod: "cod",
    walletAmountHalalas: 10000,
    pointsToRedeem: 4000,
  });
});

test("checkout wallet covers full total after points without walletAmountHalalas", async ({
  page,
}) => {
  f.loyaltyFlag = true;
  f.walletFlag = true;
  // Pre-points total is 97000, so payment-methods marks wallet INSUFFICIENT_BALANCE,
  // but after 20000 pts discount, total is 77000 <= 80000 wallet balance.
  f.walletBalance = 80000;
  f.pointsBalance = 20000;

  await login(page);
  await page.goto("/en/checkout/");
  await radio(page, day.date).check();

  const walletRadio = radio(page, "wallet");
  await expect(walletRadio).toBeDisabled();

  await page.getByTestId("checkout-points-box").getByRole("switch").check();
  await expect(walletRadio).toBeEnabled();
  await walletRadio.check();
  await place(page).click();

  await expect(page.getByText(checkoutCopy.en.placed.confirmed)).toBeVisible();
  expect(f.bodies[0]).toEqual({
    channel: "web",
    locale: "en",
    paymentMethod: "wallet",
    pointsToRedeem: 20000,
  });
});

test("checkout hides points and wallet when feature flags are off", async ({
  page,
}) => {
  f.loyaltyFlag = false;
  f.walletFlag = false;
  f.walletBalance = 50000;

  await login(page);
  await page.goto("/en/checkout/");
  await expect(radio(page, day.date)).toBeVisible();
  await expect(page.getByTestId("checkout-points-box")).toHaveCount(0);
  await expect(radio(page, "wallet")).toHaveCount(0);
});
