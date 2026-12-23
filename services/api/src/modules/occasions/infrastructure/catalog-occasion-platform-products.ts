import { Inject, Injectable } from '@nestjs/common';
import { ReadCatalogNamesUseCase } from '@modules/catalog';
import { PlatformVendorIdentity } from '@modules/vendors';
import type { OccasionPlatformProducts } from '../domain/ports/occasion-platform-products.port';

/** `OccasionPlatformProducts`: the catalog's owners of the products (`ReadCatalogNamesUseCase`) against the platform vendor. */
@Injectable()
export class CatalogOccasionPlatformProducts implements OccasionPlatformProducts {
  constructor(
    @Inject(PlatformVendorIdentity)
    private readonly platform: Pick<PlatformVendorIdentity, 'platformVendorId'>,
    @Inject(ReadCatalogNamesUseCase)
    private readonly catalog: Pick<ReadCatalogNamesUseCase, 'execute'>,
  ) {}

  async allPlatformProducts(productIds: readonly string[]): Promise<boolean> {
    const [platformId, products] = await Promise.all([
      this.platform.platformVendorId(),
      this.catalog.execute('product', productIds),
    ]);
    const owners = new Map(products.map((p) => [p.id, p.vendorId]));
    return (
      platformId !== null &&
      productIds.every((id) => owners.get(id) === platformId)
    );
  }
}
