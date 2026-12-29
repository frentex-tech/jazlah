import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { PaymentProviderService } from '@integrations/payments';
import { ExpireOrderUseCase, FindCustomerOrderUseCase } from '@modules/orders';
import type { PaymentMethodOption } from '../domain/payment-method-option.type';
import { paymentMethodsFor } from '../domain/payment-methods-for';
import {
  CHECKOUT_CART_SOURCE,
  type CheckoutCartSource,
} from '../domain/ports/checkout-cart-source.port';
import {
  CHECKOUT_WALLET,
  type CheckoutWallet,
} from '../domain/ports/checkout-wallet.port';
import {
  CHECKOUT_SETTINGS,
  type CheckoutSettings,
} from '../domain/ports/checkout-settings.port';

/**
 * The payment methods for the customer's cart (GET
 * /v1/customer/checkout/payment-methods without `orderId`): cash on delivery when
 * allowed (`paymentMethodsFor`), the online methods, and while the wallet is on its
 * balance and `wallet` (unavailable, INSUFFICIENT_BALANCE, below the total); off, a
 * balance of 0 and no `wallet`. With `orderId` (paying again): the online methods and the
 * balance, for a part. An empty cart (a visit fee, an animal deposit, Sahm Al-Khair pay from
 * this list) gets the online methods, the wallet against 0 and a total of 0, never cash
 * (#1060). Reads only.
 */
@Injectable()
export class ListPaymentMethodsUseCase {
  constructor(
    @Inject(CHECKOUT_CART_SOURCE) private readonly carts: CheckoutCartSource,
    @Inject(CHECKOUT_SETTINGS) private readonly settings: CheckoutSettings,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'activeProvider'>,
    @Inject(FindCustomerOrderUseCase)
    private readonly orders: Pick<FindCustomerOrderUseCase, 'execute'>,
    @Inject(ExpireOrderUseCase)
    private readonly expiry: Pick<ExpireOrderUseCase, 'execute'>,
    @Inject(CHECKOUT_WALLET) private readonly wallet: CheckoutWallet,
  ) {}

  async execute(
    userId: string,
    orderId?: string,
  ): Promise<
    Readonly<{
      items: PaymentMethodOption[];
      walletBalance: Money;
      total: Money;
    }>
  > {
    const online: PaymentMethodOption[] =
      this.providers.activeProvider === undefined
        ? []
        : [
            { method: 'mada', isAvailable: true, reason: null },
            { method: 'card', isAvailable: true, reason: null },
          ];
    const balance = await this.wallet.balanceOf(userId);
    if (orderId !== undefined) {
      const saved = await this.orders.execute(userId, orderId);
      const order =
        saved.status === 'pending_payment'
          ? await this.expiry.execute(orderId)
          : saved;
      if (order?.status !== 'pending_payment')
        throw new AppError(ErrorCode.ORDER_NOT_PAYABLE);
      return {
        items: online,
        walletBalance: balance ?? Money.zero(),
        total: order.total,
      };
    }
    const cart = await this.carts.cartOf(userId);
    const empty = cart.vendorId === null;
    const total = empty ? Money.zero() : cart.total;
    const wallet: PaymentMethodOption[] =
      balance === null
        ? []
        : [
            balance.isLessThan(total)
              ? {
                  method: 'wallet',
                  isAvailable: false,
                  reason: 'INSUFFICIENT_BALANCE',
                }
              : { method: 'wallet', isAvailable: true, reason: null },
          ];
    return {
      items: [
        ...(empty ? [] : paymentMethodsFor(cart, await this.settings.cod())),
        ...online,
        ...wallet,
      ],
      walletBalance: balance ?? Money.zero(),
      total,
    };
  }
}
