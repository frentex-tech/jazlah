import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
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

/** The active vendors, newest first, for anyone (FR-CAT-02): suspended ones never appear. */
@Injectable()
export class ListPublicVendorsUseCase {
  constructor(
    @Inject(VENDOR_REPOSITORY) private readonly vendors: VendorRepository,
    @Inject(VENDOR_MEDIA) private readonly media: VendorMedia,
    @Inject(VENDOR_RATINGS) private readonly ratings: VendorRatings,
  ) {}

  async execute(page: PageRequest): Promise<Page<PublicVendorView>> {
    const found = await this.vendors.list({ status: 'active' }, page);
    return {
      items: await withRatings(
        this.ratings,
        await withImageUrls(this.media, found.items),
      ),
      nextCursor: found.nextCursor,
    };
  }
}
