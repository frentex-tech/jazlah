// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. An admin access
// token ending in «-limited» is answered PERMISSION_DENIED.
import type { LoyaltyBackend } from './backend';
import type { LoyaltySettings } from './types';

const g = globalThis as { __loyalty?: LoyaltySettings };
const settings = () => (g.__loyalty ??= {
  pointsPerRiyal: 1, storyPublishedPoints: 50, ratingPoints: 10, referralPoints: 20, charityContributionPoints: 20,
  halalasPerPoint: 10, expiryDays: 365, minimumRedeemPoints: 100, maxRedeemPercent: 30,
});
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const limited = (token: string) => token.endsWith('-limited');

export const mockLoyalty: LoyaltyBackend = {
  async settings(token) {
    return limited(token) ? denied : { ok: true, data: settings() };
  },
  async updateSettings(token, _l, body) {
    if (limited(token)) return denied;
    return { ok: true, data: (g.__loyalty = { ...body }) };
  },
  async summary(token) {
    if (limited(token)) return denied;
    return { ok: true, data: { issuedPoints: 412_300, redeemedPoints: 42_150, expiredPoints: 185_850, outstandingPoints: 184_300, outstandingValueHalalas: 184_300 * settings().halalasPerPoint, membersCount: 1284 } };
  },
};
