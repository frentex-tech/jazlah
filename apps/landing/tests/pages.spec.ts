import { test, expect, type Page } from "@playwright/test";
import { theme, themes } from "../../../packages/config/themes";
import AxeBuilder from "@axe-core/playwright";
const category = { id: "1", name: { ar: "الأغنام", en: "Sheep" } };
const vendor = {
  id: "11111111-1111-4111-8111-111111111111",
  name: { ar: "ملحمة نجد", en: "Najd Butchery" },
};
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
        await page.route("**/bff/catalog/**", (route) => {
          const url = new URL(route.request().url());
          if (url.pathname.endsWith("/categories/")) {
            return route.fulfill({ json: { items: [category] } });
          }
          if (url.pathname.endsWith("/vendors/")) {
            return route.fulfill({
              json: { items: [vendor], nextCursor: null },
            });
          }
          if (url.pathname.endsWith("/settings/")) {
            return route.fulfill({
              json: {
                deliveryWindow: { start: "09:00", end: "21:00" },
                bookingHorizonDays: 7,
                minOrderHalalas: 200000,
                deliveryFeeHalalas: 2500,
                codEnabled: true,
                codMaxOrderHalalas: 150000,
                paused: { active: false, message: null },
              },
            });
          }
          if (url.pathname.endsWith("/demo/")) {
            return route.fulfill({ json: product });
          }
          return route.fulfill({
            json: { items: [product], nextCursor: null },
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
            page
              .getByRole("heading", {
                name: product.name[lang],
                exact: true,
              })
              .first(),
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
          await expect(
            page.locator("[data-provider=preview] .leaflet-marker-icon"),
          ).toBeVisible();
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
        if (theme.displayFont === themes.owner.displayFont) {
          const unexpected = await page
            .locator("h1,h2,h3,h4,h5,h6,.display")
            .evaluateAll((nodes) => {
              const display = getComputedStyle(document.documentElement)
                .getPropertyValue("--font-display")
                .split(",")[0]
                .replace(/['"]/g, "")
                .trim();
              return nodes
                .filter((node) => {
                  const style = getComputedStyle(node);
                  return (
                    !display ||
                    !style.fontFamily.includes(display) ||
                    style.fontWeight !== "700"
                  );
                })
                .map((node) => node.textContent);
            });
          expect.soft(unexpected, "display face and weight").toEqual([]);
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
        // An array preserves the literal _gallery filename in the reference.
        expect.soft(shot).toMatchSnapshot([file], { maxDiffPixels: 0 });
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(
          violations.map((v) => [
            v.id,
            v.nodes.map((n) => [n.target, n.failureSummary]),
          ]),
        ).toEqual([]);
        if (path === "_gallery") await inspectExamples(page, name);
      });
    }

async function inspectExamples(page: Page, name: string) {
  const state = (i: number) => page.locator('[data-state="' + i + '"]');
  const actions = (i: number) => state(i).locator("[data-actions] > button");
  const widths = async (i: number) =>
    actions(i).evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().width),
    );
  expect(await widths(3)).toEqual(await widths(0));
  await expect(page.locator("[data-spinner]")).toHaveCount(4);
  for (const action of await actions(3).all()) {
    await expect(action).toHaveAccessibleName(/.+/);
    await expect(action).toHaveAttribute("aria-busy", "true");
    await expect(action).toBeDisabled();
    await expect(action.locator(":scope > span").first()).toHaveCSS(
      "opacity",
      "0",
    );
    const offset = await action.evaluate((el) => {
      const a = el.getBoundingClientRect();
      const b = el
        .querySelector("[data-spinner] > span")!
        .getBoundingClientRect();
      return Math.max(
        Math.abs(a.x + a.width / 2 - b.x - b.width / 2),
        Math.abs(a.y + a.height / 2 - b.y - b.height / 2),
      );
    });
    expect(offset).toBeLessThan(1);
  }
  // The global outline and offset extend six pixels beyond each control.
  for (const field of await state(4)
    .locator("input:visible,textarea:visible,select:visible")
    .all()) {
    await field.focus();
    await expect(field).toBeFocused();
    const gap = await field.evaluate((el) => {
      const label = (el as HTMLInputElement).labels?.[0];
      if (!label) return -1;
      if (el.matches("[type=checkbox],[type=radio]"))
        return (
          el.getBoundingClientRect().top - label.getBoundingClientRect().top
        );
      const caption = label.querySelector(":scope > span") ?? label;
      return (
        el.getBoundingClientRect().top - caption.getBoundingClientRect().bottom
      );
    });
    expect.soft(gap).toBeGreaterThanOrEqual(6);
  }
  await state(4).locator("input[type=tel]").focus();
  await page
    .locator('[data-example="picker"]')
    .screenshot({ path: "screens/" + name + "-picker.png" });
  const targets = state(0).locator(
    'input[type="checkbox"]:visible,input[type="radio"]:visible',
  );
  await expect(targets).toHaveCount(4);
  for (const input of await targets.all()) {
    const hit = await input.evaluate((el) =>
      el.closest("label")!.getBoundingClientRect().toJSON(),
    );
    expect(Math.min(hit.height, hit.width)).toBeGreaterThanOrEqual(44);
    const box = await input.boundingBox();
    expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(24);
  }
  for (const [key, area] of [
    ["choices", state(0)],
    ["loading", state(3)],
    ["invalid", state(4)],
    ["feedback", page.locator('[data-example="feedback"]')],
    ["summary", page.locator('[data-example="summary"]')],
  ] as const) {
    await area.screenshot({
      path: "screens/" + name + "-" + key + ".png",
      animations: "disabled",
    });
  }
  for (const [i, key] of ["dialog", "sheet"].entries()) {
    await state(0).evaluate((el) => el.scrollIntoView());
    const trigger = actions(0).nth(i + 2);
    await trigger.click();
    const overlay = page.getByRole("dialog");
    await expect(overlay).toBeVisible();
    await page.screenshot({
      path: "screens/" + name + "-" + key + ".png",
      animations: "disabled",
    });
    const result = await new AxeBuilder({ page }).analyze();
    expect.soft(result.violations.map((v) => v.id)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(overlay).toBeHidden();
    await expect(trigger).toBeFocused();
  }
}
