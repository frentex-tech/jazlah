import { InMemoryVisitVendors } from '../domain/fakes/in-memory-visit-vendors.fake';
import { ListPublicVisitVendorsUseCase } from './list-public-visit-vendors.use-case';

it('lists only the vendors offering visits now', async () => {
  const vendors = new InMemoryVisitVendors();
  const farm = {
    latitude: 24.7,
    longitude: 46.6,
    address: null,
    instructions: null,
  };
  const profile = (id: string, config: object) => ({
    config: {
      vendorId: id,
      visitsEnabled: true,
      visitFeeHalalas: 0,
      feeCreditAvailable: false,
      farm,
      active: true,
      ...config,
    },
    name: { ar: id, en: id },
    logoUrl: null,
    coverImageUrl: null,
    city: null,
    isPlatform: false,
    ratingAverage: null,
    ratingCount: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
  });
  vendors.profiles = [
    profile('a', {}),
    profile('b', { farm: null }),
    profile('c', { active: false }),
    profile('d', { visitsEnabled: false }),
  ];
  const page = await new ListPublicVisitVendorsUseCase(vendors).execute({
    cursor: null,
    limit: 20,
  });
  expect(page.items.map((item) => item.config.vendorId)).toEqual(['a']);
});
