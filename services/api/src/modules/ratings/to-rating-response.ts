import type { RatingResponseDto } from './dto/rating-response.dto';
import type { RatingRow } from './rating-row.type';

/** The customer's view of their rating. */
export function toRatingResponse(row: RatingRow): RatingResponseDto {
  return {
    id: row.id,
    orderId: row.orderId,
    orderStars: row.orderStars,
    vendorStars: row.vendorStars,
    deliveryStars: row.deliveryStars,
    comment: row.comment,
    createdAt: row.createdAt,
  };
}
