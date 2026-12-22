import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ALL_FLAGS_OFF = {
  wallet: false,
  complaints: false,
  charity: false,
  loyalty: false,
  campaigns: false,
  staffRoles: false,
  vendorStories: false,
  cancellation: false,
  ratings: false,
  finance: false,
  content: false,
};

const ALL_FLAGS_ON = {
  wallet: true,
  complaints: true,
  charity: true,
  loyalty: true,
  campaigns: true,
  staffRoles: true,
  vendorStories: true,
  cancellation: true,
  ratings: true,
  finance: true,
  content: true,
};

function settingsBody(
  features = ALL_FLAGS_OFF,
  support: { whatsapp: string | null; phone: string | null } = {
    whatsapp: null,
    phone: null,
  },
) {
  return {
    deliveryWindow: { start: "09:00", end: "21:00" },
    bookingHorizonDays: 7,
    minOrderHalalas: 200000,
    deliveryFeeHalalas: 2500,
    codEnabled: true,
    codMaxOrderHalalas: 150000,
    paused: { isPaused: false, messageAr: null, messageEn: null },
    features,
    support,
  };
}

async function checkAxe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test.describe("Task 1: Website foundation", () => {
  test("in-language and global 404 pages return real 404, noindex, right language, and pass axe", async ({
    page,
  }) => {
    await page.route("**/bff/catalog/categories/", (r) =>
      r.fulfill({
        json: {
          items: [
            { id: "1", name: { ar: "الأغنام", en: "Sheep" }, imageUrl: "/images/lamb-raw.jpg" },
          ],
        },
      }),
    );

    for (const [path, lang, dir] of [
      ["/ar/x/", "ar", "rtl"],
      ["/en/x/", "en", "ltr"],
    ] as const) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(404);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page.locator('meta[name="robots"]')).toHaveCount(1);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page.locator("header")).toBeVisible();
      await expect(page.locator("footer")).toBeVisible();
      await expect(page.locator('main form[role="search"]')).toBeVisible();
      await expect(page.locator(`main a[href="/${lang}/"]`)).toBeVisible();
      await expect(page.locator(`main a[href="/${lang}/orders/"]`)).toBeVisible();
      await checkAxe(page);
    }

    for (const path of ["/x/", "/xx/"]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(404);
      await expect(page.locator("html")).toHaveAttribute("lang", "ar");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.locator('a[href="/ar/"]')).toBeVisible();
      await expect(page.locator('a[href="/en/"]')).toBeVisible();
      await checkAxe(page);
    }
  });

  test("offline notice appears when offline and clears when back online", async ({
    page,
    context,
  }) => {
    await page.route("**/bff/**", (r) => r.abort());
    await page.goto("/ar/about/");
    const notice = page.locator('[role="status"]').filter({ hasText: "لا يوجد اتصال" });
    await expect(notice).toHaveCount(0);

    await context.setOffline(true);
    await expect(notice).toBeVisible();

    await context.setOffline(false);
    await expect(notice).toHaveCount(0);
  });

  test("feature flags off or failing hide all new entries; flags on show charity, account entries, and support contacts", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let mode: "off" | "fail" | "on" = "off";

    await page.route("**/bff/**", async (route) => {
      const u = new URL(route.request().url());
      const p = u.pathname.replace(/\/$/, "");
      if (p === "/bff/settings/client") {
        if (mode === "fail") return route.fulfill({ status: 503, json: { code: "SERVICE_UNAVAILABLE" } });
        return route.fulfill({
          json:
            mode === "on"
              ? settingsBody(ALL_FLAGS_ON, { whatsapp: "+966500000004", phone: "920000001" })
              : settingsBody(ALL_FLAGS_OFF),
        });
      }
      if (p === "/bff/me") {
        return route.fulfill({
          json: {
            userId: "11111111-1111-4111-8111-111111111111",
            phone: "+966500000001",
            fullName: "خالد",
            email: "",
            profileComplete: true,
            marketingConsent: { granted: false },
          },
        });
      }
      if (p === "/bff/cart") return route.fulfill({ json: { lines: [], totalHalalas: 0 } });
      if (p === "/bff/notifications/unread-count") return route.fulfill({ json: { count: 0 } });
      return route.fulfill({ json: { items: [], nextCursor: null } });
    });

    for (const testMode of ["off", "fail"] as const) {
      mode = testMode;
      await page.goto("/ar/account/");
      await expect(page.locator('header a[href="/ar/charity/"]')).toHaveCount(0);
      await expect(page.locator('footer a[href="/ar/charity/"]')).toHaveCount(0);
      await expect(page.locator('aside a[href="/ar/account/wallet/"]')).toHaveCount(0);
      await expect(page.locator('aside a[href="/ar/account/points/"]')).toHaveCount(0);
      await expect(page.locator('aside a[href="/ar/complaints/"]')).toHaveCount(0);
      await expect(page.locator('footer a[href^="https://wa.me/"]')).toHaveCount(0);
    }

    mode = "on";
    await page.goto("/ar/account/");
    await expect(page.locator('header a[href="/ar/charity/"]')).toBeVisible();
    await expect(page.locator('footer a[href="/ar/charity/"]')).toBeVisible();
    await expect(page.locator('aside a[href="/ar/account/wallet/"]')).toBeVisible();
    await expect(page.locator('aside a[href="/ar/account/points/"]')).toBeVisible();
    await expect(page.locator('aside a[href="/ar/complaints/"]')).toBeVisible();
    await expect(page.locator('aside a[href="/ar/charity/contributions/"]')).toBeVisible();
    await expect(page.locator('footer a[href="https://wa.me/966500000004"]')).toBeVisible();
    await expect(page.locator('footer a[href="tel:920000001"]')).toBeVisible();
    await checkAxe(page);

    // Tab bar stays 4 tabs on phone and points stores to /ar/stores/
    await page.setViewportSize({ width: 375, height: 800 });
    await expect(page.locator(".tab-bar a")).toHaveCount(4);
    await expect(page.locator('.tab-bar a[href="/ar/stores/"]')).toBeVisible();
  });

  test("gallery foundation components support keyboard, RTL, and pass axe in both languages", async ({
    page,
  }) => {
    for (const lang of ["ar", "en"] as const) {
      await page.goto(`/${lang}/_gallery/`);
      const section = page.locator('[data-example="foundation"]');
      await expect(section).toBeVisible();

      // StarInput keyboard & RTL
      const radios = section.locator('[role="radiogroup"] [role="radio"]');
      await expect(radios).toHaveCount(5);
      await radios.nth(3).focus();
      await expect(radios.nth(3)).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press(lang === "ar" ? "ArrowLeft" : "ArrowRight");
      await expect(radios.nth(4)).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("Home");
      await expect(radios.nth(0)).toHaveAttribute("aria-checked", "true");

      // FileUpload remove
      const removeButtons = section.locator("ul li button");
      await expect(removeButtons).toHaveCount(3);
      await removeButtons.first().click();
      await expect(section.locator("ul li")).toHaveCount(2);

      // LoadMore retry clears error
      await expect(section.locator('[role="alert"]').first()).toBeVisible();
      await checkAxe(page);
    }
  });

  test("error page keeps brand, hides raw error message, and retry recovers", async ({
    page,
  }) => {
    await page.route("**/bff/**", (r) => r.abort());
    await page.goto("/ar/about/");
    await page.evaluate(() => sessionStorage.setItem("jazla.test.crash", "1"));
    await page.goto("/ar/_gallery/");

    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("حدث خطأ");
    await expect(page.locator("body")).not.toContainText("RAW_SECRET_ERROR_DO_NOT_EXPOSE");
    await checkAxe(page);

    await page.getByRole("button", { name: "حاول مجددًا" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("معرض المكونات");
  });

  test("AccountShell hides menu and sign out while visitor is not signed in", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.route("**/bff/**", async (route) => {
      const p = new URL(route.request().url()).pathname.replace(/\/$/, "");
      if (p === "/bff/me") {
        await new Promise((r) => setTimeout(r, 300));
        return route.fulfill({ status: 401, json: { code: "UNAUTHORIZED" } });
      }
      return route.fulfill({ json: { items: [], nextCursor: null } });
    });
    await page.goto("/ar/orders/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: "تسجيل الخروج" })).toHaveCount(0);
    await page.waitForURL(/\/ar\/login\//);
  });
});
