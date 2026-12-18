# Registry: Dashboard

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **DashboardModule** — `src/modules/dashboard/index.ts` — the admin and vendor dashboard home (`GET /v1/admin|vendor/dashboard/overview`) and the admin KPIs over a range (`GET /v1/admin/dashboard/kpis`): CRUD-shaped, owns no table; `DashboardService` composes the orders' overview and KPIs, `VendorDirectory` names, `UsersService.countCustomersCreated` and the refunds total (payments' `sumCompletedRefunds` until the refunds module's `SumRefundsUseCase`); complaints and payouts join `attention` when built. Exports nothing.
