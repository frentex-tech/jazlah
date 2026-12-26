import { feedBuyRequestFixture } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import { BrowseFeedBuyRequestsUseCase } from './browse-feed-buy-requests.use-case';
import type { BrowseFeedBuyRequestsQuery } from './browse-feed-buy-requests-query.type';
import { NOW, feedBuyRequestTestKit } from './feed-buy-request-test-kit.fake';
import { feedErrorOf } from './feed-listing-test-kit.fake';

const id = (n: number) => `00000000-0000-4000-8000-0000000b000${n}`;
const at = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);
const RIYADH = { latitude: 24.7136, longitude: 46.6753 };
const REQUESTS = [
  feedBuyRequestFixture({
    id: id(1),
    createdAt: at(10),
    location: { latitude: 24.8, longitude: 46.7 },
  }),
  feedBuyRequestFixture({ id: id(2), createdAt: at(20), location: null }),
  feedBuyRequestFixture({
    id: id(3),
    createdAt: at(30),
    location: { latitude: 24.72, longitude: 46.68 },
  }),
  feedBuyRequestFixture({ id: id(4), createdAt: at(5), status: 'closed' }),
  feedBuyRequestFixture({ id: id(5), createdAt: at(6), expiresAt: NOW }),
  feedBuyRequestFixture({
    id: id(6),
    createdAt: at(7),
    requesterActive: false,
  }),
];
const QUERY: BrowseFeedBuyRequestsQuery = {
  typeId: null,
  city: null,
  near: null,
  sort: 'newest',
  cursor: undefined,
  limit: 2,
};

function setUp() {
  const kit = feedBuyRequestTestKit(REQUESTS);
  return new BrowseFeedBuyRequestsUseCase(kit.requests, kit.names, kit.clock);
}

describe('BrowseFeedBuyRequestsUseCase', () => {
  it('pages open requests of live requesters newest first, with totalCount', async () => {
    const browse = setUp();

    const first = await browse.execute(QUERY);
    expect(first.items.map((item) => item.request.id)).toEqual([id(1), id(2)]);
    expect(first.totalCount).toBe(3);
    expect(first.items[0]?.requesterFirstName).toBe('منصور');

    const second = await browse.execute({
      ...QUERY,
      cursor: first.nextCursor ?? '',
    });
    expect(second.items.map((item) => item.request.id)).toEqual([id(3)]);
    expect(second.nextCursor).toBeNull();
  });

  it('sorts nearest with distances, requests without a location last', async () => {
    const browse = setUp();
    const query = { ...QUERY, sort: 'nearest' as const, near: RIYADH };

    const first = await browse.execute(query);
    expect(first.items.map((item) => item.request.id)).toEqual([id(3), id(1)]);
    expect(first.items[0]?.distanceKm).toBe(0.9);

    const second = await browse.execute({
      ...query,
      cursor: first.nextCursor ?? '',
    });
    expect(
      second.items.map((item) => [item.request.id, item.distanceKm]),
    ).toEqual([[id(2), null]]);
  });

  it('refuses nearest without near', async () => {
    expect(
      await feedErrorOf(setUp().execute({ ...QUERY, sort: 'nearest' })),
    ).toEqual([
      'VALIDATION_FAILED',
      [{ field: 'near', constraints: ['requiredForNearest'] }],
    ]);
  });

  it('refuses a cursor of another query', async () => {
    const browse = setUp();
    const first = await browse.execute(QUERY);

    expect(
      await feedErrorOf(
        browse.execute({
          ...QUERY,
          city: 'جدة',
          cursor: first.nextCursor ?? '',
        }),
      ),
    ).toEqual([
      'VALIDATION_FAILED',
      [{ field: 'cursor', constraints: ['isFeedCursor'] }],
    ]);
    expect(
      await feedErrorOf(
        browse.execute({
          ...QUERY,
          sort: 'nearest',
          near: RIYADH,
          cursor: first.nextCursor ?? '',
        }),
      ),
    ).toEqual([
      'VALIDATION_FAILED',
      [{ field: 'cursor', constraints: ['isFeedCursor'] }],
    ]);
  });

  it('leaves out the requests of users the signed-in viewer blocked, from the count too (#998)', async () => {
    const BLOCKED = '00000000-0000-4000-8000-0000000000bb';
    const kit = feedBuyRequestTestKit(
      REQUESTS.map((request) =>
        request.id === id(1) ? { ...request, requesterId: BLOCKED } : request,
      ),
    );
    const browse = new BrowseFeedBuyRequestsUseCase(
      kit.requests,
      kit.names,
      kit.clock,
      {
        blockedBy: (viewerId) =>
          Promise.resolve(viewerId === 'viewer' ? [BLOCKED] : []),
      },
    );

    const signedIn = await browse.execute(QUERY, 'viewer');
    const guest = await browse.execute(QUERY);

    expect(signedIn.items.map((item) => item.request.id)).toEqual([
      id(2),
      id(3),
    ]);
    expect(signedIn.totalCount).toBe(2);
    expect(guest.totalCount).toBe(3);
  });
});
