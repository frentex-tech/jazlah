import { Inject, Injectable } from '@nestjs/common';
import {
  PRODUCT_RATINGS,
  type ProductRatings,
} from '../domain/ports/product-ratings.port';

/**
 * Counts a new rating (RAT-API-1) on each product of the rated order: its order stars
 * join each product's average. Called by the ratings module inside the rating's
 * transaction, once per rating; a product listed twice counts once.
 */
@Injectable()
export class AddProductRatingUseCase {
  constructor(
    @Inject(PRODUCT_RATINGS) private readonly ratings: ProductRatings,
  ) {}

  execute(productIds: readonly string[], stars: number): Promise<void> {
    return this.ratings.add([...new Set(productIds)], stars);
  }
}
