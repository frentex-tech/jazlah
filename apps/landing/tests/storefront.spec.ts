import { test, expect } from "@playwright/test";
// Not the id seo.spec.ts serves: the server would know that product and use its readable address.
const id = "44444444-4444-4444-8444-444444444444";
const name = { ar: "ملحمة الاختبار", en: "Test butcher" };
for (const lang of ["ar", "en"]) {
  const other = lang === "ar" ? "en" : "ar";
  test("Storefront locale continuity " + lang, async ({ page }) => {
    await page.route("**/bff/catalog/**", (r) =>
      r
        .request()
        .url()
        .includes("/products/" + id + "/")
        ? r.fulfill({
            json: {
              id,
              name,
              category: { id, name },
              vendor: { id, name },
              images: [],
              sizes: [],
              cuttings: [],
              packagings: [],
              exclusions: [],
              incompatiblePairs: [],
              isAvailable: false,
            },
          })
        : r.fulfill({ json: { items: [], nextCursor: null } }),
    );
    for (const [path, query] of [
      ["products/" + id + "/", ""],
      [
        "products/",
        "category=" +
          id +
          "&vendor=" +
          id +
          "&q=" +
          encodeURIComponent("لحم & lamb").replaceAll("%20", "+"),
      ],
    ]) {
      const expectedHref = "/" + other + "/" + path + (query ? "?" + query : "");
      for (const width of [1440, 375]) {
        await page.setViewportSize({ width, height: 520 });
        await page.goto(
          "/" + lang + "/" + path + "?" + (query ? query + "&" : "") + "redirect=untrusted",
        );
        if (width === 375) await page.getByTestId("menu-open").click();
        const link = page.locator(
          width === 375
            ? "dialog [data-lang-switch]"
            : "header [data-lang-switch]",
        );
        await expect(link).toHaveAttribute("href", expectedHref);
        await expect(page.locator("footer [data-lang-switch]")).toHaveAttribute(
          "href",
          expectedHref,
        );
        await link.click();
        await expect(page).toHaveURL("http://127.0.0.1:3002" + expectedHref);
      }
    }
  });
  test("Storefront collection states " + lang, async ({ page }) => {
    test.setTimeout(180000);
    let count = 1,
      failed = false,
      pending = false,
      categoryRequests = 0;
    const list = (n: number) =>
      Array.from({ length: n }, (_, i) => ({
        id: id.slice(0, -2) + String(i).padStart(2, "0"),
        name: { en: name.en + " " + i, ar: name.ar + " " + i },
        vendor: { name },
        minPriceHalalas: i ? 9800 : 12500000,
        coverUrl: i % 2 ? "/images/cuts.jpg" : null,
        isAvailable: true,
      }));
    await page.route("**/bff/**", async (r) => {
      const path = new URL(r.request().url()).pathname;
      if (path.endsWith("/session/"))
        return r.fulfill({ json: { authenticated: true, csrf: "fixture" } });
      if (path.endsWith("/me/"))
        return r.fulfill({ json: { userId: "fixture" } });
      if (!path.includes("/catalog/")) return r.abort();
      if (pending) await new Promise((resolve) => setTimeout(resolve, 1200));
      if (failed) return r.fulfill({ status: 503, json: {} });
      const category = path.endsWith("/categories/");
      if (category) categoryRequests++;
      const items = list(category ? 16 : count);
      if (!category && count >= 4) {
        items[1].name = {
          ar: "قطع لحم الضأن بالعظم للطبخ البطيء والمناسبات العائلية",
          en: "Bone-in lamb cuts for family gatherings and slow cooking",
        };
      }
      if (category)
        items[0].name = {
          ar: "أصناف اللحوم المخصصة للولائم والمناسبات العائلية الكبيرة",
          en: "Special cuts for large gatherings and family celebrations",
        };
      return r.fulfill({ json: { items, nextCursor: null } });
    });
    for (count of [0, 1, 2, 3, 4, 8, 12, 24]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      categoryRequests = 0;
      await page.goto("/" + lang + "/");
      await expect(page.locator("#featured-title")).toBeVisible();
      await expect(
        page.locator("main .shelf[aria-busy=true]"),
      ).toHaveCount(0);
      await expect(page.locator(".product-link")).toHaveCount(
        Math.min(count, 8),
      );
      await expect(page.locator("#stores .profile")).toHaveCount(
        Math.min(count, 6),
      );
      expect(categoryRequests).toBe(1);
      if (count === 3) {
        await page.setViewportSize({ width: 375, height: 800 });
        const [first, second, last] = await page.locator(".product-link").evaluateAll(
          cards => cards.map(card => card.getBoundingClientRect().x),
        );
        // One sideways row, in reading order.
        expect(lang === "ar" ? first > second && second > last : first < second && second < last).toBe(true);
        await page.screenshot({ path: "screens/" + lang + "-375-odd.png", fullPage: true });
      }
      if (count > 6) {
        await page.locator("#stores button").click();
        await expect(page.locator("#stores .profile")).toHaveCount(count);
      }
      if ([0, 1, 2, 4, 8, 12, 24].includes(count))
        await page.screenshot({
          path: "screens/" + lang + "-home-count-" + count + ".png",
          fullPage: true,
        });
      await page.goto("/" + lang + "/products/?category=all");
      if (!count) await expect(page.locator("main h2").first()).toBeVisible();
      await expect(page.locator(".product-link")).toHaveCount(count);
      if (count === 3) {
        const lastCard = page.locator(".collection > :last-child > .product-link");
        const cardBox = await lastCard.boundingBox();
        const mediaBox = await lastCard.locator(".zoom-media").boundingBox();
        expect(cardBox).not.toBeNull();
        expect(mediaBox).not.toBeNull();
        expect(Math.abs(cardBox!.height - mediaBox!.height)).toBeLessThanOrEqual(2);
      }
      if (count === 12 || count === 24)
        await page.screenshot({
          path: "screens/" + lang + "-listing-" + count + ".png",
          fullPage: true,
        });
    }
    count = 8;
    await page.goto("/" + lang + "/");
    await expect(page.locator(".product-link")).toHaveCount(8);
    for (const width of [
      320, 350, 375, 390, 430, 620, 767, 768, 900, 1023, 1024, 1100, 1280, 1440,
      1920,
    ]) {
      await page.setViewportSize({ width, height: 800 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      const boxes = await page
        .locator(".product-link")
        .evaluateAll((nodes) =>
          nodes.map((n) => n.getBoundingClientRect().width),
        );
      expect(Math.max(...boxes) - Math.min(...boxes)).toBeLessThan(1);
      if ([320, 375, 390, 430, 768, 1024, 1280, 1440, 1920].includes(width))
        await page.screenshot({
          path: "screens/" + lang + "-responsive-" + width + ".png",
          fullPage: true,
        });
    }
    await page.setViewportSize({ width: 320, height: 520 });
    const trigger = page.getByTestId("menu-open");
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator("a[data-category]:visible")).toHaveCount(4);
    await expect(page.locator('.tab-bar a[href$="/orders/"]')).toBeVisible();
    await expect(
      dialog
        .locator("summary")
        .filter({ hasText: lang === "ar" ? "حسابي" : "My account" }),
    ).toBeVisible();
    await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
    await page.screenshot({ path: "screens/" + lang + "-member.png" });
    await dialog.locator("nav summary").click();
    await expect(dialog.locator("a[data-category]:visible")).toHaveCount(16);
    await dialog.locator('a[href$="/terms/"]').scrollIntoViewIfNeeded();
    await expect(dialog.locator('a[href$="/terms/"]')).toBeInViewport();
    await page.screenshot({ path: "screens/" + lang + "-member-end.png" });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    failed = true;
    await page.goto("/" + lang + "/");
    await expect(page.locator("main [role=alert]").first()).toBeVisible();
    await page.screenshot({
      path: "screens/" + lang + "-error.png",
      fullPage: true,
    });
    failed = false;
    pending = true;
    await page.reload();
    await expect(page.locator("main [aria-busy=true]").first()).toBeVisible();
    await page.screenshot({
      path: "screens/" + lang + "-loading.png",
      fullPage: true,
    });
    await expect(page.locator(".product-link")).toHaveCount(8);
  });
}

test("Help menu lists the information pages on desktop", async ({ page }) => {
  await page.route("**/bff/catalog/**", (r) =>
    r.fulfill({ json: { items: [], nextCursor: null } }),
  );
  await page.setViewportSize({ width: 1440, height: 800 });
  for (const [lang, label] of [
    ["ar", "المساعدة"],
    ["en", "Help"],
  ] as const) {
    await page.goto(`/${lang}/faq/`);
    const trigger = page.locator("header .help-menu > summary");
    const panel = page.locator("header .help-menu .nav-panel");
    await expect(trigger).toHaveText(label);
    await expect(panel).toBeHidden();

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(panel).toBeVisible();
    expect(
      await panel.getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href"))),
    ).toEqual(["track", "about", "faq", "contact", "partners", "privacy", "terms"].map((p) => `/${lang}/${p}/`));
    await expect(panel.locator('[aria-current="page"]')).toHaveAttribute("href", `/${lang}/faq/`);

    // Enter opens the menu without scripts; Escape needs them, and they may still be loading.
    await expect(async () => {
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden({ timeout: 250 });
    }).toPass({ timeout: 10_000 });
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(panel).toBeVisible();
    await page.getByRole("heading", { level: 1 }).click();
    await expect(panel).toBeHidden();
  }
});

test("Help menu opened while the page is still loading closes normally afterwards", async ({ page }) => {
  await page.route("**/bff/catalog/**", (r) =>
    r.fulfill({ json: { items: [], nextCursor: null } }),
  );
  let release = () => {};
  const loaded = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js*", async (r) => {
    await loaded;
    await r.continue();
  });
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/ar/faq/", { waitUntil: "commit" });
  const panel = page.locator("header .help-menu .nav-panel");
  await page.locator("header .help-menu > summary").click();
  await expect(panel).toBeVisible();

  release();
  await expect(async () => {
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden({ timeout: 250 });
  }).toPass({ timeout: 10_000 });
  await expect(page.locator("header .help-menu > summary")).toBeFocused();
});

for (const lang of ["ar", "en"] as const)
  test("The main bar never overlaps its links on a narrow desktop " + lang, async ({ page }) => {
    const names = [
      { ar: "الذبائح المذبوحة", en: "Slaughtered carcasses" },
      { ar: "حاشي", en: "Camel" },
      { ar: "لحوم بالكيلو", en: "Meat by the kilo" },
      { ar: "عجل", en: "Veal" },
    ];
    await page.route("**/bff/catalog/categories/**", (route) =>
      route.fulfill({ json: { items: names.map((name, i) => ({ id: String(i + 1), name })) } }),
    );
    await page.route(/\/bff\/settings\/client\/?(\?.*)?$/, (route) =>
      route.fulfill({ json: { features: { kitchens: true, charity: true, occasions: true } } }),
    );
    const bar = page.locator("header .site-nav");
    const boxes = () =>
      bar.locator(".header-nav-link:visible").evaluateAll((links) =>
        links
          .map((el) => el.getBoundingClientRect())
          .map((r) => [r.left, r.right])
          .sort((a, b) => a[0] - b[0]),
      );
    await page.setViewportSize({ width: 1024, height: 700 });
    await page.goto(`/${lang}/`);
    const menu = (name: string) => bar.locator(".nav-menu").filter({ has: page.locator("summary", { hasText: name }) });
    const services = menu(lang === "ar" ? "خدمات جزلة" : "Services");
    await expect(services).toBeVisible();
    await expect(bar.locator("a[data-category]")).toHaveCount(4);
    for (const width of [1024, 1152, 1280]) {
      await page.setViewportSize({ width, height: 700 });
      await expect(async () => {
        const all = await boxes();
        for (let i = 1; i < all.length; i++) expect(all[i][0]).toBeGreaterThanOrEqual(all[i - 1][1]);
        expect(all[0][0]).toBeGreaterThanOrEqual(0);
        expect(all[all.length - 1][1]).toBeLessThanOrEqual(width);
      }).toPass({ timeout: 5000 });
    }
    // The categories and the services stay out of the bar until their menu opens, one menu at a time.
    const categories = menu(lang === "ar" ? "الأقسام" : "Categories");
    await expect(bar.locator("a[data-category]:visible")).toHaveCount(0);
    await categories.locator("summary").click();
    await expect(bar.locator("a[data-category]:visible")).toHaveCount(4);
    await services.locator("summary").click();
    await expect(bar.locator("a[data-category]:visible")).toHaveCount(0);
    await expect(services.locator(`a[href="/${lang}/occasions/"]`)).toBeVisible();
    await expect(services.locator(`a[href="/${lang}/charity/"]`)).toBeVisible();
  });
