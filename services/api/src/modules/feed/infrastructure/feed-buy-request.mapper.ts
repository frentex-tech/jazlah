import type { FeedBuyRequestFields } from '../domain/feed-buy-request-fields.type';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import type { FeedBuyRequestRow } from './feed-buy-request-row.type';

/** `feed_buy_requests` rows as buy requests, and buy-request fields as columns. */
export const FeedBuyRequestMapper = {
  toRequest(row: FeedBuyRequestRow): FeedBuyRequest {
    return {
      id: row.id,
      requesterId: row.requesterId,
      // A feed-banned requester's requests leave the board as a disabled one's do (moderation.md K-11).
      requesterActive:
        row.requester.disabledAt === null &&
        row.requester.deletedAt === null &&
        !row.requester.feedBanned,
      type: {
        id: row.type.id,
        code: row.type.code,
        name: { ar: row.type.nameAr, en: row.type.nameEn },
      },
      quantity: row.quantity,
      unit: row.unit,
      unitWeightKg: row.unitWeightKg,
      budgetHalalasPerUnit: row.budgetHalalasPerUnit,
      city: row.city,
      location:
        row.latitude === null || row.longitude === null
          ? null
          : { latitude: row.latitude, longitude: row.longitude },
      neededBy:
        row.neededBy === null ? null : row.neededBy.toISOString().slice(0, 10),
      notes: row.notes,
      status: row.status,
      expiresAt: row.expiresAt,
      responsesCount: row._count.responses,
      removedReasonCode: row.removedReasonCode,
      removedNote: row.removedNote,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  },

  toColumns(fields: FeedBuyRequestFields) {
    return {
      typeId: fields.typeId,
      quantity: fields.quantity,
      unit: fields.unit,
      unitWeightKg: fields.unitWeightKg,
      budgetHalalasPerUnit: fields.budgetHalalasPerUnit,
      city: fields.city,
      latitude: fields.location?.latitude ?? null,
      longitude: fields.location?.longitude ?? null,
      neededBy:
        fields.neededBy === null
          ? null
          : new Date(`${fields.neededBy}T00:00:00.000Z`),
      notes: fields.notes,
    };
  },
};
