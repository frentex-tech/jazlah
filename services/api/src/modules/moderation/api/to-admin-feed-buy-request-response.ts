import type { AdminFeedPostItem } from '../application/admin-feed-post-item.type';
import type { AdminFeedBuyRequest } from '../domain/admin-feed-buy-request.type';
import type { AdminFeedBuyRequestResponseDto } from './dto/admin-feed-buy-request-response.dto';

/** A buy request on the admin list (contract §5.3): no `removedBy`. */
export function toAdminFeedBuyRequestResponse(
  item: AdminFeedPostItem<AdminFeedBuyRequest>,
): AdminFeedBuyRequestResponseDto {
  const { post: r } = item;
  return {
    id: r.id,
    type: { id: r.type.id, code: r.type.code, name: { ...r.type.name } },
    quantity: r.quantity,
    unit: r.unit,
    unitWeightKg: r.unitWeightKg,
    budgetHalalasPerUnit: r.budgetHalalasPerUnit,
    city: r.city,
    neededBy: r.neededBy,
    notes: r.notes,
    status: r.status,
    expiresAt: r.expiresAt.toISOString(),
    responsesCount: r.responsesCount,
    owner: { ...r.owner },
    openReports: item.openReports,
    removedAt: r.removedAt?.toISOString() ?? null,
    removedReasonCode: r.removedReasonCode,
    removedNote: r.removedNote,
    createdAt: r.createdAt.toISOString(),
  };
}
