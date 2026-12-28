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
