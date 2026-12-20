# Registry: Settings

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **SettingsModule** — `src/modules/settings/index.ts` — the operations settings (one row, admins edit, audited); exports `OperationsSettingsService`, `FeatureFlagsService`, `RequireFeature`, `FeatureGuard`, `FEATURE_FLAGS` and the types `FeatureFlag`, `FeatureFlags`, `OperationsSettings`, `CutoffRule`, `Cutoffs`, `ClosedDay`, `OrderingPause`, `TimeWindow`, `DailyCapacity`.
- **OperationsSettingsService** — `src/modules/settings/operations-settings.service.ts` — `current()` (no cache: a change counts from the next request), `update(changes, actorId)`, `setPause(pause, actorId)`; for the cart, scheduling and checkout.
- **FeatureFlagsService** — `src/modules/settings/feature-flags.service.ts` — the feature flags (`operations_settings.features`, missing = off): `all()`, `isEnabled(flag)`, `assertEnabled(flag)` (FEATURE_DISABLED), `update(changes, actorId)` (audited).
- **FEATURE_FLAGS** — `src/modules/settings/feature-flags.constants.ts` — the flag names; types `FeatureFlag` (`feature-flag.type.ts`), `FeatureFlags` (`feature-flags.type.ts`).
- **RequireFeature** — `src/modules/settings/require-feature.decorator.ts` — puts a route or controller behind a flag through **FeatureGuard** (`feature.guard.ts`, metadata key in `feature-metadata-key.constants.ts`); the module imports SettingsModule.
- **FeatureFlagReader** — `src/common/features/feature-flag-reader.interface.ts` — `isEnabled(flag)` through the token `src/common/features/feature-flag-reader.constants.ts`, bound globally by SettingsModule to FeatureFlagsService; for modules settings loads back (catalog, vendors). Others use FeatureFlagsService.
