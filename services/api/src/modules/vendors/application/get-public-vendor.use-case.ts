import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  VENDOR_MEDIA,
  type VendorMedia,
} from '../domain/ports/vendor-media.port';
import {
  VENDOR_REPOSITORY,
  type VendorRepository,
} from '../domain/ports/vendor.repository.port';
import {
  VENDOR_RATINGS,
  type VendorRatings,
} from '../domain/ports/vendor-ratings.port';
import type { PublicVendorView } from './public-vendor-view.type';
import { withRatings } from './with-ratings';
import { withImageUrls } from './with-image-urls';

/**
 * One active vendor's page, for anyone (FR-CAT-02). A suspended vendor is answered
 * exactly like an unknown id: NOT_FOUND.
 */
@Injectable()
export class GetPublicVendorUseCase {
  constructor(
    @Inject(VENDOR_REPOSITORY) private readonly vendors: VendorRepository,
    @Inject(VENDOR_MEDIA) private readonly media: VendorMedia,
    @Inject(VENDOR_RATINGS) private readonly ratings: VendorRatings,
  ) {}

  async execute(vendorId: string): Promise<PublicVendorView> {
    const vendor = await this.vendors.findActiveById(vendorId);
    const [found] =
      vendor === null ? [] : await withImageUrls(this.media, [vendor]);
    if (found === undefined) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    const [view] = await withRatings(this.ratings, [found]);
    return view;
  }
}
