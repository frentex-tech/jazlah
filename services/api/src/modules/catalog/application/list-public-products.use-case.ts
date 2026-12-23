import { Inject, Injectable, Optional } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  CATALOG_MEDIA,
  type CatalogMedia,
} from '../domain/ports/catalog-media.port';
import {
  CATALOG_VENDORS,
  type CatalogVendors,
} from '../domain/ports/catalog-vendors.port';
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
import {
  COOK_SCHEDULE,
  type CookSchedule,
} from '../domain/ports/cook-schedule.port';
import type { PublicProductFilter } from '../domain/public-product-filter.type';
import { readCookReadiness } from './read-cook-readiness';
import type { ProductCard } from './product-card.type';
import { toProductCards } from './to-product-cards';

/**
 * The public product list (FR-CAT-03), for anyone: published, available products of
 * active vendors in active categories, newest first, filtered by category, vendor, meat
 * type, lowest price and a text in the name, each with its vendor's name and cover
 * image, and the points its cheapest order earns (LOY-API-1). KIT-API-1: also by order
 * type and dish; `cooked` products only while the `kitchens` flag is on; a card that can
 * be cooked (a `cooked` product, or an offered cook option) says when it can arrive.
 */
@Injectable()
export class ListPublicProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(CATALOG_MEDIA) private readonly media: CatalogMedia,
    @Inject(CATALOG_VENDORS) private readonly vendors: CatalogVendors,
    @Inject(PRODUCT_RATINGS) private readonly ratings: ProductRatings,
    @Inject(PRODUCT_POINTS) private readonly points: ProductPoints,
    @Inject(CLOCK) private readonly clock: Clock,
    @Optional()
    @Inject(COOK_SCHEDULE)
    private readonly schedule: CookSchedule | null = null,
  ) {}

  async execute(
    filter: PublicProductFilter,
    page: PageRequest,
  ): Promise<Page<ProductCard>> {
    const cards = await toProductCards(
      await this.products.listPublic(filter, page),
      this.media,
      this.vendors,
      this.ratings,
      this.points,
    );
    const cooking = cards.items.filter(({ summary }) => offersCooking(summary));
    const readiness =
      cooking.length === 0
        ? null
        : await readCookReadiness(this.schedule, this.clock);
    return {
      items: cards.items.map((card) => ({
        ...card,
        cookReadiness: offersCooking(card.summary) ? readiness : null,
      })),
      nextCursor: cards.nextCursor,
    };
  }
}

/** A `cooked` product, or one with an offered cook option (the list only keeps those). */
function offersCooking(summary: ProductCard['summary']): boolean {
  return summary.orderType === 'cooked' || summary.cookOptionDishIds.length > 0;
}
