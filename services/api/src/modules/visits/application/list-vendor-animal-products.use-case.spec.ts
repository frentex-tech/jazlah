import { ListVendorAnimalProductsUseCase } from './list-vendor-animal-products.use-case';
import { KIT, reservedAnimalsKit } from './reserved-animals-test-kit.fake';

describe('ListVendorAnimalProductsUseCase', () => {
  it('answers the vendor’s carcass products with their sizes, none for another vendor', async () => {
    const kit = reservedAnimalsKit();
    const useCase = new ListVendorAnimalProductsUseCase(kit.catalog);
    expect(
      (await useCase.execute(KIT.vendor)).map((p) => [
        p.id,
        p.sizes.map((s) => s.id),
      ]),
    ).toEqual([[KIT.product, [KIT.size]]]);
    expect(await useCase.execute(KIT.otherVendor)).toEqual([]);
  });
});
