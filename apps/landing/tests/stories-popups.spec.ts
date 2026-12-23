import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ORDER_DELIVERED = "8f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6c";
const ORDER_PENDING = "7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b";
const ORDER_MISSING = "9f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6d";
const STORY_1 = "11111111-1111-4111-8111-111111111111";
const STORY_2 = "22222222-2222-4222-8222-222222222222";
const VENDOR_1 = "33333333-3333-4333-8333-333333333333";
const MEDIA_1 = "44444444-4444-4444-8444-444444444444";

// 1x1 transparent PNG
const PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

const meFixture = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  phone: "+966500000001",
  fullName: "خالد العتيبي",
  email: null,
  profileComplete: true,
  marketingOptIn: false,
  createdAt: "2026-12-01T08:00:00.000Z",
};

const vendorFixture = {
  id: VENDOR_1,
  name: { ar: "ملحمة الجزلة", en: "Al-Jazla Butchery" },
  logoUrl: null,
};

const publicStoryPhoto = {
  id: STORY_1,
  mediaKind: "photo",
  mediaUrl: "data:image/png;base64," + PNG_BYTES.toString("base64"),
  durationMs: null,
  authorType: "customer",
  authorName: "خالد",
  caption: "ذبيحة طازجة وتقطيع ممتاز",
  link: { kind: "store", id: VENDOR_1 },
  vendor: vendorFixture,
  createdAt: "2026-12-20T10:00:00.000Z",
  publishedAt: "2026-12-20T10:30:00.000Z",
  expiresAt: "2026-12-21T10:30:00.000Z",
};

const publicStoryVideo = {
  id: STORY_2,
  mediaKind: "video",
  mediaUrl: "https://cdn.example.com/stories/clip.mp4",
  durationMs: 12000,
  authorType: "vendor",
  authorName: "ملحمة الجزلة",
  caption: "تجهيز طلبات اليوم",
  link: null,
  vendor: vendorFixture,
  createdAt: "2026-12-20T11:00:00.000Z",
  publishedAt: "2026-12-20T11:00:00.000Z",
  expiresAt: "2026-12-21T11:00:00.000Z",
};

const rejectedMyStory = {
  ...publicStoryPhoto,
  id: "55555555-5555-4555-8555-555555555555",
  status: "rejected",
  isExpired: false,
  orderId: ORDER_PENDING,
  orderNumber: "JZ-261220-0001",
  rejectionReason: "الصورة غير واضحة",
  viewCount: 0,
  reviewedAt: "2026-12-20T11:00:00.000Z",
};

async function stubCommon(page: Page, signedIn: boolean) {
  await page.route("**/bff/settings/client/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        features: {
          content: true,
          vendorStories: true,
          loyalty: true,
          charity: true,
          wallet: true,
        },
      }),
    }),
  );

  await page.route("**/bff/me/**", (route) =>
    route.fulfill(
      signedIn
        ? {
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(meFixture),
          }
        : {
            status: 401,
            contentType: "application/json",
            body: JSON.stringify({ code: "UNAUTHORIZED" }),
          },
    ),
  );

  await page.route("**/bff/notifications/unread-count/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ count: 0 }),
    }),
  );

  await page.route("**/bff/cart/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [], itemCount: 0 }),
    }),
  );
}

test.describe("Stories feed and viewer", () => {
  test("renders feed, does not autoplay videos, counts views once, and shows my stories", async ({
    page,
  }) => {
    await stubCommon(page, true);

    await page.route("**/bff/catalog/stories/feed/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [publicStoryPhoto, publicStoryVideo],
          nextCursor: null,
        }),
      }),
    );

    await page.route("**/bff/stories/**", (route) => {
      const url = route.request().url();
      if (url.includes("/views")) {
        return route.fulfill({ status: 500, body: "" });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [rejectedMyStory], nextCursor: null }),
      });
    });

    let viewCalls = 0;
    page.on("request", (req) => {
      if (
        req.method() === "POST" &&
        req.url().includes(`/bff/stories/${STORY_1}/views`)
      ) {
        viewCalls++;
      }
    });

    await page.goto("/ar/stories/");
    await expect(
      page.getByRole("heading", { name: "قصص الاستلام" }),
    ).toBeVisible();
    await expect(page.getByText("ذبيحة طازجة وتقطيع ممتاز")).toBeVisible();

    // Videos in the feed must not autoplay
    const paused = await page
      .locator("video")
      .first()
      .evaluate((v: HTMLVideoElement) => v.paused);
    expect(paused).toBe(true);

    // My stories section shows rejection reason
    await expect(page.getByText("الصورة غير واضحة")).toBeVisible();

    // Open viewer: counts a view once and ignores failure without breaking UI
    await page.getByRole("button", { name: "فتح قصة خالد" }).click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: /المتجر/ }),
    ).toHaveAttribute("href", `/ar/stores/${VENDOR_1}/`);
    expect(viewCalls).toBe(1);

    // Close viewer
    await dialog.getByRole("button", { name: "إغلاق" }).click();
    await expect(dialog).toBeHidden();

    // Accessibility check
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
});

test.describe("Create story flow", () => {
  test("refuses non-delivered order with clear message", async ({ page }) => {
    await stubCommon(page, true);

    await page.route(`**/bff/orders/${ORDER_PENDING}/**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: ORDER_PENDING,
          number: "JZ-261221-0042",
          status: "confirmed",
        }),
      }),
    );

    await page.route("**/bff/stories/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [], nextCursor: null }),
      }),
    );

    await page.goto(`/ar/stories/new/?order=${ORDER_PENDING}`);
    await expect(page.getByText("الطلب لم يُستلم بعد")).toBeVisible();
  });

  test("refuses missing or foreign order with clear message", async ({
    page,
  }) => {
    await stubCommon(page, true);

    await page.route(`**/bff/orders/${ORDER_MISSING}/**`, (route) =>
      route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ code: "NOT_FOUND" }),
      }),
    );

    await page.route("**/bff/stories/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [], nextCursor: null }),
      }),
    );

    await page.goto(`/ar/stories/new/?order=${ORDER_MISSING}`);
    await expect(page.getByText("الطلب غير موجود")).toBeVisible();
  });

  test("retries failed upload without losing caption and posts story", async ({
    page,
  }) => {
    await stubCommon(page, true);

    await page.route(`**/bff/orders/${ORDER_DELIVERED}/**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: ORDER_DELIVERED,
          number: "JZ-261218-0011",
          status: "delivered",
        }),
      }),
    );

    await page.route("**/bff/catalog/stories/settings/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ moderation: "pre", visibilityHours: 24 }),
      }),
    );

    let ticketCalls = 0;
    await page.route("**/bff/media/uploads/**", (route) => {
      ticketCalls++;
      if (ticketCalls === 1) {
        return route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ code: "SERVICE_UNAVAILABLE" }),
        });
      }
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          mediaId: MEDIA_1,
          url: "http://127.0.0.1:9999/upload",
          fields: { key: "stories/test.png" },
          expiresAt: "2026-12-23T12:00:00.000Z",
          confirmBy: "2026-12-23T13:00:00.000Z",
        }),
      });
    });

    await page.route("http://127.0.0.1:9999/upload", (route) =>
      route.fulfill({ status: 204, body: "" }),
    );

    await page.route(`**/bff/media/${MEDIA_1}/confirm/**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: MEDIA_1,
          purpose: "stories.media",
          visibility: "public",
          status: "ready",
          sizeBytes: PNG_BYTES.length,
          contentType: "image/png",
        }),
      }),
    );

    await page.route("**/bff/stories/**", (route) => {
      if (route.request().method() === "POST") {
        return route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            ...publicStoryPhoto,
            status: "pending",
            isExpired: false,
            orderId: ORDER_DELIVERED,
            orderNumber: "JZ-261218-0011",
            rejectionReason: null,
            viewCount: 0,
            reviewedAt: null,
          }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [], nextCursor: null }),
      });
    });

    await page.goto(`/ar/stories/new/?order=${ORDER_DELIVERED}`);
    await expect(
      page.getByRole("heading", { name: "شارك قصة طلبك" }),
    ).toBeVisible();

    const captionBox = page.getByLabel("تعليقك (اختياري)");
    await captionBox.fill("مفطح العزيمة وصل طازج");

    await page.locator('input[type="file"]').setInputFiles({
      name: "story.png",
      mimeType: "image/png",
      buffer: PNG_BYTES,
    });

    // First upload fails; caption is preserved and retry button appears
    await expect(page.getByRole("button", { name: "إعادة رفع الملف" })).toBeVisible();
    await expect(captionBox).toHaveValue("مفطح العزيمة وصل طازج");

    // Retry succeeds
    await page.getByRole("button", { name: "إعادة رفع الملف" }).click();
    const submitBtn = page.getByRole("button", { name: "نشر القصة" });
    await expect(submitBtn).toBeEnabled();

    await submitBtn.click();
    await expect(page.getByText("تم إرسال قصتك للمراجعة")).toBeVisible();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
});
