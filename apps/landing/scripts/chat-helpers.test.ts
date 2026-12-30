import { test } from "node:test";
import assert from "node:assert/strict";
import { merge, delivered, type Message } from "../src/features/chat/helpers";
test("overlapping pages converge and only own sends reconcile", () => {
  const x: Message = {
    id: "b",
    conversationId: "c",
    clientMessageId: "d",
    senderId: "s",
    sentByMe: false,
    type: "text",
    image: null,
    body: "hello",
    readAt: null,
    createdAt: "2026-12-27T12:00:00Z",
  };
  const y = { ...x, id: "a", sentByMe: true };
  assert.deepEqual(merge([x], [x, y]), [y, x]);
  assert.equal(delivered([x], x), false);
  assert.equal(delivered([y], x), true);
});
