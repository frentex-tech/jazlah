# Registry: Authentication

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **Audiences** — `src/common/auth/audiences.constants.ts` — `AUDIENCES`; `src/common/auth/audience.type.ts`, `src/common/auth/staff-audience.type.ts` (the granted ones), `src/common/auth/route-audience.type.ts`, `src/common/auth/authenticated-user.type.ts`; plain TypeScript, importable from `domain/`. A lookup table: the Prisma enum `audience` and the route prefixes follow it.
- **resolveRouteAudience** — `src/common/auth/resolve-route-audience.ts` — a controller path's audience, `public`, or null.
- **AccessTokenVerifier** — `src/common/auth/access-token-verifier.interface.ts` — what the guard verifies with; `src/common/auth/access-token-verifier.constants.ts`, `src/common/auth/access-token-verification.type.ts`; implemented by auth.
- **AuthenticationGuard** — `src/common/guards/authentication.guard.ts` — the global guard: audience from the route, deny by default.
- **RouteAudienceCheck** — `src/common/guards/route-audience.check.ts` — startup fails on an endpoint with no audience and no `@Public()` (`src/common/guards/route-without-audience.error.ts`).
- **Public** — `src/common/decorators/public.decorator.ts` — a route outside the audience prefixes needing no sign-in; key `src/common/decorators/public-route.constants.ts`.
- **CurrentUser** — `src/common/decorators/current-user.decorator.ts` — the request's `AuthenticatedUser`.
- **AuthModule** — `src/modules/auth/index.ts` — nothing to call: use `@CurrentUser()` and the audience prefixes.
- **DeleteCustomerAccountUseCase** — `src/modules/auth/application/delete-customer-account.use-case.ts` — locks the user's row and refuses deletion while the orders module reports a non-final order (`ACCOUNT_HAS_ACTIVE_ORDERS`).
- **VendorStatusChecker** — `src/common/auth/vendor-status-checker.interface.ts` — whether a vendor is suspended; token `src/common/auth/vendor-status-checker.constants.ts`; bound by vendors.
- **KitchenDirectory** — `src/common/auth/kitchen-directory.interface.ts` — the kitchen a kitchen user's `me` names (`src/common/auth/kitchen-summary.type.ts`); token `src/common/auth/kitchen-directory.constants.ts`; bound by kitchens, optional in auth.
- **CustomerStatusChecker** — `src/common/auth/customer-status-checker.interface.ts` — whether an admin blocked a customer; token `src/common/auth/customer-status-checker.constants.ts`; bound by auth.
- **KitchenAccessChecker** — `src/common/auth/kitchen-access-checker.interface.ts` — whether a kitchen user's access to the token's kitchen is still on (ACCOUNT_DISABLED at once, kitchens.md §5.8); token `src/common/auth/kitchen-access-checker.constants.ts`; bound by auth.
- **OrganisationStatusGuard** — `src/common/guards/organisation-status.guard.ts` — the second global guard: VENDOR_SUSPENDED on every vendor route, ACCOUNT_DISABLED on every customer route for a blocked customer, no skip.
- **VendorRouteCheck** — `src/common/guards/vendor-route.check.ts` — startup fails on a public vendor route or no checker (`src/common/guards/vendor-route-misconfigured.error.ts`).
- **organisationOf** — `src/common/auth/organisation-of.ts` — the vendor id of a vendor-audience user (from the token), for vendor-side calls.
- **ADMIN_PERMISSIONS** — `src/common/auth/admin-permissions.constants.ts` — the 16 admin dashboard areas (`AdminArea` in the document); `src/common/auth/admin-permission.type.ts`, `src/common/auth/admin-access.type.ts`.
- **AdminAccessReader** — `src/common/auth/admin-access-reader.interface.ts` — what an admin may open; token `src/common/auth/admin-access-reader.constants.ts`; bound by staff.
- **RequirePermission** — `src/common/decorators/require-permission.decorator.ts` — the admin area a controller or route needs; key `src/common/decorators/required-permission.constants.ts`. Every admin controller names one, except `me` and media uploads.
- **AdminPermissionGuard** — `src/common/guards/admin-permission.guard.ts` — the third global guard: PERMISSION_DENIED for an inactive staff member or a missing area.
- **GetAdminAccessUseCase** — `src/modules/auth/application/get-admin-access.use-case.ts` — the admin `me`'s `isOwner` and `permissions`.
