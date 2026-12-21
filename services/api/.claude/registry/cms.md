# Registry: Content (CMS)

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **CmsModule** — `src/modules/cms/index.ts` — home banners, pop-ups and static pages (CMS-API-1), behind the `content` flag; admin area `marketing`.
- **AdminBannersService**, **AdminPopupsService**, **AdminPagesService** — `src/modules/cms/admin-banners.service.ts`, `src/modules/cms/admin-popups.service.ts`, `src/modules/cms/admin-pages.service.ts` — admin CRUD, audited (`src/modules/cms/cms-audit-actions.constants.ts`); snapshots `src/modules/cms/banner-snapshot.ts`, `src/modules/cms/popup-snapshot.ts`; a banner's audit name `src/modules/cms/banner-audit-label.ts`; actor `src/modules/cms/cms-actor.type.ts`; rows `src/modules/cms/banner-row.type.ts`, `src/modules/cms/popup-row.type.ts`.
- **CmsFeedService** — `src/modules/cms/cms-feed.service.ts` — what the app shows: live banners, pop-ups per frequency and audience (Riyadh day), seen, pages.
- **CmsLinkTargets** — `src/modules/cms/cms-link-targets.service.ts` — what a link may open (`assert`) the link picker's search over the same reads (`search`, QA F-3) and saved links' names whatever their state (`named`, QA G-1; `src/modules/cms/cms-link-target.type.ts`, `src/modules/cms/cms-link-target-kinds.constants.ts`).
- **isLive** — `src/modules/cms/is-live.ts` — switched on and now within [startsAt, endsAt).
- **toLinkColumns** / **toLinkResponse** — `src/modules/cms/to-link-columns.ts`, `src/modules/cms/to-link-response.ts` — a link's kind/id/url checked and stored, and sent back (`src/modules/cms/cms-link-columns.type.ts`, `src/modules/cms/cms-link-kinds.constants.ts`).
- **assertCmsWindow**, **assertCmsImages**, **toPageResponse** — `src/modules/cms/assert-cms-window.ts`, `src/modules/cms/assert-cms-images.ts`, `src/modules/cms/to-page-response.ts` — endsAt after startsAt; images are ready `cms.image` uploads; a page row as sent.
- **Lookup tables** — `src/modules/cms/page-slugs.constants.ts`, `src/modules/cms/popup-frequencies.constants.ts`, `src/modules/cms/popup-audiences.constants.ts`.
