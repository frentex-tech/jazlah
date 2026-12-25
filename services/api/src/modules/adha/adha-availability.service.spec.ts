import { FixedClock } from '@common/time/fixed-clock.fake';
import type { AdhaProduct, ReadAdhaProductsUseCase } from '@modules/catalog';
import type { SchedulingService } from '@modules/scheduling';
import type { VendorDirectory } from '@modules/vendors';
import { CUT_A, seasonRow } from './adha-season-test-data.fake';
import type { AdhaSeasonService } from './adha-season.service';
import { AdhaAvailabilityService } from './adha-availability.service';

const PRODUCT: AdhaProduct = {
  id: 'p1',
  vendorId: 'v1',
  isVisible: true,
  meatType: null,
  cuts: [{ id: CUT_A, name: { ar: 'أرباع', en: 'Quarters' } }],
};

function service(
  now: string,
  products: AdhaProduct[] = [PRODUCT],
  isActive = true,
) {
  return new AdhaAvailabilityService(
    {
      readRow: () => Promise.resolve(seasonRow({ isActive })),
    } as unknown as AdhaSeasonService,
    {
      isActive: (id: string) => Promise.resolve(id === 'v1'),
    } as unknown as VendorDirectory,
    {
      execute: () => Promise.resolve(products),
    } as unknown as ReadAdhaProductsUseCase,
    {
      availableDays: () => Promise.resolve([]),
    } as unknown as SchedulingService,
    new FixedClock(new Date(now)),
  );
}

// The fixture season opens 2027-04-25T21:00Z and takes bookings until 2027-05-15.
const OPEN = '2027-05-10T09:00:00.000Z';
const BEFORE = '2027-04-20T09:00:00.000Z';

describe('AdhaAvailabilityService.days', () => {
  it('offers the visible product’s cuts while the phase is open', async () => {
    const days = await service(OPEN).days('v1', 'p1');
    expect(days.phase).toBe('direct');
    expect(days.days[0].cuts.map((cut) => cut.cutId)).toEqual([CUT_A]);
  });

  it('answers NOT_FOUND for a product hidden by a closed phase, and no cuts without one', async () => {
    await expect(service(BEFORE).days('v1', 'p1')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    const days = await service(BEFORE).days('v1');
    expect(days.phase).toBe('closed');
    expect(days.days[0]).toMatchObject({ isAvailable: false, cuts: [] });
  });

  it('answers NOT_FOUND for an unpublished product, another vendor’s, an inactive vendor and an inactive season', async () => {
    await expect(
      service(OPEN, [{ ...PRODUCT, isVisible: false }]).days('v1', 'p1'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(service(OPEN).days('v1', 'p9')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(service(OPEN).days('v2')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(
      service(OPEN, [PRODUCT], false).days('v1'),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('answers no day for an active vendor with no visible Adha product (QA ADH-F6)', async () => {
    for (const products of [[], [{ ...PRODUCT, isVisible: false }]]) {
      const days = await service(OPEN, products).days('v1');
      expect(days).toMatchObject({ vendorId: 'v1', phase: 'direct', days: [] });
    }
  });
});
