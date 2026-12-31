import { EMPTY_CART } from "../src/features/checkout/helpers";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { Schema } from "../src/features/feed/shared";
const id = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
  createdAt = "2026-12-24T12:00:00Z";
const item: Schema["FeedBuyRequestResponseDto"] = {
  id,
  createdAt,
  expiresAt: "2027-01-06T12:00:00Z",
  status: "open",
  city: "Riyadh",
  quantity: 5,
  unit: "ton",
  type: { id, code: "alfalfa", name: { ar: "برسيم", en: "Alfalfa" } },
  unitWeightKg: null,
  budgetHalalasPerUnit: null,
  neededBy: null,
  notes: null,
  requester: { firstName: null },
  responsesCount: 0,
  location: null,
  distanceKm: null,
};
test.beforeEach(async ({ page }) => {
  await page.route("**/bff/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/bff/cart/") return route.fulfill({ json: EMPTY_CART });
    if (path === "/bff/notifications/unread-count/")
      return route.fulfill({ json: { count: 0 } });
    if (path === "/bff/chat/unread/")
      return route.fulfill({ json: { conversations: 0, messages: 0 } });
    if (path === "/bff/me/")
      return route.fulfill({ status: 401, json: { code: "UNAUTHORIZED" } });
    if (path.endsWith("/settings/client/"))
      return route.fulfill({ json: { features: { feed: true, chat: true } } });
    if (path.endsWith("/cities/"))
      return route.fulfill({ json: { cities: ["Riyadh"] } });
    if (path.endsWith("/buy-requests/" + id + "/"))
      return route.fulfill({ json: item });
    if (path.endsWith("/listings/" + id + "/"))
      return route.fulfill({
        status: 404,
        json: {
          code: "FEED_LISTING_NOT_FOUND",
          details: { reason: "expired" },
        },
      });
    return route.fulfill({
      json: {
        items: path.endsWith("/buy-requests/") ? [item] : [],
        nextCursor: null,
        totalCount: path.endsWith("/buy-requests/") ? 1 : 0,
      },
    });
  });
});
test("empty search and expired listing", async ({ page }) => {
  await page.goto("/en/feed/");
  await page.getByLabel("Search listings").fill("hay");
  await page.getByRole("button", { name: "Show results" }).click();
  await expect(page).toHaveURL(/q=hay/);
  await expect(page.getByText(/No matches yet/)).toBeVisible();
  await page.goto("/en/feed/" + id + "/");
  await expect(page.getByRole("heading", { name: "Expired" })).toBeVisible();
});
test("guest returns to request after login", async ({ page }) => {
  await page.goto("/en/feed/requests/");
  await page.getByText(/Wanted 5 tons/).click();
  await expect(
    page.getByText("Jazlah customer", { exact: false }).first(),
  ).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations,
  ).toEqual([]);
  await page.getByRole("button", { name: "Send your offer" }).click();
  await expect(page).toHaveURL(/login/);
  expect(new URL(page.url()).searchParams.get("next")).toBe(
    "/en/feed/requests/" + id + "/",
  );
});
for (const lang of ["ar", "en"])
  test("responsive feed and whole header links " + lang, async ({ page }) => {
    await page.route("**/bff/settings/client/**", (r) =>
      r.fulfill({
        json: {
          features: {
            feed: true,
            chat: true,
            kitchens: true,
            occasions: true,
            charity: true,
          },
        },
      }),
    );
    await page.goto("/" + lang + "/feed/");
    await expect(page.locator("main h1")).toBeVisible();
    for (const width of [360, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        )
        .toBe(true);
      if (width >= 1024) {
        await expect(
          page.locator('.site-nav [href="/' + lang + '/feed/"]'),
        ).toBeVisible();
        await expect
          .poll(() =>
            page.locator(".site-nav").evaluate((nav) => {
              // The collapsed panels have their own vertical layout.
              const boxes = Array.from(
                nav.querySelectorAll(
                  ":scope > a, :scope > div > a, :scope > details > summary, :scope > div > details > summary",
                ),
              )
                .filter((x) => getComputedStyle(x).visibility === "visible")
                .map((x) => x.getBoundingClientRect())
                .filter((x) => x.width > 0)
                .sort((a, b) => a.x - b.x);
              return boxes
                .filter(
                  (x, i) =>
                    x.left < 0 ||
                    x.right > innerWidth ||
                    (i > 0 && boxes[i - 1].right > x.left + 1),
                )
                .map((x) => ({
                  width: innerWidth,
                  left: x.left,
                  right: x.right,
                }));
            }),
          )
          .toEqual([]);
      }
    }
  });
test("chat switch leaves the guest board readable without offers", async ({
  page,
}) => {
  await page.route("**/bff/settings/client/**", (r) =>
    r.fulfill({ json: { features: { feed: true, chat: false } } }),
  );
  await page.goto("/en/feed/requests/" + id + "/");
  await expect(page.getByText(/Wanted 5 tons/)).toBeVisible();
  await expect(page.getByText("Send your offer")).toHaveCount(0);
});
const customer: Schema["CustomerMeResponseDto"] = {
  userId: id,
  phone: "",
  audience: "customer",
  organisationId: null,
  sessionId: id,
  fullName: "Buyer",
  email: null,
  preferredLanguage: "en",
  profileComplete: true,
  marketingConsent: { granted: false, changedAt: null },
};
const profile: Schema["FeedMeResponseDto"] = {
  sellerStatus: "none",
  feedBanned: false,
  isSeller: false,
  application: null,
  listingCounts: { active: 0, paused: 0, expired: 0, removed: 0 },
  maxActiveListings: 20,
};
test("a suspended buyer can close but cannot edit or publish", async ({
  page,
}) => {
  let closed = false;
  await page.route("**/bff/me/", (r) => r.fulfill({ json: customer }));
  await page.route("**/bff/session/", (r) =>
    r.fulfill({ json: { authenticated: true, csrf: "fixture" } }),
  );
  await page.route("**/bff/feed/me/", (r) =>
    r.fulfill({
      json: { ...profile, feedBanned: true, sellerStatus: "banned" },
    }),
  );
  await page.route("**/bff/feed/my/buy-requests/**", (r) => {
    if (r.request().method() === "POST") closed = true;
    const own: Schema["MyFeedBuyRequestResponseDto"] = {
      ...item,
      allowedActions: closed ? [] : ["close"],
      status: closed ? "closed" : "open",
      removedNote: null,
      removedReasonCode: null,
    };
    return r.fulfill({
      json:
        r.request().method() === "POST"
          ? own
          : { items: [own], nextCursor: null },
    });
  });
  await page.goto("/en/feed/my/requests/");
  const close = page.getByRole("button", { name: "Close request" });
  await expect(close).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Edit", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Post buy request" }),
  ).toHaveCount(0);
  await close.click();
  await expect(close).toHaveCount(0);
  expect(closed).toBe(true);
});
test("new sellers see the application; a pending application replaces it", async ({
  page,
}) => {
  await page.route("**/bff/me/", (r) => r.fulfill({ json: customer }));
  await page.route("**/bff/session/", (r) =>
    r.fulfill({ json: { authenticated: true, csrf: "fixture" } }),
  );
  await page.route("**/bff/catalog/feed/types/", (r) =>
    r.fulfill({ json: { items: [{ ...item.type, sortOrder: 1 }] } }),
  );
  let application: Schema["FeedSellerApplicationResponseDto"] | null = null;
  await page.route("**/bff/feed/me/", (r) =>
    r.fulfill({
      json: {
        ...profile,
        application,
        sellerStatus: application ? "pending" : "none",
      },
    }),
  );
  await page.route("**/bff/feed/seller-applications/", (r) => {
    const body = r.request().postDataJSON();
    expect(body.typeIds).toEqual([id]);
    application = {
      id,
      createdAt,
      decidedAt: null,
      businessName: body.businessName,
      city: body.city,
      types: [item.type],
      documentMediaId: null,
      crNumber: null,
      notes: null,
      rejectionReasonCode: null,
      rejectionNote: null,
      status: "pending",
    };
    return r.fulfill({ json: application, status: 201 });
  });
  await page.goto("/en/feed/sell/");
  await page.getByLabel("Business name").fill("Hay farm");
  await page.locator("main").getByLabel("City").fill("Riyadh");
  await page.getByRole("checkbox", { name: "Alfalfa" }).check();
  await page.getByRole("button", { name: "Apply as a seller" }).click();
  await expect(page.getByText("Under review")).toBeVisible();
  await expect(page.getByLabel("Business name")).toHaveCount(0);
});
test("rate limit keeps the retry delay", async ({ page }) => {
  await page.route("**/bff/catalog/feed/listings/**", (r) =>
    r.fulfill({
      status: 429,
      headers: { "Retry-After": "17" },
      json: { code: "RATE_LIMITED" },
    }),
  );
  await page.goto("/en/feed/");
  await expect(page.getByText(/Please wait 17 seconds/)).toBeVisible();
});
test("approved seller tools follow each supplied action set", async ({
  page,
}) => {
  await page.route("**/bff/me/", (r) => r.fulfill({ json: customer }));
  await page.route("**/bff/feed/me/", (r) =>
    r.fulfill({
      json: { ...profile, isSeller: true, sellerStatus: "approved" },
    }),
  );
  const actions: Schema["FeedListingAction"][] = [
    "edit",
    "pause",
    "resume",
    "renew",
    "delete",
  ];
  const rows = Array.from(
    { length: 32 },
    (_, i): Schema["MyFeedListingResponseDto"] => ({
      id: id.slice(0, -2) + i.toString(16).padStart(2, "0"),
      createdAt,
      updatedAt: createdAt,
      expiresAt: item.expiresAt,
      status: "active",
      title: "Hay " + i,
      type: item.type,
      city: item.city,
      description: null,
      quantity: 1,
      minOrderQuantity: null,
      unit: "bale",
      unitWeightKg: null,
      priceHalalasPerUnit: 500,
      pricePerKgHalalas: null,
      location: { latitude: 24, longitude: 46 },
      distanceKm: null,
      images: [
        {
          mediaId: id,
          url: "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=",
        },
      ],
      deliveryAvailable: false,
      deliveryNotes: null,
      seller: { id, city: item.city, name: "Farm", sellerSince: createdAt },
      viewsCount: 0,
      conversationsCount: 0,
      removedNote: null,
      removedReasonCode: null,
      allowedActions: actions.filter((_, n) => i & (1 << n)),
    }),
  );
  await page.route("**/bff/feed/my/listings/**", (r) =>
    r.fulfill({ json: { items: rows, nextCursor: null } }),
  );
  await page.goto("/en/feed/my/listings/");
  await expect(
    page.getByRole("button", { name: "Post listing" }),
  ).toBeVisible();
  const cards = page.locator("main article");
  await expect(cards).toHaveCount(rows.length);
  expect(
    await cards.evaluateAll((cards) =>
      cards.map((card) =>
        Array.from(card.querySelectorAll("button"), (b) =>
          b.textContent?.toLowerCase(),
        ),
      ),
    ),
  ).toEqual(rows.map((x) => x.allowedActions));
});
test("nearest uses the browser point only in API requests", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 24.7136, longitude: 46.6753 });
  await page.goto("/en/feed/");
  await page.getByRole("combobox", { name: "Sort by" }).click();
  await page.getByRole("option", { name: "Nearest" }).click();
  const near = page.waitForRequest(
    (req) =>
      req.url().includes("/bff/catalog/feed/listings/") &&
      new URL(req.url()).searchParams.has("near"),
  );
  await page.getByRole("button", { name: "Show results" }).click();
  expect(new URL((await near).url()).searchParams.get("near")).toBe(
    "24.7136,46.6753",
  );
  expect(new URL(page.url()).searchParams.has("near")).toBe(false);
});
test("phone filters collapse behind a toggle with active count", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/en/feed/?city=Riyadh");
  const toggle = page.getByRole("button", { name: "Filters (1)" });
  await expect(toggle).toBeVisible();
  await expect(page.getByLabel("Search listings")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Feed type" })).toBeHidden();
  await toggle.click();
  await expect(page.getByRole("combobox", { name: "Feed type" })).toBeVisible();
});
test("listing editor hides coordinates, validates missing fields and guards unsaved cancel", async ({
  page,
}) => {
  await page.route("**/bff/me/", (r) => r.fulfill({ json: customer }));
  await page.route("**/bff/session/", (r) =>
    r.fulfill({ json: { authenticated: true, csrf: "fixture" } }),
  );
  await page.route("**/bff/feed/me/", (r) =>
    r.fulfill({
      json: { ...profile, isSeller: true, sellerStatus: "approved" },
    }),
  );
  await page.route("**/bff/catalog/feed/types/", (r) =>
    r.fulfill({ json: { items: [{ ...item.type, sortOrder: 1 }] } }),
  );
  await page.route("**/bff/feed/my/listings/**", (r) =>
    r.fulfill({ json: { items: [], nextCursor: null } }),
  );
  await page.goto("/en/feed/my/listings/");
  await page.getByRole("button", { name: "Post listing" }).click();
  await expect(page.getByLabel("Latitude")).toHaveCount(0);
  await expect(page.getByLabel("Longitude")).toHaveCount(0);
  await expect(page.getByRole("group", { name: /location/i })).toBeVisible();
  await page.getByLabel("Listing title").fill("Fresh alfalfa");
  await page.locator("main").getByLabel("City").fill("Riyadh");
  await page.getByLabel("Quantity").fill("10");
  await page.getByLabel("Your price per unit (SAR)").fill("25");
  const saveBtn = page.getByRole("button", { name: "Save" });
  await expect(saveBtn).toBeEnabled();
  await saveBtn.click();
  await expect(page.getByText("Add at least one photo.")).toBeInViewport();
  await expect(page.getByText("Choose a location on the map.")).toBeVisible();
  await page.getByLabel("Quantity").fill("");
  await saveBtn.click();
  await expect(page.getByText("Fill in this field.")).toHaveCount(1);
  await page.getByLabel("Quantity").fill("10");
  await expect(page.getByText("Fill in this field.")).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Keep editing" }).click();
  await expect(page.getByLabel("Listing title")).toHaveValue("Fresh alfalfa");
  await page.getByRole("link", { name: "Buy requests" }).first().click();
  await expect(page.getByText("Leave without saving?")).toBeVisible();
  await page.getByRole("button", { name: "Discard changes" }).click();
  await expect(page).toHaveURL(/feed\/requests/);
});
