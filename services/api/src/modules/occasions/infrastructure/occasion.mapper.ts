import { Money } from '@common/money/money';
import type {
  OccasionSettings as SettingsRow,
  OccasionType as TypeRow,
} from '@infra/database/generated/prisma/client';
import type { OccasionRequest } from '../domain/occasion-request.type';
import { OCCASION_TIMELINE_TIE_RANKS } from '../domain/occasion-timeline-tie-ranks.constants';
import type { OccasionSettings } from '../domain/occasion-settings.type';
import type { OccasionType } from '../domain/occasion-type.type';
import type { OccasionRequestRow } from './occasion-request-row.type';
import { OCCASION_ACTOR_TYPE_SCHEMA } from './occasion-actor-type.schema';
import { OCCASION_ADDRESS_SNAPSHOT_SCHEMA } from './occasion-address-snapshot.schema';
import { OCCASION_ARRIVAL_WINDOWS_SCHEMA } from './occasion-arrival-windows.schema';
import { OCCASION_FULFILMENT_SCHEMA } from './occasion-fulfilment.schema';
import { OCCASION_LINE_NAMES_SCHEMA } from './occasion-line-names.schema';
import { OCCASION_TIMELINE_KIND_SCHEMA } from './occasion-timeline-kind.schema';

/** Rows of the occasion tables as domain values, and back for the dates. */
export class OccasionMapper {
  /** A DATE column arrives as UTC midnight of that day. */
  static toCalendarDate(value: Date): string {
    return value.toISOString().slice(0, 10);
  }

  static fromCalendarDate(date: string): Date {
    return new Date(`${date}T00:00:00.000Z`);
  }

  static toRequest(row: OccasionRequestRow): OccasionRequest {
    return {
      id: row.id,
      number: row.number,
      userId: row.userId,
      type: {
        id: row.type.id,
        code: row.type.code,
        name: { ar: row.type.nameAr, en: row.type.nameEn },
      },
      status: row.status,
      hostName: row.hostName,
      guestCount: row.guestCount,
      eventDate: OccasionMapper.toCalendarDate(row.eventDate),
      window: { start: row.windowStart, end: row.windowEnd },
      fulfilment: OCCASION_FULFILMENT_SCHEMA.parse(row.fulfilment),
      address:
        row.addressSnapshot === null
          ? null
          : OCCASION_ADDRESS_SNAPSHOT_SCHEMA.parse(row.addressSnapshot),
      savedAddressId: row.savedAddressId,
      locationNote: row.locationNote,
      notes: row.notes,
      lines: row.lines.map((line) => ({
        id: line.id,
        position: line.position,
        productId: line.productId,
        sizeId: line.sizeId,
        quantity: line.quantity,
        cuttingStyleId: line.cuttingStyleId,
        packaging: line.packaging,
        exclusionItemIds: line.exclusionItemIds,
        cookDishId: line.cookDishId,
        estimateUnit: Money.of(line.estimateUnitHalalas),
        unit: Money.of(line.unitHalalas),
        cookExtraPerUnit: Money.of(line.cookExtraHalalas),
        names: OCCASION_LINE_NAMES_SCHEMA.parse(line.snapshot),
      })),
      estimate: Money.of(Number(row.estimateHalalas)),
      quoted:
        row.quotedHalalas === null ? null : Money.of(Number(row.quotedHalalas)),
      carcassUnit:
        row.carcassUnitHalalas === null
          ? null
          : Money.of(row.carcassUnitHalalas),
      services: Money.of(row.servicesHalalas),
      delivery: Money.of(row.deliveryHalalas),
      quoteNote: row.quoteNote,
      quotedAt: row.quotedAt,
      quotedById: row.quotedById,
      quoteExpiresAt: row.quoteExpiresAt,
      depositPct: row.depositPct,
      reviewReason: row.reviewReason,
      changeRequestNote: row.changeRequestNote,
      orderId: row.orderId,
      balanceMethod: row.balanceMethod,
      balanceDueAt: row.balanceDueAt,
      depositPaidAt: row.depositPaidAt,
      balanceOverdueAt: row.balanceOverdueAt,
      cancelledBy: row.cancelledBy,
      cancelReason: row.cancelReason,
      // On one instant, the lifecycle order (OCCASION_TIMELINE_TIE_RANKS).
      events: row.events
        .map((event) => ({
          id: event.id,
          kind: OCCASION_TIMELINE_KIND_SCHEMA.parse(event.kind),
          actorType: OCCASION_ACTOR_TYPE_SCHEMA.parse(event.actorType),
          actorId: event.actorId,
          note: event.note,
          createdAt: event.createdAt,
        }))
        .sort(
          (a, b) =>
            a.createdAt.getTime() - b.createdAt.getTime() ||
            OCCASION_TIMELINE_TIE_RANKS[a.kind] -
              OCCASION_TIMELINE_TIE_RANKS[b.kind],
        ),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  static toSettings(row: SettingsRow): OccasionSettings {
    return {
      depositPct: row.depositPct,
      reviewThresholdCarcasses: row.reviewThresholdCarcasses,
      reviewThresholdHalalas: Number(row.reviewThresholdHalalas),
      balanceDueDaysBefore: row.balanceDueDaysBefore,
      quoteValidityHours: row.quoteValidityHours,
      carcassesPerDay: row.carcassesPerDay,
      arrivalWindows: OCCASION_ARRIVAL_WINDOWS_SCHEMA.parse(row.arrivalWindows),
      productIds: row.productIds,
    };
  }

  static toType(row: TypeRow): OccasionType {
    return {
      id: row.id,
      code: row.code,
      name: { ar: row.nameAr, en: row.nameEn },
      description: { ar: row.descriptionAr, en: row.descriptionEn },
      imageUrl: row.imageUrl,
      sortOrder: row.sortOrder,
    };
  }
}
