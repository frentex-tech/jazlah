import type { CampaignAudience } from './ports/campaign-audience.port';
import type { CampaignSegment } from './campaign-segment.type';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Who a segment reaches at `now`: always only reachable customers (marketing consent,
 * active, never an App Review account) with a device, then narrowed by the segment.
 */
export async function resolveCampaignAudience(
  audience: CampaignAudience,
  segment: CampaignSegment,
  now: Date,
): Promise<readonly string[]> {
  const base = await audience.withDevices(await audience.reachable());
  if (base.length === 0) return base;
  switch (segment.kind) {
    case 'all':
      return base;
    case 'city':
      return audience.inCity(base, segment.city);
    case 'loyalty_tier':
      return audience.inTier(base, segment.tier);
    case 'ordered_within_days':
      return audience.ordered(
        base,
        new Date(now.getTime() - segment.days * DAY_MS),
      );
    case 'never_ordered': {
      const ordered = new Set(await audience.ordered(base, null));
      return base.filter((userId) => !ordered.has(userId));
    }
  }
}
