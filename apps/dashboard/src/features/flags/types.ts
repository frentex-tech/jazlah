// Feature flags (v1.1 Part 1): `features.<name>` settings, off by default, switched by an admin. Every dashboard entry
// point of a flagged feature is hidden while its flag is off. Plain TS: the unit tests run under plain node.

/** The flags (Parts 1-5), in the order the settings page lists them. */
export const FEATURES = ['wallet', 'complaints', 'cancellation', 'charity', 'loyalty', 'campaigns', 'staffRoles', 'vendorStories', 'finance', 'ratings', 'content', 'occasions', 'kitchens', 'adha', 'feed', 'chat', 'visits'] as const;
export type FeatureName = (typeof FEATURES)[number];
export type FeatureFlags = Record<FeatureName, boolean>;

/** Every flag off: what a missing or unreadable answer means (nothing new shows by mistake). */
export const ALL_OFF: FeatureFlags = Object.fromEntries(FEATURES.map((f) => [f, false])) as FeatureFlags;

/** The known flags of an answer; anything not `true` is off. */
export function readFlags(raw: unknown): FeatureFlags {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(FEATURES.map((f) => [f, o[f] === true])) as FeatureFlags;
}

/** The items whose flag is on (items without a flag always show). */
export const visible = <T extends { flag?: FeatureName }>(items: readonly T[], flags: FeatureFlags) => items.filter((i) => !i.flag || flags[i.flag]);
