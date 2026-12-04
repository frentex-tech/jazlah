# Registry: Freshness

- **FreshnessModule** — `src/modules/freshness/index.ts` — optional private proof records, scoped vendor/platform-admin PUT endpoints, FreshnessService and response DTO for authorized customer detail.
- **FreshnessService** — `src/modules/freshness/freshness.service.ts` — rechecks order ownership under its root lock, validates server-confirmed private media and canonical slaughter time, atomically replaces proof and audit, emits the existing realtime data-update hint after commit. Download links are issued only after authorization, outside write transactions.
- **Freshness media validation** — `src/modules/freshness/validate-freshness-files.ts` — ready, owned, private purpose-specific proof files with server-checked size/type/video duration.
