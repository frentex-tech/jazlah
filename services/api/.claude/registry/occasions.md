# Registry: Occasions

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **OccasionsModule** — `src/modules/occasions/index.ts` — occasion requests (four layers, contract `docs/contracts/v11-part3/occasions.md`): auto or admin quotes, accept, change, cancel, reject, expiry; behind the `occasions` flag (admin settings are not). Exports nothing yet.
- **Occasion state machine** — `src/modules/occasions/domain/occasion-request.state-machine.ts` — the transition table, `allowedOccasionActions`, `assertOccasionAction`; the transitions beside it (`open-occasion-request.ts`, `accept-occasion-quote.ts`, `request-occasion-change.ts`, `cancel-occasion-request.ts`, `reject-occasion-request.ts`, `quote-occasion-request.ts`) and `is-quote-expired.ts`.
- **Occasion pricing** — `src/modules/occasions/domain/price-occasion.ts` — totals and the AR/EN breakdown; `estimate-occasion.ts`, `review-reason-for.ts`, `split-occasion-deposit.ts`.
- **Occasion day rules** — `src/modules/occasions/domain/compute-occasion-days.ts` — earliest date and day statuses; `check-occasion-day.ts` for `POST`.
- **Occasion repositories** — `src/modules/occasions/domain/ports/occasion-request.repository.port.ts` — requests (admin queue ranked `needs_quote` first through the cursor's `rank`, `expireIfDue`), settings, day bookings and types ports, Prisma implementations in `src/modules/occasions/infrastructure/`, fakes in `src/modules/occasions/domain/fakes/`.
