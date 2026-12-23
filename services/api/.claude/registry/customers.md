# Registry: Customers

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **CustomersModule** — `src/modules/customers/index.ts` — a customer's profile, marketing consent and saved addresses (CRUD-shaped, one service per sub-resource; every write locks the user's row first).
- **CustomerProfilesService** — `src/modules/customers/customer-profiles.service.ts` — `profileOf` (defaults when none saved; `isComplete`), `profilesOf`, `userIdsNamed`, `update`, `eraseOf`; types `CustomerProfile`, `PreferredLanguage`, `PREFERRED_LANGUAGES` from the index.
- **MarketingConsentsService** — `src/modules/customers/marketing-consents.service.ts` — the insert-only consent history: `currentOf`, `set`, `withdrawForDeletion`, `grantedUserIds` (a campaign's audience); `MarketingConsentResponseDto` from the index.
- **CustomerAddressesService** — `src/modules/customers/customer-addresses.service.ts` — at most ten addresses, one default, `isCovered` (CoverageService) and `isLocked` (orders' `ORDER_ADDRESS_USAGE`); edits/deletes refuse with `ADDRESS_IN_USE`, while `makeDefault` remains allowed; `userIdsInCity` (a campaign's city segment).
- **CUSTOMER_LIMITS** — `src/modules/customers/customer-limits.constants.ts` — the limits a customer keeps (ten addresses, field lengths); exported from the index for the seed's address convergence.
- **AdminCustomersService** — `src/modules/customers/admin-customers.service.ts` — the admin's customers list, detail, block and unblock (audited, `CUSTOMERS_AUDIT`); not exported. `phoneSearchParts` (`src/modules/customers/phone-search-parts.ts`, exported; occasions’ admin search uses it) turns a search term into the phone digits it matches.
