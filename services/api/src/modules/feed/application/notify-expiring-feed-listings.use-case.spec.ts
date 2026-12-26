import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import { feedListingTestKit, NOW } from './feed-listing-test-kit.fake';
import { NotifyExpiringFeedListingsUseCase } from './notify-expiring-feed-listings.use-case';

const HOUR = 3_600_000;
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function setUp(flagsOff: ReadonlySet<string> = new Set()) {
  const kit = feedListingTestKit([
    feedListingFixture({
      id: id(1),
      expiresAt: new Date(NOW.getTime() + 48 * HOUR),
    }),
    feedListingFixture({
      id: id(2),
      expiresAt: new Date(NOW.getTime() + 48 * HOUR + 1),
    }),
    feedListingFixture({ id: id(3), expiresAt: NOW }),
    feedListingFixture({
      id: id(4),
      status: 'paused',
      expiresAt: new Date(NOW.getTime() + HOUR),
    }),
  ]);
  const useCase = new NotifyExpiringFeedListingsUseCase(
    kit.listings,
    kit.notices,
    kit.settings,
    kit.transactions,
    kit.clock,
    { isEnabled: (flag) => Promise.resolve(!flagsOff.has(flag)) },
  );
  return { kit, useCase };
}

describe('NotifyExpiringFeedListingsUseCase', () => {
  it('warns active listings from expiresAt − expiringSoonHours until expiresAt, once', async () => {
    const { kit, useCase } = setUp();

    expect(await useCase.execute()).toBe(1);
    expect(await useCase.execute()).toBe(0);
    expect(kit.notices.expiring.map((notice) => notice.listingId)).toEqual([
      id(1),
    ]);
  });

  it('warns again after a renew moves expiresAt', async () => {
    const { kit, useCase } = setUp();
    await useCase.execute();
    const row = kit.listings.rows.get(id(1));
    if (row === undefined) throw new Error('missing');
    kit.listings.rows.set(id(1), {
      ...row,
      expiresAt: new Date(NOW.getTime() + 47 * HOUR),
    });

    expect(await useCase.execute()).toBe(1);
    expect(kit.notices.expiring).toHaveLength(2);
  });

  it('follows expiringSoonHours', async () => {
    const { kit, useCase } = setUp();
    kit.settings.settings = { ...kit.settings.settings, expiringSoonHours: 6 };

    expect(await useCase.execute()).toBe(0);
  });

  it('claims nothing while the feed flag is off, so the listing is warned once it is on', async () => {
    const off = setUp(new Set(['feed']));
    expect(await off.useCase.execute()).toBe(0);
    expect(off.kit.notices.expiring).toEqual([]);

    const on = new NotifyExpiringFeedListingsUseCase(
      off.kit.listings,
      off.kit.notices,
      off.kit.settings,
      off.kit.transactions,
      off.kit.clock,
      { isEnabled: () => Promise.resolve(true) },
    );
    expect(await on.execute()).toBe(1);
    expect(off.kit.notices.expiring.map((notice) => notice.listingId)).toEqual([
      id(1),
    ]);
  });
});
