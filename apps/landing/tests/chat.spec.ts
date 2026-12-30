import { EMPTY_CART } from "../src/features/checkout/helpers";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { Conversation, Message } from "../src/features/chat/helpers";
const id = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
  userId = "bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb",
  createdAt = "2026-12-24T12:00:00Z";
const c: Conversation = {
  id,
  createdAt,
  context: {
    type: "feed_listing",
    id,
    title: "Hay",
    typeName: { ar: "تبن", en: "Hay" },
    quantity: 1,
    imageUrl: null,
    status: "active",
    available: true,
    priceHalalasPerUnit: 100,
    unit: "bag",
    unitWeightKg: null,
  },
  myRole: "buyer",
  counterpart: { userId: id, name: "Seller" },
  lastMessage: null,
  unreadCount: 0,
  counterpartReadUpToMessageId: null,
  blockedByMe: false,
  blockedMe: false,
  canSend: true,
  readOnlyReason: null,
  lastMessageAt: createdAt,
};
for (const blocked of [true, false])
  test(
    blocked
      ? "read only stays neutral"
      : "retry uses the original client message id",
    async ({ page }) => {
      const ids: string[] = [];
      await page.route("**/bff/**", (route) => {
        const req = route.request(),
          path = new URL(req.url()).pathname;
        const respond = (json: object, status = 200) =>
          route.fulfill({ status, json });
        if (path === "/bff/cart/") return respond(EMPTY_CART);
        if (path === "/bff/notifications/unread-count/")
          return respond({ count: 0 });
        if (path.endsWith("/events/")) return route.abort();
        if (path.endsWith("/settings/client/"))
          return respond({ features: { feed: true, chat: true } });
        if (path.endsWith("/me/"))
          return respond({
            userId,
            phone: "",
            audience: "customer",
            organisationId: null,
            sessionId: id,
            fullName: "Buyer",
            email: null,
            preferredLanguage: "en",
            profileComplete: true,
            marketingConsent: { granted: false, changedAt: null },
          });
        if (path.endsWith("/session/"))
          return respond({ authenticated: true, csrf: "fixture" });
        if (path.endsWith("/unread/"))
          return respond({ messages: 0, conversations: 0 });
        if (path.endsWith("/conversations/" + id + "/"))
          return respond(
            blocked
              ? {
                  ...c,
                  canSend: false,
                  blockedMe: true,
                  readOnlyReason: "blocked_me",
                }
              : c,
          );
        if (path.endsWith("/messages/") && req.method() === "POST") {
          const { body, clientMessageId } = req.postDataJSON();
          ids.push(clientMessageId);
          if (ids.length === 1)
            return respond({ code: "UPSTREAM_UNAVAILABLE" }, 502);
          return respond({
            id,
            clientMessageId,
            conversationId: id,
            createdAt,
            senderId: userId,
            sentByMe: true,
            type: "text",
            image: null,
            readAt: null,
            body,
          } satisfies Message);
        }
        return respond({ items: [], nextCursor: null });
      });
      await page.goto("/en/chat/" + id + "/");
      const field = page.getByLabel("Write a message");
      if (blocked) {
        await expect(page.getByText(/can't send messages/)).toBeVisible();
        await expect(field).toHaveCount(0);
        expect(
          (await new AxeBuilder({ page }).include("main").analyze()).violations,
        ).toEqual([]);
        return;
      }
      await field.fill("Hello");
      await field.press("Shift+Enter");
      await field.press("Enter");
      await page.getByRole("button", { name: "Try again" }).click();
      await expect(field).toHaveValue("");
      expect(ids).toHaveLength(2);
      expect(ids[0]).toEqual(ids[1]);
      await expect(page.getByText("Hello", { exact: true })).toHaveCount(1);
    },
  );
test("a reconnect fills an entire missed page once and advances the cursor", async ({
  page,
}) => {
  const rows = Array.from({ length: 52 }, (_, i): Message => ({
    id: id.slice(0, -2) + i.toString(16).padStart(2, "0"),
    clientMessageId: userId.slice(0, -2) + i.toString(16).padStart(2, "0"),
    conversationId: id,
    createdAt,
    senderId: id,
    sentByMe: false,
    type: "text",
    image: null,
    body: "Incoming " + i,
    readAt: createdAt,
  }));
  const afters: string[] = [];
  await page.addInitScript(() => {
    class Stream extends EventTarget {
      onopen?: () => void;
      connect = () => this.onopen?.();
      constructor() {
        super();
        window.addEventListener("test-reconnect", this.connect);
      }
      close() {
        window.removeEventListener("test-reconnect", this.connect);
      }
    }
    Object.defineProperty(window, "EventSource", { value: Stream });
  });
  await page.route("**/bff/**", (r) => {
    const url = new URL(r.request().url()),
      path = url.pathname;
    const ok = (json: object) => r.fulfill({ json });
    if (path === "/bff/cart/") return ok(EMPTY_CART);
    if (path === "/bff/notifications/unread-count/") return ok({ count: 0 });
    if (path.endsWith("/settings/client/"))
      return ok({ features: { chat: true, feed: false } });
    if (path.endsWith("/me/"))
      return ok({
        userId,
        phone: "",
        audience: "customer",
        organisationId: null,
        sessionId: id,
        fullName: "Buyer",
        email: null,
        preferredLanguage: "en",
        profileComplete: true,
        marketingConsent: { granted: false, changedAt: null },
      });
    if (path.endsWith("/unread/")) return ok({ messages: 0, conversations: 0 });
    if (path.endsWith("/conversations/" + id + "/")) return ok(c);
    if (path.endsWith("/messages/")) {
      const after = url.searchParams.get("after");
      if (after) afters.push(after);
      const start = rows.findIndex((m) => m.id === after) + 1;
      return ok({
        items: after ? rows.slice(start, start + 50) : rows.slice(0, 1),
        nextCursor: null,
      });
    }
    return ok({ items: [], nextCursor: null });
  });
  await page.goto("/en/chat/" + id + "/");
  await expect(page.getByText("Incoming 0", { exact: true })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("test-reconnect")));
  await expect(page.getByText("Incoming 51", { exact: true })).toBeVisible();
  expect(afters).toContain(rows[50].id);
  await page.evaluate(() => window.dispatchEvent(new Event("test-reconnect")));
  await expect.poll(() => afters.includes(rows[51].id)).toBe(true);
  await expect(page.locator("main").getByText(/^Incoming [0-9]+$/)).toHaveCount(
    52,
  );
  await expect(page.getByText("Hay", { exact: true })).toHaveCount(0);
});
test("message box keeps focus while sending and preserves text typed in flight", async ({
  page,
}) => {
  let releaseFirst!: () => void;
  const firstInFlight = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });
  let postCount = 0;
  await page.route("**/bff/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    const respond = (json: object, status = 200) =>
      route.fulfill({ status, json });
    if (path === "/bff/cart/") return respond(EMPTY_CART);
    if (path === "/bff/notifications/unread-count/")
      return respond({ count: 0 });
    if (path.endsWith("/events/")) return route.abort();
    if (path.endsWith("/settings/client/"))
      return respond({ features: { feed: true, chat: true } });
    if (path.endsWith("/me/"))
      return respond({
        userId,
        phone: "",
        audience: "customer",
        organisationId: null,
        sessionId: id,
        fullName: "Buyer",
        email: null,
        preferredLanguage: "en",
        profileComplete: true,
        marketingConsent: { granted: false, changedAt: null },
      });
    if (path.endsWith("/session/"))
      return respond({ authenticated: true, csrf: "fixture" });
    if (path.endsWith("/unread/"))
      return respond({ messages: 0, conversations: 0 });
    if (path.endsWith("/conversations/" + id + "/")) return respond(c);
    if (path.endsWith("/messages/") && req.method() === "POST") {
      postCount++;
      const { body, clientMessageId } = req.postDataJSON();
      if (postCount === 1) await firstInFlight;
      return respond({
        id: id.slice(0, -1) + postCount,
        clientMessageId,
        conversationId: id,
        createdAt,
        senderId: userId,
        sentByMe: true,
        type: "text",
        image: null,
        readAt: null,
        body,
      } satisfies Message);
    }
    return respond({ items: [], nextCursor: null });
  });
  await page.goto("/en/chat/" + id + "/");
  const field = page.getByLabel("Write a message");
  await field.click();
  await field.fill("First message");
  await field.press("Enter");
  await expect.poll(() => postCount).toBe(1);
  await expect(field).toBeFocused();
  await expect(field).toBeEnabled();
  await field.type("First message");
  await expect(field).toHaveValue("First message");
  await field.press("Enter");
  expect(postCount).toBe(1);
  releaseFirst();
  // The confirmed message, not the same words in the box.
  await expect(
    page
      .getByText("First message", { exact: true })
      .and(page.locator(":not(textarea)")),
  ).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Send" })).toBeEnabled();
  await expect(field).toHaveValue("First message");
  await expect(field).toBeFocused();
});
for (const lang of ["ar", "en"] as const)
  test("phone conversation fits messages, box and send in 375x812 (" + lang + ")", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const latest: Message = {
      id: id.slice(0, -2) + "99",
      clientMessageId: userId,
      conversationId: id,
      createdAt,
      senderId: id,
      sentByMe: false,
      type: "text",
      image: null,
      body: "Latest message",
      readAt: createdAt,
    };
    await page.route("**/bff/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      const ok = (json: object) => route.fulfill({ json });
      if (path === "/bff/cart/") return ok(EMPTY_CART);
      if (path === "/bff/notifications/unread-count/") return ok({ count: 0 });
      if (path.endsWith("/events/")) return route.abort();
      if (path.endsWith("/settings/client/"))
        return ok({ features: { feed: true, chat: true } });
      if (path.endsWith("/me/"))
        return ok({
          userId,
          phone: "",
          audience: "customer",
          organisationId: null,
          sessionId: id,
          fullName: "Buyer",
          email: null,
          preferredLanguage: lang,
          profileComplete: true,
          marketingConsent: { granted: false, changedAt: null },
        });
      if (path.endsWith("/session/"))
        return ok({ authenticated: true, csrf: "fixture" });
      if (path.endsWith("/unread/"))
        return ok({ messages: 0, conversations: 0 });
      if (path.endsWith("/conversations/" + id + "/")) return ok(c);
      if (path.endsWith("/messages/"))
        return ok({ items: [latest], nextCursor: null });
      return ok({ items: [], nextCursor: null });
    });
    await page.goto("/" + lang + "/chat/" + id + "/");
    const field = page.getByLabel(
      lang === "ar" ? "اكتب رسالة" : "Write a message",
    );
    const sendBtn = page.getByRole("button", {
      name: lang === "ar" ? "إرسال" : "Send",
    });
    await expect(page.getByText("Latest message")).toBeVisible();
    await expect(field).toBeVisible();
    await expect(sendBtn).toBeVisible();
    await expect(page.locator(".contact-corner")).toHaveCount(0);
    await expect(
      page.locator(`a[href="/${lang}/chat/blocked/"]`),
    ).toBeHidden();
    const fieldBox = await field.boundingBox();
    const sendBox = await sendBtn.boundingBox();
    expect(fieldBox).not.toBeNull();
    expect(sendBox).not.toBeNull();
    expect(fieldBox!.y).toBeGreaterThanOrEqual(0);
    expect(fieldBox!.y + fieldBox!.height).toBeLessThanOrEqual(812);
    expect(sendBox!.y).toBeGreaterThanOrEqual(0);
    expect(sendBox!.y + sendBox!.height).toBeLessThanOrEqual(812);
    // Inside the screen is not enough: nothing may cover them, and the box starts as one line.
    expect(fieldBox!.height).toBeLessThanOrEqual(56);
    for (const target of [field, sendBtn])
      expect(
        await target.evaluate((el) => {
          const b = el.getBoundingClientRect();
          return [b.top + 2, b.bottom - 2].every((y) =>
            el.contains(document.elementFromPoint(b.left + b.width / 2, y)),
          );
        }),
      ).toBe(true);
  });
test("drafts, time only, jump to the latest and the block question", async ({
  page,
}) => {
  const rows = Array.from({ length: 30 }, (_, i): Message => ({
    id: id.slice(0, -2) + i.toString(16).padStart(2, "0"),
    clientMessageId: userId.slice(0, -2) + i.toString(16).padStart(2, "0"),
    conversationId: id,
    createdAt,
    senderId: i % 2 ? userId : id,
    sentByMe: i % 2 === 1,
    type: "text",
    image: null,
    body: "Row " + i,
    readAt: createdAt,
  }));
  let blocked = 0;
  await page.route("**/bff/**", (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    const ok = (json: object) => route.fulfill({ json });
    if (path === "/bff/cart/") return ok(EMPTY_CART);
    if (path === "/bff/notifications/unread-count/") return ok({ count: 0 });
    if (path.endsWith("/events/")) return route.abort();
    if (path.endsWith("/settings/client/"))
      return ok({ features: { feed: true, chat: true } });
    if (path.endsWith("/me/"))
      return ok({
        userId,
        phone: "",
        audience: "customer",
        organisationId: null,
        sessionId: id,
        fullName: "Buyer",
        email: null,
        preferredLanguage: "en",
        profileComplete: true,
        marketingConsent: { granted: false, changedAt: null },
      });
    if (path.endsWith("/session/"))
      return ok({ authenticated: true, csrf: "fixture" });
    if (path.endsWith("/unread/")) return ok({ messages: 0, conversations: 0 });
    if (path.endsWith("/block/")) blocked++;
    if (path.endsWith("/conversations/" + id + "/")) return ok(c);
    if (path.endsWith("/conversations/"))
      return ok({ items: [c], nextCursor: null });
    if (path.endsWith("/messages/") && req.method() === "POST") {
      const { body, clientMessageId } = req.postDataJSON();
      return ok({
        ...rows[1],
        id: id.slice(0, -2) + "ff",
        clientMessageId,
        body,
        readAt: null,
      });
    }
    if (path.endsWith("/messages/"))
      return ok({
        items: new URL(req.url()).searchParams.has("after") ? [] : rows,
        nextCursor: null,
      });
    return ok({ items: [], nextCursor: null });
  });
  await page.goto("/en/chat/" + id + "/");
  const log = page.getByRole("log"),
    field = page.getByLabel("Write a message"),
    jump = page.getByRole("button", { name: /latest message/ });
  await expect(log.getByText("Row 29", { exact: true })).toBeInViewport();
  await expect(jump).toHaveCount(0);
  // The day is on the separator, so a bubble carries the hour alone.
  expect(await log.locator(".bubble time").allInnerTexts()).toEqual(
    rows.map(() => expect.stringMatching(/^\d{1,2}:\d{2}$/)),
  );
  await log.evaluate((el) => (el.scrollTop = 100));
  await expect(jump).toBeVisible();
  const inside = async () => {
    const [button, pane] = [await jump.boundingBox(), await log.boundingBox()];
    return !!button && !!pane && button.x >= pane.x && button.x + button.width <= pane.x + pane.width && button.y + button.height <= pane.y + pane.height;
  };
  expect(await inside()).toBe(true);
  await field.fill("From above");
  await field.press("Enter");
  await expect(log.getByText("From above", { exact: true })).toBeInViewport();
  await expect(jump).toHaveCount(0);
  await field.fill("Not sent yet");
  await page.reload();
  await expect(field).toHaveValue("Not sent yet");
  await page.goto("/en/chat/");
  await expect(page.getByText("Draft: Not sent yet")).toBeVisible();
  await page.goto("/en/chat/" + id + "/");
  await page.getByRole("button", { name: "Conversation options" }).click();
  await page.getByRole("button", { name: "Block user" }).click();
  await expect(page.getByText("Block this user?")).toBeVisible();
  expect(blocked).toBe(0);
  await page.getByRole("dialog").getByRole("button", { name: "Block user" }).click();
  await expect.poll(() => blocked).toBe(1);
  await expect(page.getByText("User blocked.")).toBeVisible();
});
for (const [lang, start, width] of [
  ["ar", "rtl", 1920],
  ["ar", "rtl", 390],
  ["en", "ltr", 1280],
] as const)
  test(`your messages are on the right and the chat fills the window ${lang} ${width}`, async ({ page }) => {
    const row = (n: number, mine: boolean): Message => ({
      id: id.slice(0, -2) + "0" + n,
      clientMessageId: userId.slice(0, -2) + "0" + n,
      conversationId: id,
      createdAt,
      senderId: mine ? userId : id,
      sentByMe: mine,
      type: "text",
      image: null,
      body: mine ? "Mine" : "Theirs",
      readAt: createdAt,
    });
    await page.route("**/bff/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      const ok = (json: object) => route.fulfill({ json });
      if (path === "/bff/cart/") return ok(EMPTY_CART);
      if (path === "/bff/notifications/unread-count/") return ok({ count: 0 });
      if (path.endsWith("/events/")) return route.abort();
      if (path.endsWith("/settings/client/")) return ok({ features: { feed: true, chat: true } });
      if (path.endsWith("/me/"))
        return ok({
          userId,
          phone: "",
          audience: "customer",
          organisationId: null,
          sessionId: id,
          fullName: "Buyer",
          email: null,
          preferredLanguage: lang,
          profileComplete: true,
          marketingConsent: { granted: false, changedAt: null },
        });
      if (path.endsWith("/session/")) return ok({ authenticated: true, csrf: "fixture" });
      if (path.endsWith("/unread/")) return ok({ messages: 0, conversations: 0 });
      if (path.endsWith("/conversations/" + id + "/")) return ok(c);
      if (path.endsWith("/conversations/")) return ok({ items: [c], nextCursor: null });
      if (path.endsWith("/messages/")) return ok({ items: [row(1, false), row(2, true)], nextCursor: null });
      return ok({ items: [], nextCursor: null });
    });
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${lang}/chat/${id}/`);
    const log = page.getByRole("log");
    await expect(log.getByText("Mine", { exact: true })).toBeVisible();
    const centre = (text: string) =>
      log.locator(".bubble", { hasText: text }).evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.x + r.width / 2;
      });
    expect(await centre("Mine")).toBeGreaterThan(await centre("Theirs"));
    // An empty field follows the page, so the hint starts on the reading side.
    await expect(page.locator(".chat-composer textarea")).toHaveCSS("direction", start);
    const frame = await page.locator(".chat-composer").boundingBox();
    expect(Math.round(frame!.y + frame!.height)).toBe(900);
    if (width >= 1024) {
      const all = await page.locator(".chat-frame").boundingBox();
      expect(Math.round(all!.width)).toBe(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator(".chat-about")).toHaveCSS("display", width >= 1536 ? "grid" : "none");
  });
