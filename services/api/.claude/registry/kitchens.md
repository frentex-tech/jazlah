# Registry: Kitchens

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **KitchensModule** — `src/modules/kitchens/index.ts` — contracted kitchens and their panel users (KIT-API-1), behind the `kitchens` flag; global only to bind the catalog's `COOKABLE_DISHES`, `DISH_KITCHEN_COUNTS` (`src/modules/kitchens/kitchen-catalog.service.ts`), `COOK_SCHEDULE` (`src/modules/kitchens/kitchen-cook-schedule.service.ts`) and auth's `KITCHEN_DIRECTORY` (`KitchensService.kitchenOf`).
- **KitchensService** — `src/modules/kitchens/kitchens.service.ts` — admins' kitchens (list by name, read, add, change, audited; `lock`, `assertExists`), the kitchen of a kitchen user's `me`; actions `src/modules/kitchens/kitchen-audit-actions.constants.ts`, `src/modules/kitchens/kitchen-change-actions.ts`, staffing `src/modules/kitchens/kitchen-staffing-of.ts`.
- **KitchenUsersService** — `src/modules/kitchens/kitchen-users.service.ts` — a kitchen's users: list, invite by phone, deactivate (ends kitchen sessions) or reactivate; `src/modules/kitchens/to-kitchen-user-response.ts`.
- **Kitchen lookups** — `src/modules/kitchens/kitchen-statuses.constants.ts` — `KITCHEN_STATUSES` (`src/modules/kitchens/kitchen-status.type.ts`), limits `src/modules/kitchens/kitchen-limits.constants.ts`.
