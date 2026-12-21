import { Inject, Injectable } from '@nestjs/common';
import type { LocalizedText } from '@common/i18n/localized-text.type';
import {
  VENDOR_MEDIA,
  type VendorMedia,
} from '../domain/ports/vendor-media.port';
import {
  VENDOR_REPOSITORY,
  type VendorRepository,
} from '../domain/ports/vendor.repository.port';
import type { VendorCard } from './vendor-card.type';
import type { VendorPayoutFacts } from './vendor-payout-facts.type';
import type { VendorStore } from './vendor-store.type';

/**
 * What other modules may read about vendors (exported): the platform vendor's id and
 * vendor names, a store's pickup facts and logo. Reads only; a vendor changes through this module's own use cases.
 */
@Injectable()
export class VendorDirectory {
  constructor(
    @Inject(VENDOR_REPOSITORY) private readonly vendors: VendorRepository,
    @Inject(VENDOR_MEDIA)
    private readonly media: Pick<VendorMedia, 'publicUrls'>,
  ) {}

  /** The platform vendor's id, or null before `pnpm vendor:create-platform` has run. */
  async platformVendorId(): Promise<string | null> {
    return (await this.vendors.findPlatform())?.id ?? null;
  }

  /** Each vendor's name by id, whatever its status; unknown ids are left out. */
  async namesOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, LocalizedText>> {
    const unique = [...new Set(ids)];
    return new Map(
      (await this.vendors.findByIds(unique)).map((vendor) => [
        vendor.id,
        vendor.name,
      ]),
    );
  }

  /** Each vendor's name and logo file by id, whatever its status; unknown ids are left out (the stories feed). */
  async cardsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, VendorCard>> {
    const unique = [...new Set(ids)];
    return new Map(
      (await this.vendors.findByIds(unique)).map((vendor) => [
        vendor.id,
        { name: vendor.name, logoMediaId: vendor.logoMediaId },
      ]),
    );
  }

  /** The commission of a vendor now, in basis points; null for an unknown id. */
  async commissionBasisPointsOf(id: string): Promise<number | null> {
    return (await this.vendors.findById(id))?.commissionBasisPoints ?? null;
  }

  /** Each vendor's finance facts by id, whatever its status; unknown ids are left out (finance). */
  async payoutFactsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, VendorPayoutFacts>> {
    const unique = [...new Set(ids)];
    return new Map(
      (await this.vendors.findByIds(unique)).map((vendor) => [
        vendor.id,
        {
          id: vendor.id,
          name: vendor.name,
          suspended: vendor.status === 'suspended',
          isPlatform: vendor.isPlatform,
          commissionBasisPoints: vendor.commissionBasisPoints,
          ibanLast4: vendor.ibanLast4,
          accountHolderName: vendor.accountHolderName,
        },
      ]),
    );
  }

  /** Whether the vendor exists and is active (a store a customer can open). */
  async isActive(id: string): Promise<boolean> {
    return (await this.vendors.findActiveById(id)) !== null;
  }

  /**
   * The names of up to `limit` active vendors, newest first, narrowed by `q` as the admin
   * vendor list is (the CMS link picker).
   */
  async activeNames(
    q: string | null,
    limit: number,
  ): Promise<ReadonlyMap<string, LocalizedText>> {
    const page = await this.vendors.list(
      q === null ? { status: 'active' } : { status: 'active', q },
      { cursor: null, limit },
    );
    return new Map(page.items.map((vendor) => [vendor.id, vendor.name]));
  }

  /** The ids of the suspended vendors (finance holds their payouts). */
  suspendedIds(): Promise<string[]> {
    return this.vendors.suspendedIds();
  }

  /** The store a customer collects from, whatever its status; null for an unknown id. */
  async storeOf(id: string): Promise<VendorStore | null> {
    const vendor = await this.vendors.findById(id);
    if (vendor === null) {
      return null;
    }
    return {
      id: vendor.id,
      name: vendor.name,
      city: vendor.city,
      location: vendor.location,
      contactPhone: vendor.contactPhone,
      logoUrl:
        vendor.logoMediaId === null
          ? null
          : ((await this.media.publicUrls([vendor.logoMediaId])).get(
              vendor.logoMediaId,
            ) ?? null),
    };
  }
}
