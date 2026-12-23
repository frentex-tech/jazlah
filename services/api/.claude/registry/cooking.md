# Registry: Cooking

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **CookingModule** — `src/modules/cooking/index.ts` — cooking jobs (KIT-API-2, four layers, contract `docs/contracts/v11-part3/kitchens.md` §3, §5.6–§5.8): the admin's cooking page and the kitchen board; contract skeleton for now (NOT_IMPLEMENTED). Exports `OrderCookingJobResponseDto` (`src/modules/cooking/api/dto/order-cooking-job-response.dto.ts`), the order detail's `cookingJob`.
- **Cooking lookups** — `src/modules/cooking/domain/cooking-job-lookups.constants.ts` — `COOKING_JOB_STATUSES`, `KITCHEN_BOARD_COLUMNS`, `COOKING_STAGES`, `COOKING_ASSIGNED_BY`.
