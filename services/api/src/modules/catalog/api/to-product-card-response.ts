import type { ProductCard } from '../application/product-card.type';
import type { ProductCardResponseDto } from './dto/product-card-response.dto';
import { toProductDishResponse } from './to-product-dish-response';

export function toProductCardResponse(
  card: ProductCard,
): ProductCardResponseDto {
  const { summary } = card;
  return {
    id: summary.id,
    vendor: { id: summary.vendorId, name: card.vendorName },
    name: summary.name,
    categoryId: summary.categoryId,
    meatTypeId: summary.meatTypeId,
    status: summary.status,
    isAvailable: summary.isAvailable,
    minPriceHalalas: summary.minPrice?.halalas ?? null,
    coverUrl: card.coverUrl,
    createdAt: summary.createdAt,
    ratingAvg: card.rating?.avg ?? null,
    ratingCount: card.rating?.count ?? null,
    pointsToEarn: card.pointsToEarn,
    minPriceWeightGrams: summary.minPriceWeightGrams,
    ...toProductDishResponse(summary),
    servesPeople: summary.dish?.servesPeople ?? null,
    cookReadyDate: card.cookReadiness?.date ?? null,
    readyInMinutes: card.cookReadiness?.readyInMinutes ?? null,
  };
}
