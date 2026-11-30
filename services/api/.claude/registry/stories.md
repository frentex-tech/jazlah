# Registry: Stories

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **StoriesModule** — `src/modules/stories/index.ts` — pickup stories (four layers): customer posting (`stories.media` upload, one per delivered or collected order), the admin review (audited), the public feed of approved stories; exports nothing.
- **StoryRepository** — `src/modules/stories/domain/ports/story.repository.port.ts` — stories by owner and status (keyset), one per order (`stories_order_id_key` → STORY_ALREADY_EXISTS), row lock for the review; Prisma and `InMemoryStoryRepository`.
- **Story ports** — `src/modules/stories/domain/ports/story-orders.port.ts`, `src/modules/stories/domain/ports/story-media.port.ts`, `src/modules/stories/domain/ports/story-vendors.port.ts` — orders, media and vendors through their exports (`FindCustomerOrderUseCase`, `MediaService`, `VendorDirectory.cardsOf`).
