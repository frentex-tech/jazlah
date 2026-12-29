import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { isVisitsOffered } from '../is-visits-offered';
import type { VisitVendors } from '../ports/visit-vendors.port';
import type { VisitVendorProfile } from '../visit-vendor-profile.type';

/** VisitVendors in memory, for unit tests: platform first, then Arabic name, then id; the cursor is the last vendor's id. */
export class InMemoryVisitVendors implements VisitVendors {
  profiles: VisitVendorProfile[] = [];

  listOffered(page: PageRequest): Promise<Page<VisitVendorProfile>> {
    return Promise.resolve(
      this.page(
        this.profiles.filter((profile) => isVisitsOffered(profile.config)),
        page,
      ),
    );
  }

  listAll(
    visitsEnabled: boolean | null,
    page: PageRequest,
  ): Promise<Page<VisitVendorProfile>> {
    return Promise.resolve(
      this.page(
        this.profiles.filter(
          (profile) =>
            visitsEnabled === null ||
            profile.config.visitsEnabled === visitsEnabled,
        ),
        page,
      ),
    );
  }

  private page(
    profiles: VisitVendorProfile[],
    page: PageRequest,
  ): Page<VisitVendorProfile> {
    const keyOf = (profile: VisitVendorProfile) =>
      `${profile.isPlatform ? 0 : 1}|${profile.name.ar}|${profile.config.vendorId}`;
    const sorted = [...profiles].sort((a, b) =>
      keyOf(a) < keyOf(b) ? -1 : keyOf(a) > keyOf(b) ? 1 : 0,
    );
    const last = sorted.find((row) => row.config.vendorId === page.cursor?.id);
    const after =
      last === undefined
        ? sorted
        : sorted.filter((row) => keyOf(row) > keyOf(last));
    const rows = after.slice(0, page.limit + 1).map((profile) => ({
      profile,
      id: profile.config.vendorId,
      createdAt: profile.createdAt,
    }));
    const result = toPage(rows, page.limit);
    return {
      items: result.items.map((row) => row.profile),
      nextCursor: result.nextCursor,
    };
  }
}
