import type { AdminRatingResponseDto } from './dto/admin-rating-response.dto';
import type { RatingRow } from './rating-row.type';

/** The admin's view of a rating, comment included even when hidden. */
export function toAdminRatingResponse(row: RatingRow): AdminRatingResponseDto {
  return {
    id: row.id,
    orderId: row.orderId,
    orderNumber: row.orderNumber,
    vendorId: row.vendorId,
    customerId: row.userId,
    authorName: row.authorName,
    orderStars: row.orderStars,
    vendorStars: row.vendorStars,
    deliveryStars: row.deliveryStars,
    comment: row.comment,
    isHidden: row.isHidden,
    hiddenReason: row.hiddenReason,
    hiddenAt: row.hiddenAt,
    createdAt: row.createdAt,
  };
}
