import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  VISIT_VENDORS,
  type VisitVendors,
} from '../domain/ports/visit-vendors.port';
import type { VisitVendorProfile } from '../domain/visit-vendor-profile.type';

/** Every vendor with its visit fields, platform first, then by Arabic name; `visitsEnabled` narrows it (§5.4). */
@Injectable()
export class ListAdminVisitVendorsUseCase {
  constructor(
    @Inject(VISIT_VENDORS)
    private readonly vendors: Pick<VisitVendors, 'listAll'>,
  ) {}

  execute(
    visitsEnabled: boolean | null,
    page: PageRequest,
  ): Promise<Page<VisitVendorProfile>> {
    return this.vendors.listAll(visitsEnabled, page);
  }
}
