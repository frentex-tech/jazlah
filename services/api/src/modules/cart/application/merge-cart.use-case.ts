import { Inject, Injectable } from '@nestjs/common';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertOrderingOpen } from '../domain/assert-ordering-open';
import type { LineChoice } from '../domain/line-choice.type';
import type { PricedCart } from '../domain/priced-cart.type';
import {
  CART_CATALOG,
  type CartCatalog,
} from '../domain/ports/cart-catalog.port';
import {
  CART_SETTINGS,
  type CartSettingsSource,
} from '../domain/ports/cart-settings.port';
import {
  CART_REPOSITORY,
  type CartRepository,
} from '../domain/ports/cart.repository.port';
import { CartPricer } from './cart-pricer';
import { MERGE_CART_OPERATION } from './merge-cart-operation.constants';
import type { MergeCartOutcome } from './merge-cart-outcome.type';

/**
 * Moves the guest cart into the account after sign-in (POST /v1/customer/cart/merge,
 * CRT-API-1). ORDERING_PAUSED first, as every cart change. Each guest line is priced
 * now by the catalog (the client's prices are never read); a line it refuses (any
 * refusal, OPTION_REQUIRED included) is skipped. The rest go through `Cart.merge`: the
 * first accepted line's store is the guest cart's, lines of another store are skipped;
 * an empty account cart or one of that store merges (the same choice sums, capped at
 * 99), another store's is replaced (`replacedPreviousCart`). `skippedCount` counts both
 * kinds of skipped lines.
 *
 * Once per customer and `mergeId`, under the cart row lock, in one transaction
 * (`IdempotencyRunner.runOnce`, key `<userId>:<mergeId>`): a repeat changes nothing and
 * answers the first `replacedPreviousCart` and `skippedCount` with the cart as it is now.
 * The pause is checked before the key, so a repeat while paused is ORDERING_PAUSED
 * (documented on the route: the app retries after resuming).
 */
@Injectable()
export class MergeCartUseCase {
  constructor(
    @Inject(CART_REPOSITORY) private readonly carts: CartRepository,
    @Inject(CART_CATALOG) private readonly catalog: CartCatalog,
    @Inject(CART_SETTINGS) private readonly settings: CartSettingsSource,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    private readonly pricer: CartPricer,
  ) {}

  async execute(
    userId: string,
    mergeId: string,
    items: readonly Readonly<{ choice: LineChoice; quantity: number }>[],
  ): Promise<MergeCartOutcome & { cart: PricedCart }> {
    assertOrderingOpen(await this.settings.current());
    const quotes = await this.catalog.quote(
      items.map((item) => ({ ...item.choice, quantity: item.quantity })),
    );
    const accepted = items.flatMap((item, i) => {
      const quote = quotes[i];
      if (
        quote === undefined ||
        quote.refusals.length > 0 ||
        quote.vendorId === null ||
        quote.display === null
      ) {
        return [];
      }
      return [
        {
          ...item,
          unitPrice: quote.unitPrice,
          vendorId: quote.vendorId,
          display: quote.display,
        },
      ];
    });
    const outcome = await this.transactions.run(() =>
      this.idempotency.runOnce<MergeCartOutcome>(
        MERGE_CART_OPERATION,
        `${userId}:${mergeId}`,
        async () => {
          const locked = await this.carts.lockForWrite(userId);
          const { replaced, leftOut } = locked.merge(accepted);
          await this.carts.save(locked);
          return {
            replacedPreviousCart: replaced,
            skippedCount: items.length - accepted.length + leftOut,
          };
        },
      ),
    );
    return {
      ...outcome,
      cart: await this.pricer.price(
        await this.carts.findByUser(userId),
        userId,
      ),
    };
  }
}
