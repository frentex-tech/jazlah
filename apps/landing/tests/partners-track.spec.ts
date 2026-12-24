import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { partners } from "../src/content/partners";
import { ordersCopy } from "../src/content/orders";

const violations = async (page: Page) => (await new AxeBuilder({ page }).include("main").analyze()).violations;

for (const lang of ["ar", "en"] as const)
  test(`${lang}: the partner page explains the offer and leads to the partner sign-up`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/${lang}/partners/`);
    const t = partners[lang];
    const apply = page.getByRole("main").locator(`a[href$="/${lang}/vendor/apply"]`);
    await expect(apply).toHaveCount(3);
    await expect(page.getByRole("link", { name: t.hero.signIn })).toHaveAttribute("href", new RegExp(`/${lang}/login\\?panel=vendor$`));
    for (const part of [t.tour.products, t.tour.earnings]) {
      await page.getByRole("tab", { name: part.name }).click();
      await expect(page.getByRole("heading", { name: part.title })).toBeVisible();
    }
    expect(await violations(page)).toEqual([]);
    await page.setViewportSize({ width: 320, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

test("the tracking page shows where each current order is", async ({ page }) => {
  const id = "7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b";
  await page.route("**/bff/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/session/")) return route.fulfill({ json: { authenticated: true, csrf: "fixture" } });
    if (path.endsWith("/me/")) return route.fulfill({ json: { userId: "fixture", name: "Sara" } });
    if (path.endsWith("/orders/"))
      return route.fulfill({
        json: {
          items: [
            {
              id,
              number: "JZ-270111-0012",
              status: "preparing",
              fulfilment: "delivery",
              fulfilmentDate: "2027-01-11",
              vendor: { id, name: { ar: "ملحمة نجد", en: "Najd Butchery" } },
            },
          ],
          nextCursor: null,
        },
      });
    if (path.endsWith("/cart/")) return route.fulfill({ json: { vendor: null, lines: [], issues: [] } });
    return route.fulfill({ json: { items: [], features: {} } });
  });
  await page.goto("/en/track/");
  const t = ordersCopy.en.track;
  await expect(page.locator('.track [aria-current="step"]')).toHaveText(t.stops[2]);
  await expect(page.locator('.track [data-state="done"]')).toHaveCount(2);
  await expect(page.getByRole("link", { name: t.open })).toHaveAttribute("href", "/en/orders/JZ-270111-0012/");
  expect(await violations(page)).toEqual([]);
});
