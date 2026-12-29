import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { VisitVendorProfile } from '../visit-vendor-profile.type';

/**
 * The vendors as the visit lists show them: the platform vendor first, then by Arabic
 * name, then id (visits.md §5.1, §5.4).
 */
export interface VisitVendors {
  /** The vendors offering visits now (active, `visitsEnabled`, a farm). */
  listOffered(page: PageRequest): Promise<Page<VisitVendorProfile>>;
  /** Every vendor, narrowed by `visitsEnabled` when it is not null. */
  listAll(
    visitsEnabled: boolean | null,
    page: PageRequest,
  ): Promise<Page<VisitVendorProfile>>;
}

export const VISIT_VENDORS = Symbol('VISIT_VENDORS');
