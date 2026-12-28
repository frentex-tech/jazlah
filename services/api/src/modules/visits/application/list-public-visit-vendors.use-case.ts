import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  VISIT_VENDORS,
  type VisitVendors,
} from '../domain/ports/visit-vendors.port';
import type { VisitVendorProfile } from '../domain/visit-vendor-profile.type';

/** The vendors offering visits now, platform first, then by Arabic name (§5.1). */
@Injectable()
export class ListPublicVisitVendorsUseCase {
  constructor(
    @Inject(VISIT_VENDORS)
    private readonly vendors: Pick<VisitVendors, 'listOffered'>,
  ) {}

  execute(page: PageRequest): Promise<Page<VisitVendorProfile>> {
    return this.vendors.listOffered(page);
  }
}
