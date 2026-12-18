# Registry: Complaints

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **ComplaintsModule** — `src/modules/complaints/index.ts` — complaints about received orders (CAN-API-1), behind the `complaints` flag; refunds from a resolution wait for the refunds module.
- **CustomerComplaintsService** — `src/modules/complaints/customer-complaints.service.ts` — send one (window, photos, Idempotency-Key), list and read your own.
- **AdminComplaintsService** — `src/modules/complaints/admin-complaints.service.ts` — the queue: list, read, resolve or reject (outbox notification `complaint_resolved` / `complaint_rejected`), assign, prioritise; audited (`src/modules/complaints/complaints-audit-actions.constants.ts`).
- **ComplaintPhotosService** — `src/modules/complaints/complaint-photos.service.ts` — checks `complaint.photo` uploads are the customer's own and confirmed; short-lived links.
- **assertComplaintWindowOpen** — `src/modules/complaints/assert-complaint-window-open.ts` — COMPLAINT_WINDOW_CLOSED outside `complaintWindowHours` after delivery or collection; `src/modules/complaints/complaint-row.type.ts`.
