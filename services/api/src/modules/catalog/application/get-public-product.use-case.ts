import { Inject, Injectable, Optional } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  CATALOG_MEDIA,
  type CatalogMedia,
} from '../domain/ports/catalog-media.port';
import {
  CATALOG_VENDORS,
  type CatalogVendors,
} from '../domain/ports/catalog-vendors.port';
import {
  CUTTING_PACKAGING_INCOMPATIBILITY_REPOSITORY,
  type CuttingPackagingIncompatibilityRepository,
} from '../domain/ports/cutting-packaging-incompatibility.repository.port';
import {
  PRODUCT_POINTS,
  type ProductPoints,
} from '../domain/ports/product-points.port';
import {
  PRODUCT_RATINGS,
  type ProductRatings,
} from '../domain/ports/product-ratings.port';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../domain/ports/product.repository.port';
import { cheapestOrderPrice } from '../domain/cheapest-order-price';
import {
  COOK_SCHEDULE,
  type CookSchedule,
} from '../domain/ports/cook-schedule.port';
import { readCookReadiness } from './read-cook-readiness';
import type { PublicProductView } from './public-product-view.type';

/**
 * One product for anyone (FR-PRD-01 to 05, 07), with its options and the cutting and
 * packaging pairs a customer may not choose together (the rules among what it offers).
 * NOT_FOUND unless it is published, of an active vendor and in an active category: a
 * hidden product is answered exactly like a missing one. An unavailable product is
 * shown, marked so. `pointsToEarn` is what its cheapest order earns: the lowest size
 * price plus the cheapest required cutting (LOY-API-1, QA6 H-1). Cooking (KIT-API-1)
 * as `findPublic` offers it (offeredCooking); a product that can be cooked says when it
 * can arrive (`cookReadiness`).
 */
@Injectable()
export class GetPublicProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(CATALOG_MEDIA) private readonly media: CatalogMedia,
    @Inject(CATALOG_VENDORS) private readonly vendors: CatalogVendors,
    @Inject(CUTTING_PACKAGING_INCOMPATIBILITY_REPOSITORY)
    private readonly rules: CuttingPackagingIncompatibilityRepository,
    @Inject(PRODUCT_RATINGS) private readonly ratings: ProductRatings,
    @Inject(PRODUCT_POINTS) private readonly points: ProductPoints,
    @Inject(CLOCK) private readonly clock: Clock,
    @Optional()
    @Inject(COOK_SCHEDULE)
    private readonly schedule: CookSchedule | null = null,
  ) {}

  async execute(productId: string): Promise<PublicProductView> {
    const product = await this.products.findPublic(productId);
    if (product === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    const price = cheapestOrderPrice(
      product.minPrice,
      product.cuttings.map((cutting) => cutting.extraPrice),
    );
    const cooks =
      product.orderType === 'cooked' || product.cookOptions.length > 0;
    const [imageUrls, names, rules, stars, points, cookReadiness] =
      await Promise.all([
        this.media.publicUrls(product.imageMediaIds),
        this.vendors.namesOf([product.vendorId]),
        this.rules.findForCuttingStyles(
          product.cuttings.map((cutting) => cutting.cuttingStyleId),
        ),
        this.ratings.shownOf([product.id]),
        price === null ? null : this.points.execute([price]),
        cooks ? readCookReadiness(this.schedule, this.clock) : null,
      ]);
    const packagings = new Set(
      product.packagings.map((option) => option.packaging),
    );
    return {
      product,
      imageUrls,
      vendorName: names.get(product.vendorId) ?? null,
      rating:
        stars === null
          ? null
          : (stars.get(product.id) ?? { avg: null, count: 0 }),
      pointsToEarn: points?.[0] ?? null,
      cookReadiness,
      incompatiblePairs: rules
        .filter((rule) => packagings.has(rule.packaging))
        .map((rule) => ({
          cuttingStyleId: rule.cuttingStyleId,
          packaging: rule.packaging,
        })),
    };
  }
}
