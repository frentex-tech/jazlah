import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mockCatalog, product } from "./catalog";

const options = [
  "Current",
  ..."ABC".split("").flatMap((f) => [1, 2, 3].map((s) => f + s)),
];
for (const lang of ["ar", "en"] as const)
  for (const option of lang === "ar" ? options : ["A3", "C2"])
    for (const screen of ["home", "item"])
      for (const width of [375, 1440]) {
        const name = [screen, lang, width, option].join("-");
        test(name, async ({ page }) => {
          await mockCatalog(page);
          await page.setViewportSize({ width, height: 900 });
          const [font, surface] =
            option === "Current" ? [option, option] : option;
          await page.goto(
            `/${lang}/_theme/${screen}/?font=${font}&surface=${surface}&id=demo`,
          );
          await expect(page.locator("html")).toHaveAttribute("data-font", font);
          await expect(page.locator("html")).toHaveAttribute(
            "data-surface",
            surface,
          );
          await expect(
            page.getByText(product.name[lang], { exact: true }).first(),
          ).toBeVisible();
          await page.evaluate(async () => {
            await Promise.all(
              Array.from(document.images, (img) => {
                img.loading = "eager";
                return img.decode();
              }),
            );
            await document.fonts.ready;
          });
          await page.screenshot({
            path: "theme-options/" + name + ".png",
            fullPage: true,
            animations: "disabled",
          });
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(width);
          const { violations } = await new AxeBuilder({ page }).analyze();
          expect(
            violations.map((v) => [v.id, v.nodes.map((n) => n.failureSummary)]),
          ).toEqual([]);
        });
      }
