import type { FeedSellerApplication } from '../domain/feed-seller-application.type';
import type { FeedSellerApplicationResponseDto } from './dto/feed-seller-application-response.dto';
import { toFeedTypeRefResponse } from './to-feed-type-ref-response';

/** A seller application as the customer sees it. */
export function toFeedSellerApplicationResponse(
  application: FeedSellerApplication,
): FeedSellerApplicationResponseDto {
  return {
    id: application.id,
    businessName: application.businessName,
    crNumber: application.crNumber,
    city: application.city,
    types: application.types.map(toFeedTypeRefResponse),
    documentMediaId: application.documentMediaId,
    notes: application.notes,
    status: application.status,
    rejectionReasonCode: application.rejectionReasonCode,
    rejectionNote: application.rejectionNote,
    createdAt: application.createdAt.toISOString(),
    decidedAt: application.decidedAt?.toISOString() ?? null,
  };
}
