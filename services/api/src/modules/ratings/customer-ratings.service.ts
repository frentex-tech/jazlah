import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { AddProductRatingUseCase } from '@modules/catalog';
import { AwardBonusPointsUseCase } from '@modules/loyalty';
import { FindCustomerOrderUseCase } from '@modules/orders';
import { AddVendorRatingUseCase } from '@modules/vendors';
import type { CreateRatingDto } from './dto/create-rating.dto';
import type { RatingResponseDto } from './dto/rating-response.dto';
import { toRatingResponse } from './to-rating-response';

const RECEIVED = ['delivered', 'collected'];

/**
 * A customer's ratings (RAT-API-1): one per order they received (delivered or
 * collected), with the order's products kept for their averages, and the `rating`
 * loyalty bonus once per rating. The store's and each product's rating counters (shown on
 * cards and the store header) grow in the same transaction; hiding a comment keeps its stars. A second rating of the order, also a racing one, is
 * RATING_ALREADY_EXISTS.
 */
@Injectable()
export class CustomerRatingsService {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly orders: FindCustomerOrderUseCase,
    private readonly bonus: AwardBonusPointsUseCase,
    private readonly productRatings: AddProductRatingUseCase,
    private readonly vendorRatings: AddVendorRatingUseCase,
  ) {}

  /** NOT_FOUND for an order that is not the customer's. */
  create(
    userId: string,
    orderId: string,
    body: CreateRatingDto,
  ): Promise<RatingResponseDto> {
    return this.transactions.run(async () => {
      const order = await this.orders.execute(userId, orderId);
      if (!RECEIVED.includes(order.status)) {
        throw new AppError(ErrorCode.RATING_ORDER_NOT_RECEIVED, {
          details: { status: order.status },
        });
      }
      // ON CONFLICT DO NOTHING: a racing second rating must not end the transaction.
      const { count } = await this.db.client.rating
        .createMany({
          data: [
            {
              orderId,
              userId,
              vendorId: order.vendorId,
              orderNumber: order.number,
              authorName: order.customer.name.trim().split(/\s+/)[0] ?? '',
              orderStars: body.orderStars,
              vendorStars: body.vendorStars,
              deliveryStars:
                order.fulfilment === 'pickup'
                  ? null
                  : (body.deliveryStars ?? null),
              comment: body.comment ?? null,
            },
          ],
          skipDuplicates: true,
        })
        .catch(mapPrismaError);
      if (count === 0) throw new AppError(ErrorCode.RATING_ALREADY_EXISTS);
      const rating = await this.db.client.rating
        .findUnique({ where: { orderId } })
        .catch(mapPrismaError);
      if (rating === null) throw new AppError(ErrorCode.INTERNAL_ERROR);
      const productIds = [
        ...new Set(order.items.map((item) => item.productId)),
      ];
      await this.db.client.ratingProduct
        .createMany({
          data: productIds.map((productId) => ({
            ratingId: rating.id,
            productId,
          })),
          skipDuplicates: true,
        })
        .catch(mapPrismaError);
      await this.vendorRatings.execute(order.vendorId, body.vendorStars);
      await this.productRatings.execute(productIds, body.orderStars);
      await this.bonus.execute(userId, 'rating', rating.id);
      return toRatingResponse(rating);
    });
  }

  /** The customer's rating of the order; NOT_FOUND for none, or another customer's order. */
  async get(userId: string, orderId: string): Promise<RatingResponseDto> {
    await this.orders.execute(userId, orderId);
    const rating = await this.db.client.rating
      .findUnique({ where: { orderId } })
      .catch(mapPrismaError);
    if (rating === null) throw new AppError(ErrorCode.NOT_FOUND);
    return toRatingResponse(rating);
  }
}
