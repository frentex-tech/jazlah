import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { MediaService } from '@modules/media';
import type { VisitBookingParties } from '../domain/ports/visit-booking-parties.port';
import type { VisitBookingCustomerBrief } from '../domain/visit-booking-customer-brief.type';
import type { VisitBookingVendorBrief } from '../domain/visit-booking-vendor-brief.type';

/** `VisitBookingParties` on the vendors (with their logos' public URLs) and the customers' accounts. */
@Injectable()
export class PrismaVisitBookingParties implements VisitBookingParties {
  constructor(
    private readonly db: DbContext,
    private readonly media: MediaService,
  ) {}

  async vendorsOf(
    vendorIds: readonly string[],
  ): Promise<ReadonlyMap<string, VisitBookingVendorBrief>> {
    if (vendorIds.length === 0) return new Map();
    const rows = await this.db.client.vendor
      .findMany({
        where: { id: { in: [...new Set(vendorIds)] } },
        select: {
          id: true,
          nameAr: true,
          nameEn: true,
          logoMediaId: true,
          isPlatform: true,
          contactPhone: true,
          farmLatitude: true,
          farmLongitude: true,
          farmAddress: true,
          farmInstructionsAr: true,
          farmInstructionsEn: true,
        },
      })
      .catch(mapPrismaError);
    const logos = await this.media.getPublicUrls(
      rows.flatMap((row) =>
        row.logoMediaId === null ? [] : [row.logoMediaId],
      ),
    );
    return new Map(
      rows.map((row) => [
        row.id,
        {
          id: row.id,
          name: { ar: row.nameAr, en: row.nameEn },
          logoUrl:
            row.logoMediaId === null
              ? null
              : (logos.get(row.logoMediaId) ?? null),
          isPlatform: row.isPlatform,
          contactPhone: row.contactPhone,
          farm:
            row.farmLatitude === null || row.farmLongitude === null
              ? null
              : {
                  latitude: row.farmLatitude,
                  longitude: row.farmLongitude,
                  address: row.farmAddress,
                  // Null when both sides are; otherwise either side may be null (visits.md §3.2).
                  instructions:
                    row.farmInstructionsAr === null &&
                    row.farmInstructionsEn === null
                      ? null
                      : {
                          ar: row.farmInstructionsAr,
                          en: row.farmInstructionsEn,
                        },
                },
        },
      ]),
    );
  }

  async customersOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, VisitBookingCustomerBrief>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.db.client.user
      .findMany({
        where: { id: { in: [...new Set(userIds)] } },
        select: {
          id: true,
          phone: true,
          customerProfile: { select: { fullName: true } },
        },
      })
      .catch(mapPrismaError);
    return new Map(
      rows.map((row) => [
        row.id,
        {
          id: row.id,
          name: row.customerProfile?.fullName ?? null,
          phone: row.phone,
        },
      ]),
    );
  }
}
