import { Inject, Injectable } from '@nestjs/common';
import {
  VENDOR_RATINGS,
  type VendorRatings,
} from '../domain/ports/vendor-ratings.port';

/**
 * Counts a new rating (RAT-API-1) on the rated store: its store stars join the store's
 * average. Called by the ratings module inside the rating's transaction, once per rating.
 */
@Injectable()
export class AddVendorRatingUseCase {
  constructor(
    @Inject(VENDOR_RATINGS) private readonly ratings: VendorRatings,
  ) {}

  execute(vendorId: string, stars: number): Promise<void> {
    return this.ratings.add(vendorId, stars);
  }
}
