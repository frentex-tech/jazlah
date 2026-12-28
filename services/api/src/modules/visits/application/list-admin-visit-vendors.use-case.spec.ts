import { InMemoryVisitVendors } from '../domain/fakes/in-memory-visit-vendors.fake';
import { ListAdminVisitVendorsUseCase } from './list-admin-visit-vendors.use-case';

describe('ListAdminVisitVendorsUseCase', () => {
  it('lists the platform first, then by Arabic name, narrowed by visitsEnabled', async () => {
    const vendors = new InMemoryVisitVendors();
    const profile = (
      id: string,
      ar: string,
      isPlatform: boolean,
      visitsEnabled: boolean,
    ) => ({
      config: {
        vendorId: id,
        visitsEnabled,
        visitFeeHalalas: 0,
        feeCreditAvailable: false,
        farm: null,
        active: true,
      },
      name: { ar, en: ar },
      logoUrl: null,
      coverImageUrl: null,
      city: null,
      isPlatform,
      ratingAverage: null,
      ratingCount: null,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
    });
    vendors.profiles = [
      profile('b', 'باء', false, true),
      profile('p', 'جزلة', true, false),
      profile('a', 'ألف', false, false),
    ];
    const list = new ListAdminVisitVendorsUseCase(vendors);
    const first = await list.execute(null, { cursor: null, limit: 2 });
    expect(first.items.map((item) => item.config.vendorId)).toEqual(['p', 'a']);
    const second = await list.execute(null, {
      cursor: first.nextCursor,
      limit: 2,
    });
    expect(second.items.map((item) => item.config.vendorId)).toEqual(['b']);
    expect(
      (await list.execute(true, { cursor: null, limit: 20 })).items.map(
        (item) => item.config.vendorId,
      ),
    ).toEqual(['b']);
  });
});
