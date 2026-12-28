import type { components } from "@jazlah/api-client";
type Schema = components["schemas"];
export type Conversation = Schema["ConversationResponseDto"];
export type Message = Schema["ChatMessageResponseDto"];
export type Send = Schema["SendChatMessageDto"];
export type History = Schema["ChatMessagePageResponseDto"];
export function merge(old: Message[], incoming: Message[]) {
  const byId = new Map(old.map((x) => [x.id, x]));
  for (const x of incoming) byId.set(x.id, x);
  return [...byId.values()].sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}
export function delivered(messages: Message[], body: Send) {
  return messages.some(
    (x) => x.sentByMe && x.clientMessageId === body.clientMessageId,
  );
}
export function reason(c: Conversation) {
  switch (c.readOnlyReason) {
    case "blocked_by_me":
    case "feed_banned":
    case "counterpart_deactivated":
      return c.readOnlyReason;
    case "context_unavailable":
      return c.context.type === "feed_listing" ? "listing" : "request";
    default:
      return "blocked_me";
  }
}
