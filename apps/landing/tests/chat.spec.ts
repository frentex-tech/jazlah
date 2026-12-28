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
