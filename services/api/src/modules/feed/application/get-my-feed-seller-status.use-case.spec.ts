import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryFeedSellerApplications } from '../domain/fakes/in-memory-feed-seller-applications.fake';
import { InMemoryFeedSellerListingCounts } from '../domain/fakes/in-memory-feed-seller-listing-counts.fake';
import { InMemoryFeedSellers } from '../domain/fakes/in-memory-feed-sellers.fake';
import { InMemoryFeedSettings } from '../domain/fakes/in-memory-feed-settings.fake';
import { DEFAULT_FEED_SETTINGS } from '../domain/default-feed-settings.constants';
import { GetMyFeedSellerStatusUseCase } from './get-my-feed-seller-status.use-case';

const USER = 'user-1';
const NOW = new Date('2026-12-26T10:00:00.000Z');
const APPLICATION = {
  userId: USER,
  businessName: 'مؤسسة الواحة للأعلاف',
  crNumber: null,
  city: 'الخرج',
  typeIds: [],
  documentMediaId: null,
  notes: null,
};

function setup() {
  const sellers = new InMemoryFeedSellers();
  const applications = new InMemoryFeedSellerApplications();
  const counts = new InMemoryFeedSellerListingCounts();
  const settings = new InMemoryFeedSettings({
    ...DEFAULT_FEED_SETTINGS,
    maxActiveListings: 7,
  });
  const useCase = new GetMyFeedSellerStatusUseCase(
    sellers,
    applications,
    counts,
    settings,
    new FixedClock(NOW),
  );
  return { sellers, applications, counts, useCase };
}

describe('GetMyFeedSellerStatusUseCase', () => {
  it('is none, with zeros and the cap, before any application', async () => {
    const { useCase } = setup();
    expect(await useCase.execute(USER)).toEqual({
      sellerStatus: 'none',
      feedBanned: false,
      isSeller: false,
      application: null,
      listingCounts: { active: 0, paused: 0, expired: 0, removed: 0 },
      maxActiveListings: 7,
    });
  });

  it('follows the latest application while not a seller', async () => {
    const { useCase, applications } = setup();
    await applications.createPending(APPLICATION);
    expect((await useCase.execute(USER)).sellerStatus).toBe('pending');
    applications.rows = applications.rows.map((row) => ({
      ...row,
      status: 'rejected' as const,
      rejectionReasonCode: 'invalid_registration',
    }));
    const me = await useCase.execute(USER);
    expect(me.sellerStatus).toBe('rejected');
    expect(me.application?.rejectionReasonCode).toBe('invalid_registration');
  });

  it('is approved for a seller, counting a listing past its end as expired', async () => {
    const { useCase, sellers, counts } = setup();
    sellers.sellers.add(USER);
    counts.listings = [
      {
        sellerId: USER,
        status: 'active',
        expiresAt: new Date(NOW.getTime() + 1),
      },
      { sellerId: USER, status: 'active', expiresAt: NOW },
      {
        sellerId: USER,
        status: 'paused',
        expiresAt: new Date(NOW.getTime() + 1),
      },
      { sellerId: USER, status: 'removed', expiresAt: NOW },
      { sellerId: USER, status: 'deleted', expiresAt: NOW },
      {
        sellerId: 'user-2',
        status: 'active',
        expiresAt: new Date(NOW.getTime() + 1),
      },
    ];
    expect(await useCase.execute(USER)).toMatchObject({
      sellerStatus: 'approved',
      listingCounts: { active: 1, paused: 1, expired: 1, removed: 1 },
    });
  });

  it('reads banned over approved while the seller is feed-banned, keeping isSeller and the counts', async () => {
    const { sellers, counts, useCase } = setup();
    sellers.sellers.add(USER);
    sellers.banned.add(USER);
    counts.listings = [{ sellerId: USER, status: 'removed', expiresAt: NOW }];
    expect(await useCase.execute(USER)).toMatchObject({
      sellerStatus: 'banned',
      feedBanned: true,
      isSeller: true,
      listingCounts: { removed: 1 },
    });
  });

  it('tells a banned customer who never sold apart: isSeller false', async () => {
    const { sellers, useCase } = setup();
    sellers.banned.add(USER);
    expect(await useCase.execute(USER)).toMatchObject({
      sellerStatus: 'banned',
      isSeller: false,
    });
  });

  it('shows zeros for a user who is not a seller', async () => {
    const { useCase, counts } = setup();
    counts.listings = [
      {
        sellerId: USER,
        status: 'active',
        expiresAt: new Date(NOW.getTime() + 1),
      },
    ];
    expect((await useCase.execute(USER)).listingCounts.active).toBe(0);
  });
});
