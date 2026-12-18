# Registry: Users

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **UsersService** — `src/modules/users/users.service.ts` — find or create users by phone, staff access, `grantAdminAccess`, `grantVendorAccess` (inside the caller's transaction), the user row locks `lockForWrite` (the root lock of a customer's data) and `lockForShare`, `hasActiveStaffAccess`, `countCustomersCreated` (new non-staff accounts in a range), the admin's `listCustomers`, `findCustomer` and `setCustomerDisabled` (block with a reason; types `CustomerAccount`, `CustomerAccountFilter`), `markDeleted` (the tombstone), `setAdminAccessActive`, `recordSignIn` (a staff sign-in) and `staffAccountsOf` (phone and last admin sign-in, type `StaffAccount`); deleted accounts are left out of every read; types in `src/modules/users/index.ts`.
