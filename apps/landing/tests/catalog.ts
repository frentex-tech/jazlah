import type { Page } from "@playwright/test";
const category = { id: "1", name: { ar: "الأغنام", en: "Sheep" } };
export const product = {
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
export async function mockCatalog(page: Page) {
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
}
