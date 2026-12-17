import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const category = { id: "1", name: { ar: "الأغنام", en: "Sheep" } };
const product = {
  id: "demo",
  name: { ar: "خروف نعيمي", en: "Naimi lamb" },
  isAvailable: true,
  category,
  description: { ar: "لحم طازج", en: "Fresh meat" },
  vendor: { name: null },
  minPriceHalalas: 125000,
  coverUrl: "/images/lamb-raw.jpg",
  images: [{ url: "/images/lamb-raw.jpg" }],
  sizes: [
    {
      id: "1",
      priceHalalas: 125000,
      approxWeightGrams: 12000,
      tag: null,
      isAvailable: true,
    },
  ],
  cuttings: [],
  packagings: [],
  exclusions: [],
};
for (const lang of ["ar", "en"] as const)
  for (const width of [375, 768, 1024, 1440])
    for (const path of [
      "_gallery",
      "",
      "products",
      "products/item",
      "privacy",
      "terms",
      "delete-account",
      "contact",
    ]) {
      const name = [lang, width, path.replace("/", "-") || "home"].join("-");
      test(name, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.clock.setFixedTime(new Date("2026-12-17T08:00:00Z"));
        await page.route("**/v1/public/**", (route) => {
          const url = new URL(route.request().url());
          return route.fulfill({
            json: url.pathname.endsWith("/categories")
              ? { items: [category] }
              : url.pathname.endsWith("/demo")
                ? product
                : { items: [product], nextCursor: null },
          });
        });
        const response = await page.goto(
          "/" +
            lang +
            "/" +
            (path ? path + "/" : "") +
            (path === "products/item" ? "?id=demo" : ""),
        );
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute(
          "dir",
          lang === "ar" ? "rtl" : "ltr",
        );
        await expect(page.locator("h1")).toBeVisible();
        if (!path || path.startsWith("products"))
          await expect(
            page.getByText(product.name[lang], { exact: true }).first(),
          ).toBeVisible();
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            Array.from(document.images, (img) => {
              img.loading = "eager";
              return img.decode();
            }),
          );
        });
        if (path === "_gallery") {
          await page.keyboard.press("Tab");
          await expect(page.locator("button").first()).toBeFocused();
          expect(
            await page
              .locator(":focus-visible")
              .evaluate((el) => getComputedStyle(el).outlineStyle),
          ).not.toBe("none");
          await page.locator("[data-focus=yes]").hover();
          await page.locator("[data-focus=yes]").focus();
          await page.evaluate(() => window.scrollTo(0, 0));
        }
        const file = name + ".png";
        const shot = await page.screenshot({
          path: "screens/" + file,
          fullPage: true,
          animations: "disabled",
        });
        expect
          .soft(await page.evaluate(() => document.documentElement.scrollWidth))
          .toBeLessThanOrEqual(width);
        if (process.env.INITIAL_VISUAL_REVIEW === "true") {
          // The first PR produces candidates for review. Never update a reference in CI.
          const repeat = await page.screenshot({fullPage: true, animations: "disabled"});
          expect.soft(repeat.equals(shot), "stable rendering").toBe(true);
        } else {
          expect.soft(shot).toMatchSnapshot(file, { maxDiffPixels: 0 });
        }
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(
          violations.map((v) => [
            v.id,
            v.nodes.map((n) => [n.target, n.failureSummary]),
          ]),
        ).toEqual([]);
      });
    }
