# Registry: Push

- **Push integration** — `src/integrations/push/` — vendor-neutral per-destination results, bounded send, safe log sink and test-only fake; PUSH_PROVIDER selects FCM or the development/staging log sink. `PushMessage.threadKey` stacks one thread's pushes (FCM: Android `notification.tag`, APNs `aps.thread-id`; chat: `chat:{conversationId}`); routes `order`, `charity`, `campaign`, `occasion`, `chat`. [whole folder: one integration through index.ts and testing.ts]
