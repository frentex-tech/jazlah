# Registry: Feed

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **FeedModule** — `src/modules/feed/index.ts` — the feed marketplace (four layers, contract `docs/contracts/v11-part4/feed.md`): seller applications, feed types, listings, buy requests, public browse with the PostGIS `near` sort; behind the `feed` flag (admin types and settings are not). `@Global()`: provides `CONVERSATION_CONTEXT_RESOLVER` (chat's port). Each area's controllers and providers are in `feed-<area>.parts.ts`.
- **Feed eligibility** — `src/modules/feed/application/feed-eligibility.ts` — `assertSeller` / `assertMember`: the one place the seller check (and #150's ban check) lives.
- **Feed sellers, settings and types ports** — `src/modules/feed/domain/ports/feed-sellers.port.ts`, `feed-settings.repository.port.ts`, `feed-types.repository.port.ts` — `FEED_SELLERS` (on `UsersService.feedSellersAmong`), `FEED_SETTINGS` (the `feed_settings` singleton) and `FEED_TYPES` (`findByIds` for the hidden-type check); provided in `feed-sellers.parts.ts`, fakes in `domain/fakes/`.
- **Conversation context port** (until #155 merges; then `.claude/registry/chat.md` names the four ports and these lines go) — `src/common/conversation-context/conversation-context.port.ts` — feed provides `CONVERSATION_CONTEXT_RESOLVER`.
- **User block reader** — `src/common/conversation-context/user-block-reader.port.ts` — chat provides it; feed reads the block flags.
- **Conversation count reader** — `src/common/conversation-context/conversation-count-reader.port.ts` — chat provides it; feed reads «N محادثات».
- **Conversation opener** — `src/common/conversation-context/conversation-opener.port.ts` — chat provides it; feed's respond opens a conversation.
