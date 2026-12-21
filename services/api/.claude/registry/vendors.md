# Registry: Vendors

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **VendorsModule** — `src/modules/vendors/index.ts` — applications, vendors, commission history; provides `VENDOR_STATUS_CHECKER` (auth's guard and sign-in ask it).
- **PlatformVendorModule** — `src/modules/vendors/platform-vendor.module.ts` — the vendor repository and history with nothing but the database; `CreatePlatformVendorUseCase` (`pnpm vendor:create-platform`).
- **VendorDirectory** — `src/modules/vendors/application/vendor-directory.service.ts` — exported reads for other modules: `platformVendorId()`, `namesOf(ids)` (the catalog), `storeOf(id)` (a store's pickup facts and logo URL, `VendorStore`: scheduling, checkout).
- **EraseApplicantDataUseCase** — `src/modules/vendors/application/erase-applicant-data.use-case.ts` — an account deletion's part in vendors: pending and rejected applications removed, their documents discarded; approved ones kept (the auth module's deletion).
- **VendorDirectory.cardsOf** — `src/modules/vendors/application/vendor-directory.service.ts` — vendors' name and logo file by id (`VendorCard`, `src/modules/vendors/application/vendor-card.type.ts`): the stories feed.
- **VendorDirectory.payoutFactsOf, suspendedIds** — `src/modules/vendors/application/vendor-directory.service.ts` — finance's reads: name, standing, commission and masked bank details by id (`VendorPayoutFacts`, `src/modules/vendors/application/vendor-payout-facts.type.ts`), and the suspended vendors' ids.
- **VendorDirectory.isActive, activeNames** — `src/modules/vendors/application/vendor-directory.service.ts` — whether a vendor is active, and active vendors' names narrowed by text: the CMS link check and picker.
- **VendorDirectory.commissionBasisPointsOf** — `src/modules/vendors/application/vendor-directory.service.ts` — a vendor's commission now, copied onto each order when placed.

- **PlatformVendorIdentity** — `src/modules/vendors/application/platform-vendor-identity.service.ts` — reads the platform vendor ID without loading vendor media.
- **AddVendorRatingUseCase** — `src/modules/vendors/application/add-vendor-rating.use-case.ts` — exported: the ratings module adds a rating's store stars to the vendor's counters (port `domain/ports/vendor-ratings.port.ts`, `infrastructure/prisma-vendor-ratings.ts`); public store routes show them through `application/with-ratings.ts` (`PublicVendorView`), null while `ratings` is off.
