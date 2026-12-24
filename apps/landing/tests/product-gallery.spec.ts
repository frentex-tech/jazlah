import { test, expect } from "@playwright/test";
import { products } from "../src/content/products";

const id = "44444444-4444-4444-8444-444444444444";
const name = { ar: "ذبيحة الاختبار", en: "Test lamb" };

for (const lang of ["ar", "en"] as const)
  test(`${lang}: the product photos change with the arrows and the small photos`, async ({ page }) => {
    const t = products[lang];
    await page.route("**/bff/catalog/**", (route) =>
      route.request().url().includes(`/products/${id}/`) && !route.request().url().includes("/reviews/")
        ? route.fulfill({
            json: {
              id,
              name,
              category: { id, name },
              vendor: { id, name },
              images: ["/images/cuts.jpg", "/images/prep.webp", "/images/steaks-dark.jpg"].map((url, i) => ({ mediaId: `photo-${i}`, url })),
              sizes: [],
              cuttings: [],
              packagings: [],
              exclusions: [],
              incompatiblePairs: [],
              isAvailable: true,
            },
          })
        : route.fulfill({ json: { items: [], nextCursor: null } }),
    );
    // A short laptop screen: the photo must stay large and whole on it.
    await page.setViewportSize({ width: 1440, height: 760 });
    await page.goto(`/${lang}/products/${id}/`);
    const small = (n: string) => page.getByRole("button", { name: t.image(n), exact: true });
    await expect(small("1")).toHaveAttribute("aria-current", "true");
    const frame = await page.locator(".photo-frame").boundingBox();
    expect(frame!.width).toBeGreaterThan(450);
    expect(frame!.height).toBeLessThan(760 - 200);
    await page.getByRole("button", { name: t.nextImage }).click();
    await expect(small("2")).toHaveAttribute("aria-current", "true");
    await small("3").click();
    await expect(small("3")).toHaveAttribute("aria-current", "true");
    await page.getByRole("button", { name: t.nextImage }).click();
    await expect(small("1")).toHaveAttribute("aria-current", "true");
    await page.getByRole("button", { name: t.previousImage }).click();
    await expect(small("3")).toHaveAttribute("aria-current", "true");
  });
