import { test, expect, type Page } from "@playwright/test";

import AxeBuilder from "@axe-core/playwright";
import { settle } from "./settle";
// Only whole ids and readable names open a product page.
const ADDRESS = "33333333-3333-4333-8333-333333333333";
const category = {
  id: "1",
  imageUrl: "/images/lamb-raw.jpg",
  name: { ar: "الأغنام", en: "Sheep" },
};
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
      "about",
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
            return route.fulfill({
              json: {
                items: [
                  category,
                  {
                    id: "2",
                    imageUrl: "/images/cuts.jpg",
                    name: { ar: "اللحوم", en: "Cuts" },
                  },
                  {
                    id: "3",
                    imageUrl: "/images/steaks-dark.jpg",
                    name: { ar: "شرائح اللحم", en: "Steaks" },
                  },
                  { id: "4", name: { ar: "المفروم", en: "Mince" } },
                ],
              },
            });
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
          if (url.pathname.endsWith("/" + ADDRESS + "/")) {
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
            (path === "products/item" ? "?id=" + ADDRESS : ""),
        );
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute(
          "dir",
          lang === "ar" ? "rtl" : "ltr",
        );
        await expect(page.locator("h1")).toBeVisible();
        if (path !== "_gallery")
          await expect(page.locator("header nav a[data-category]")).toHaveCount(
            4,
          );
        if (!path) {
          await expect(
            page.locator("main nav a[data-category] img"),
          ).toHaveCount(3);
          await expect(page.locator("main nav a[data-category]")).toHaveCount(
            4,
          );
          await expect(
            page.getByText(vendor.name[lang], { exact: true }),
          ).toBeVisible();
        }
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
        await settle(page);
        if (!path) {
          const productCard = page.locator("main .product-link");
          const storeCard = page.locator("#stores .profile");
          await expect(productCard).toHaveCount(1);
          await expect(storeCard).toHaveCount(1);
          const productBox = (await productCard.boundingBox())!;
          const storeBox = (await storeCard.boundingBox())!;
          expect(storeBox.y).toBeGreaterThan(productBox.y + productBox.height);
          expect(productBox.width).toBeLessThanOrEqual(Math.min(width, 672));
          expect(storeBox.width).toBeLessThanOrEqual(Math.min(width, 448));
          await expect(productCard).toHaveAttribute(
            "href",
            "/" + lang + "/products/demo/",
          );
          await expect(storeCard).toHaveAttribute(
            "href",
            "/" + lang + "/stores/najd-butchery-111111/",
          );
          if (width >= 1024) {
            const search = await page
              .locator('header form[role="search"]')
              .boundingBox();
            expect(search!.width).toBeLessThanOrEqual(560);
          }
        }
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
        {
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
        if (!path && width < 1024) {
          await page.getByTestId("menu-open").click();
          await expect(page.getByRole("dialog")).toBeVisible();
          await page.evaluate(() =>
            Promise.all(Array.from(document.images, (img) => img.decode())),
          );
          await settle(page);
          const menu = name + "-menu.png";
          const image = await page.screenshot({
            path: "screens/" + menu,
            animations: "disabled",
          });
          expect.soft(image).toMatchSnapshot([menu], { maxDiffPixels: 0 });
          expect
            .soft(
              (await new AxeBuilder({ page }).analyze()).violations.map(
                (v) => v.id,
              ),
            )
            .toEqual([]);
          await page.keyboard.press("Escape");
          await expect(page.getByRole("dialog")).toHaveCount(0);
        }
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
    .locator("input:visible,textarea:visible,[role=combobox]:visible")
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
  const picker = await page
    .locator('[data-example="picker"]')
    .screenshot({ path: "screens/" + name + "-picker.png" });
  expect
    .soft(picker)
    .toMatchSnapshot([name + "-picker.png"], { maxDiffPixels: 0 });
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
    const crop = await area.screenshot({
      path: "screens/" + name + "-" + key + ".png",
      animations: "disabled",
    });
    expect
      .soft(crop)
      .toMatchSnapshot([name + "-" + key + ".png"], { maxDiffPixels: 0 });
  }
  for (const [i, key] of ["dialog", "sheet"].entries()) {
    await state(0).evaluate((el) => el.scrollIntoView());
    const trigger = actions(0).nth(i + 2);
    await trigger.click();
    const overlay = page.getByRole("dialog");
    await expect(overlay).toBeVisible();
    const crop = await page.screenshot({
      path: "screens/" + name + "-" + key + ".png",
      animations: "disabled",
    });
    expect
      .soft(crop)
      .toMatchSnapshot([name + "-" + key + ".png"], { maxDiffPixels: 0 });
    const result = await new AxeBuilder({ page }).analyze();
    expect.soft(result.violations.map((v) => v.id)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(overlay).toBeHidden();
    await expect(trigger).toBeFocused();
  }
}

for (const lang of ["ar", "en"])
  for (const width of [375, 768, 1024, 1440])
    for (const signed of [false, true]) {
      test(
        "delivery " + lang + " " + width + " " + signed,
        async ({ page }) => {
          await page.setViewportSize({ width, height: 900 });
          const city = lang === "ar" ? "مكة المكرمة" : "Makkah";
          const district = lang === "ar" ? "العزيزية" : "Al Aziziyah";
          const errors: string[] = [];
          page.on("pageerror", (error) => errors.push(error.message));
          const writes: string[] = [];
          await page.route("**/bff/**", (route) => {
            const req = route.request(),
              path = new URL(req.url()).pathname;
            if (req.method() !== "GET") writes.push(path);
            if (path.endsWith("/session/"))
              return route.fulfill({
                json: { authenticated: signed, csrf: "fixture" },
              });
            if (path.endsWith("/me/"))
              return route.fulfill(
                signed
                  ? { json: { userId: "fixture" } }
                  : { status: 401, json: { code: "SESSION_EXPIRED" } },
              );
            if (path.endsWith("/addresses/"))
              return route.fulfill({
                json: { items: [{ id: "address", label: "Home", city, district, isCovered: true, isDefault: false }] },
              });
            if (path.endsWith("/cities/"))
              return route.fulfill({ json: { cities: [city] } });
            return route.abort();
          });
          await page.goto("/" + lang + "/_gallery/");
          const trigger = page.getByTestId("delivery-location");
          await expect(trigger).toBeVisible();
          await page.evaluate(() => document.fonts.ready);
          async function capture(state: string) {
            const file = [lang, width, "delivery", state].join("-") + ".png";
            const png = await page.screenshot({
              path: "screens/" + file,
              animations: "disabled",
            });
            expect.soft(png).toMatchSnapshot([file], { maxDiffPixels: 0 });
            expect
              .soft(
                (await new AxeBuilder({ page }).analyze()).violations.map(
                  (v) => v.id,
                ),
              )
              .toEqual([]);
          }
          if (!signed) await capture("closed");
          await trigger.click();
          const option = page
            .getByRole("dialog")
            .getByRole("button", { name: new RegExp(city) });
          await expect(option).toBeVisible();
          await capture(signed ? "saved" : "guest");
          await option.click();
          await expect(trigger).toContainText(signed ? district : city);
          await page.reload();
          await expect(trigger).toContainText(signed ? district : city);
          expect(writes).toEqual([]);
          expect(errors).toEqual([]);
        },
      );
    }
