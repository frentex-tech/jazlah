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
  caption: "تجربة سابقة للطلب",
  status: "rejected",
  isExpired: false,
  orderId: ORDER_PENDING,
  orderNumber: "JZ-261220-0001",
  rejectionReason: "الصورة غير واضحة",
  viewCount: 0,
  reviewedAt: "2026-12-20T11:00:00.000Z",
};

type MockBffOptions = {
  signedIn?: boolean;
  myStories?: unknown[];
  failFirstUpload?: boolean;
  onViewPost?: () => void;
};

async function mockBff(page: Page, opts: MockBffOptions = {}) {
  const signedIn = opts.signedIn ?? true;
  let ticketCalls = 0;

  await page.route("**/bff/**", async (route) => {
    const req = route.request();
    const method = req.method();
    const u = new URL(req.url());
    const p = u.pathname.replace(/\/$/, "");
    const json = (data: unknown, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(data),
      });

    if (p === "/bff/session") {
      return json({ csrf: "test-csrf", authenticated: signedIn });
    }
    if (p === "/bff/settings/client") {
      return json({
        features: {
          content: true,
          vendorStories: true,
          loyalty: true,
          charity: true,
          wallet: true,
        },
      });
    }
    if (p === "/bff/me") {
      return signedIn
        ? json(meFixture)
        : json({ code: "UNAUTHORIZED" }, 401);
    }
    if (p === "/bff/notifications/unread-count") {
      return json({ count: 0 });
    }
    if (p === "/bff/cart") {
      return json({
        lines: [],
        vendor: null,
        fulfilment: null,
        coupon: null,
        totalHalalas: 0,
      });
    }
    if (p === "/bff/catalog/stories/feed") {
      return json({
        items: [publicStoryPhoto, publicStoryVideo],
        nextCursor: null,
      });
    }
    if (p === "/bff/catalog/stories/settings") {
      return json({ moderation: "pre", visibilityHours: 24 });
    }
    if (p === `/bff/stories/${STORY_1}/views` && method === "POST") {
      opts.onViewPost?.();
      return route.fulfill({ status: 500, body: "" });
    }
    if (p === "/bff/stories" && method === "GET") {
      return json({ items: opts.myStories ?? [], nextCursor: null });
    }
    if (p === "/bff/stories" && method === "POST") {
      return json(
        {
          ...publicStoryPhoto,
          status: "pending",
          isExpired: false,
          orderId: ORDER_DELIVERED,
          orderNumber: "JZ-261218-0011",
          rejectionReason: null,
          viewCount: 0,
          reviewedAt: null,
        },
        201,
      );
    }
    if (p === `/bff/orders/${ORDER_PENDING}`) {
      return json({
        id: ORDER_PENDING,
        number: "JZ-261221-0042",
        status: "confirmed",
      });
    }
    if (p === `/bff/orders/${ORDER_DELIVERED}`) {
      return json({
        id: ORDER_DELIVERED,
        number: "JZ-261218-0011",
        status: "delivered",
      });
    }
    if (p === `/bff/orders/${ORDER_MISSING}`) {
      return json({ code: "NOT_FOUND" }, 404);
    }
    if (p === "/bff/media/uploads" && method === "POST") {
      ticketCalls++;
      if (opts.failFirstUpload && ticketCalls === 1) {
        return json({ code: "SERVICE_UNAVAILABLE" }, 503);
      }
      return json(
        {
          mediaId: MEDIA_1,
          url: "http://127.0.0.1:9999/upload",
          fields: { key: "stories/test.png" },
          expiresAt: "2026-12-23T12:00:00.000Z",
          confirmBy: "2026-12-23T13:00:00.000Z",
        },
        201,
      );
    }
    if (p === `/bff/media/${MEDIA_1}/confirm` && method === "POST") {
      return json({
        id: MEDIA_1,
        purpose: "stories.media",
        visibility: "public",
        status: "ready",
        sizeBytes: PNG_BYTES.length,
        contentType: "image/png",
      });
    }

    return json({ code: "NOT_FOUND" }, 404);
  });
}

test.describe("Stories feed and viewer", () => {
  test("renders feed, does not autoplay videos, counts views once, and shows my stories", async ({
    page,
  }) => {
    let viewCalls = 0;
    await mockBff(page, {
      signedIn: true,
      myStories: [rejectedMyStory],
      onViewPost: () => {
        viewCalls++;
      },
    });

    await page.goto("/ar/stories/");
    await expect(
      page.getByRole("heading", { name: "قصص العملاء والملاحم" }),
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
    await expect(dialog.getByRole("link", { name: /المتجر/ })).toHaveAttribute(
      "href",
      /^\/ar\/stores\/.*[0-9a-f]{6}\/$/,
    );
    await expect.poll(() => viewCalls).toBe(1);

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
    await mockBff(page, { signedIn: true });
    await page.goto(`/ar/stories/new/?order=${ORDER_PENDING}`);
    await expect(page.getByText("الطلب لم يُستلم بعد")).toBeVisible();
  });

  test("an order that already has a story shows that story and its status", async ({ page }) => {
    await mockBff(page, { myStories: [{ ...rejectedMyStory, orderId: ORDER_DELIVERED }] });
    await page.goto(`/ar/stories/new/?order=${ORDER_DELIVERED}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "أرسلت قصة لهذا الطلب من قبل" }),
    ).toBeVisible();
    await expect(page.getByText("الصورة غير واضحة")).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
  });

  test("a video the server measures as too long says so and offers no retry", async ({ page }) => {
    await mockBff(page);
    await page.route("http://127.0.0.1:9999/upload", (route) => route.fulfill({ status: 204 }));
    await page.route(`**/bff/media/${MEDIA_1}/confirm/**`, (route) =>
      route.fulfill({
        status: 422,
        json: { code: "MEDIA_UPLOAD_REJECTED", details: { reason: "DURATION_NOT_ALLOWED" } },
      }),
    );
    await page.goto(`/ar/stories/new/?order=${ORDER_DELIVERED}`);
    await page.getByLabel("تعليقك (اختياري)").fill("باقٍ");
    await page
      .locator('input[type="file"]')
      .setInputFiles({ name: "story.png", mimeType: "image/png", buffer: PNG_BYTES });
    await expect(page.locator("main").getByRole("alert")).toHaveText(/30 ثانية/);
    await expect(page.getByRole("button", { name: "إعادة رفع الملف" })).toHaveCount(0);
    await expect(page.getByLabel("تعليقك (اختياري)")).toHaveValue("باقٍ");
  });

  test("refuses missing or foreign order with clear message", async ({
    page,
  }) => {
    await mockBff(page, { signedIn: true });
    await page.goto(`/ar/stories/new/?order=${ORDER_MISSING}`);
    await expect(page.getByText("الطلب غير موجود")).toBeVisible();
  });

  test("retries failed upload without losing caption and posts story", async ({
    page,
  }) => {
    await mockBff(page, { signedIn: true, failFirstUpload: true });

    await page.route("http://127.0.0.1:9999/upload", (route) =>
      route.fulfill({ status: 204, body: "" }),
    );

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
    await expect(
      page.getByRole("button", { name: "إعادة رفع الملف" }),
    ).toBeVisible();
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
