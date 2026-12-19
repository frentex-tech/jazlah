import { InMemoryCampaignAudience } from './fakes/in-memory-campaign-audience.fake';
import { resolveCampaignAudience } from './resolve-campaign-audience';

const NOW = new Date('2026-12-19T10:00:00Z');
const audience = new InMemoryCampaignAudience([
  {
    id: 'recent',
    reachable: true,
    device: true,
    city: 'Riyadh',
    tier: 'gold',
    lastOrderAt: new Date('2026-12-10T10:00:00Z'),
  },
  {
    id: 'old',
    reachable: true,
    device: true,
    city: 'Jeddah',
    lastOrderAt: new Date('2026-06-01T10:00:00Z'),
  },
  { id: 'never', reachable: true, device: true, city: 'Riyadh' },
  { id: 'no-device', reachable: true, device: false, city: 'Riyadh' },
  { id: 'unreachable', reachable: false, device: true, city: 'Riyadh' },
]);

describe('resolveCampaignAudience', () => {
  it.each([
    [{ kind: 'all' } as const, ['recent', 'old', 'never']],
    [{ kind: 'city', city: 'Riyadh' } as const, ['recent', 'never']],
    [{ kind: 'ordered_within_days', days: 30 } as const, ['recent']],
    [{ kind: 'never_ordered' } as const, ['never']],
    [{ kind: 'loyalty_tier', tier: 'gold' } as const, ['recent']],
    [{ kind: 'loyalty_tier', tier: 'silver' } as const, ['old', 'never']],
  ])(
    '%j reaches only reachable customers with a device',
    async (segment, ids) => {
      expect(await resolveCampaignAudience(audience, segment, NOW)).toEqual(
        ids,
      );
    },
  );
});
