import { test, expect, type Page } from "@playwright/test";
import { createServer } from "node:http";
import { once } from "node:events";
import { checkoutCopy } from "../src/content/checkout";
import { sar } from "../../../packages/ui/format";
import AxeBuilder from "@axe-core/playwright";
import { existsSync } from "node:fs";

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
    addresses: "covered",
    blocked: false,
    saved: false,
    status: "initiated",
    reads: 0,
    fail: false,
    hold: false,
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
  if (route.startsWith("checkout/payment-methods"))
    return send({
      items: (route.includes("?") || state.blocked
        ? ["card"]
        : ["cod", "card"]
      ).map((method) => ({ method, isAvailable: true })),
      walletBalanceHalalas: 0,
      totalHalalas,
    });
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
    if (state.fail) return send({ code: "SERVICE_UNAVAILABLE" }, 503);
    if (body.paymentMethod === "cod") {
      state.status = "cod";
      return send({ order: { ...order, status: "new" }, payment: null }, 201);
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
