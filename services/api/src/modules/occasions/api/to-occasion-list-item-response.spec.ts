import { occasionTestKit } from '../application/occasion-test-kit.fake';
import { toOccasionListItemResponse } from './to-occasion-list-item-response';

describe('toOccasionListItemResponse', () => {
  it('carries the same city as the detail: the address’s, or the pickup point’s', async () => {
    const kit = occasionTestKit();
    const delivered = await kit.seed();
    expect(
      toOccasionListItemResponse(delivered, kit.clock.now(), null).city,
    ).toEqual({ ar: 'الرياض', en: 'الرياض' });
    const pickup = await kit.seed(
      {},
      { fulfilment: 'pickup', addressId: null },
    );
    expect(
      toOccasionListItemResponse(pickup, kit.clock.now(), {
        ...kit.pickupPoints.point!,
        city: { ar: 'جدة', en: 'Jeddah' },
      }).city,
    ).toEqual({ ar: 'جدة', en: 'Jeddah' });
    expect(
      toOccasionListItemResponse(pickup, kit.clock.now(), null).city,
    ).toBeNull();
  });
});
