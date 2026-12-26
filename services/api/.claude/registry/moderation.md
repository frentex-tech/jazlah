# Registry: Moderation

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **ModerationModule** — `src/modules/moderation/index.ts` — feed moderation (four layers, contract `docs/contracts/v11-part4/moderation.md`): customer reports (`customer/reports`, flag `feed` or `chat` by target), the admin desk under `admin/feed/` (seller applications, listings, buy requests, reports and the audited transcript, bans; area `feed`, flag `feed`). Exports nothing yet; not in AppModule until the feed and chat ports are bound (#149/#155).
