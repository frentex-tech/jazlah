import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const VENDOR_1 = "11111111-1111-4111-8111-111111111111";
const VENDOR_2 = "22222222-2222-4222-8222-222222222222";
const PRODUCT_1 = "33333333-3333-4333-8333-333333333333";

const vendorsPage1 = {
  items: [
    {
      id: VENDOR_1,
      name: { ar: "ملحمة النخبة", en: "Al-Nokhba Butchery" },
      description: { ar: "لحوم بلدية طازجة", en: null },
      logoUrl: null,
      coverUrl: null,
      city: "مكة المكرمة",
      ratingAvg: 4.8,
      ratingCount: 15,
    },
  ],
  nextCursor: "page-2",
};

const vendorsPage2 = {
  items: [
    {
      id: VENDOR_2,
      name: { ar: "ملحمة الطائف", en: "Taif Butchery" },
      description: { ar: null, en: null },
      logoUrl: null,
      coverUrl: null,
      city: "الطائف",
      ratingAvg: null,
      ratingCount: 0,
    },
  ],
  nextCursor: null,
};

test.describe("Stores directory, banners, reviews and CMS pages", () => {
  test("stores directory supports search, paging, store links, and passes axe", async ({ page }) => {
    await page.route("**/bff/catalog/vendors/**", async (route) => {
      const url = new URL(route.request().url());
      const cursor = url.searchParams.get("cursor");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(cursor === "page-2" ? vendorsPage2 : vendorsPage1),
      });
    });

    await page.goto("/ar/stores/");
    await expect(page.getByRole("heading", { level: 1, name: "المتاجر الشريكة" })).toBeVisible();

    const firstStoreLink = page.getByRole("link", { name: /ملحمة النخبة/ });
    await expect(firstStoreLink).toBeVisible();
    await expect(firstStoreLink).toHaveAttribute("href", "/ar/stores/al-nokhba-butchery-111111/");

    // The store is on the second page, which nobody has opened yet, and is typed without exact spelling
    const searchInput = page.getByPlaceholder("ابحث باسم المتجر");
    await searchInput.fill("ملحمه الطائف");
    await expect(page.getByRole("link", { name: /ملحمة الطائف/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /ملحمة النخبة/ })).toHaveCount(0);

    // No match state + clear
    await searchInput.fill("غير موجود");
    await expect(page.getByText("ما لقينا متجر بهذا الاسم")).toBeVisible();
    await page.getByRole("button", { name: "عرض كل المتاجر" }).click();
    await expect(page.getByRole("link", { name: /ملحمة النخبة/ })).toBeVisible();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("stores directory shows empty state and rate-limit error with retry", async ({ page }) => {
    let calls = 0;
    await page.route("**/bff/catalog/vendors/**", async (route) => {
      calls += 1;
      if (calls === 1) {
        await route.fulfill({
          status: 429,
          headers: { "Retry-After": "45" },
          contentType: "application/json",
          body: JSON.stringify({ code: "RATE_LIMITED" }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [], nextCursor: null }),
      });
    });

    await page.goto("/ar/stores/");
    await expect(page.getByText(/45/)).toBeVisible();
    await page.getByRole("button", { name: "إعادة المحاولة" }).click();
    await expect(page.getByText("لا توجد متاجر متاحة حاليًا")).toBeVisible();
  });

  test("banners link store kind to /stores/{id}/ and render app-only kinds without a link", async ({ page }) => {
    await page.route("**/bff/catalog/banners/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            {
              id: "b1",
              imageArUrl: "/images/banners/stores.webp",
              imageEnUrl: "/images/banners/stores.webp",
              phoneImageArUrl: "/images/banners/stores-phone.webp",
              link: { kind: "store", id: VENDOR_1, url: null },
            },
            {
              id: "b2",
              imageArUrl: "/images/banners/cut.webp",
              imageEnUrl: "/images/banners/cut.webp",
              link: { kind: "occasions", id: null, url: null },
            },
          ],
        }),
      });
    });

    await page.goto("/ar/");
    await expect(page.locator(`a[href="/ar/stores/${VENDOR_1}/"]`).first()).toBeVisible();
    const appOnly = page.locator('.slide img[src="/images/banners/cut.webp"]').first();
    await expect(appOnly).toBeAttached();
    expect(await appOnly.evaluate((img) => img.closest("a"))).toBeNull();
    // Phones get the banner's own phone image; the banner without one has no phone source.
    await expect(page.locator(`.slide source[srcset="/images/banners/stores-phone.webp"]`).first()).toBeAttached();
    expect(await appOnly.evaluate((img) => img.closest("picture")!.querySelector("source"))).toBeNull();
    await expect(page.locator(".stage")).toHaveAttribute("data-phone", "true");
  });

  test("product reviews render when ratings flag is on and handle null comments", async ({ page }) => {
    await page.route("**/bff/settings/client/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          features: { ratings: true, content: false, loyalty: false, stories: false, charity: false },
        }),
      });
    });

    await page.route(`**/bff/catalog/products/${PRODUCT_1}/reviews/**`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          summary: { ratingAvg: 4.5, ratingCount: 2 },
          items: [
            {
              id: "r1",
              authorName: "محمد",
              stars: 5,
              comment: "اللحم طازج جدًا",
              createdAt: "2026-12-19T13:00:00.000Z",
            },
            {
              id: "r2",
              authorName: "أحمد",
              stars: 4,
              comment: null,
              createdAt: "2026-12-18T10:00:00.000Z",
            },
          ],
          nextCursor: null,
        }),
      });
    });

    await page.route(`**/bff/catalog/products/${PRODUCT_1}/`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: PRODUCT_1,
          name: { ar: "حري بلدي", en: "Harri Lamb" },
          description: { ar: "طازج", en: "Fresh" },
          isAvailable: true,
          fulfilment: "both",
          minPriceHalalas: 100000,
          category: { id: "c1", name: { ar: "ذبائح", en: "Carcasses" } },
          vendor: { id: VENDOR_1, name: { ar: "ملحمة النخبة", en: "Al-Nokhba" } },
          images: [],
          sizes: [{ id: "s1", approxWeightGrams: 10000, priceHalalas: 100000, tag: null, isAvailable: true }],
          defaultSizeId: "s1",
          cuttings: [],
          packagings: [],
          exclusions: [],
          incompatiblePairs: [],
          ratingAvg: 4.5,
          ratingCount: 2,
        }),
      });
    });

    await page.goto(`/ar/products/item/?id=${PRODUCT_1}`);
    await expect(page.getByRole("heading", { name: "تقييمات العملاء" })).toBeVisible();
    await expect(page.getByText("محمد")).toBeVisible();
    await expect(page.getByText("اللحم طازج جدًا")).toBeVisible();
    await expect(page.getByText("أحمد")).toBeVisible();
  });

  test("legal and FAQ pages never render empty and FAQ emits matching FAQPage JSON-LD", async ({ page }) => {
    for (const path of ["/ar/terms/", "/ar/privacy/", "/ar/about/", "/ar/faq/"]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("main")).not.toBeEmpty();
    }

    const faqLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(faqLd).toBeTruthy();
    const parsed = JSON.parse(faqLd!);
    expect(parsed["@type"]).toBe("FAQPage");
    expect(Array.isArray(parsed.mainEntity)).toBe(true);
    expect(parsed.mainEntity.length).toBeGreaterThan(0);
  });
});
