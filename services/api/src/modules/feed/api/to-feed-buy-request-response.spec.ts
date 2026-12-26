import { feedBuyRequestFixture } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import { toFeedBuyRequestResponse } from './to-feed-buy-request-response';
import { toMyFeedBuyRequestResponse } from './to-my-feed-buy-request-response';

const view = (overrides = {}) => ({
  request: feedBuyRequestFixture({
    location: { latitude: 24.71364, longitude: 46.67535 },
    removedReasonCode: 'fraud',
    removedNote: 'احتيال',
    ...overrides,
  }),
  status: 'open' as const,
  requesterFirstName: 'منصور',
  distanceKm: 3.2,
});

describe('buy request responses', () => {
  it('rounds the public location to 2 decimals (D-5)', () => {
    expect(toFeedBuyRequestResponse(view())).toMatchObject({
      location: { latitude: 24.71, longitude: 46.68 },
      distanceKm: 3.2,
      requester: { firstName: 'منصور' },
      expiresAt: '2027-01-09T09:00:00.000Z',
    });
  });

  it('gives the owner the exact point, no distance, the actions, and no removal while open', () => {
    expect(
      toMyFeedBuyRequestResponse({
        ...view(),
        allowedActions: ['edit', 'close'],
      }),
    ).toMatchObject({
      location: { latitude: 24.71364, longitude: 46.67535 },
      distanceKm: null,
      allowedActions: ['edit', 'close'],
      removedReasonCode: null,
      removedNote: null,
    });
  });

  it('gives the owner the removal while removed', () => {
    expect(
      toMyFeedBuyRequestResponse({
        ...view({ status: 'removed' }),
        status: 'removed',
        allowedActions: [],
      }),
    ).toMatchObject({
      allowedActions: [],
      removedReasonCode: 'fraud',
      removedNote: 'احتيال',
    });
  });
});
