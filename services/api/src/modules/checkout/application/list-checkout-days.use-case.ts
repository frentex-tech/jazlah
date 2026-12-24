import { Inject, Injectable, Optional } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CustomerAddressesService } from '@modules/customers';
import { assertMethodSupported } from '../domain/assert-method-supported';
import { assertOrderingOpen } from '../domain/assert-ordering-open';
import type { CheckoutDay } from '../domain/checkout-day.type';
import {
  CHECKOUT_CART_SOURCE,
  type CheckoutCartSource,
} from '../domain/ports/checkout-cart-source.port';
import {
  CHECKOUT_KITCHENS,
  type CheckoutKitchens,
} from '../domain/ports/checkout-kitchens.port';
import {
  CHECKOUT_SCHEDULING,
  type CheckoutScheduling,
} from '../domain/ports/checkout-scheduling.port';
import {
  CHECKOUT_SETTINGS,
  type CheckoutSettings,
} from '../domain/ports/checkout-settings.port';

/**
 * The days the customer's cart can be fulfilled on by `method` (GET
 * /v1/customer/checkout/days). Refused: ORDERING_PAUSED; CART_EMPTY;
 * FULFILMENT_NOT_SUPPORTED. An Adha cart gets the season days (#131), none while one of
 * its lines is hidden. Reads only. A cooking cart's open day is FULL when no kitchen
 * fits it that day (contract kitchens.md §5.5), for `deliveryAddressId` when sent (the
 * address the app has chosen before any day, #866), else the cart's saved one (its zone,
 * as place-order weighs it). An address that is not the customer's own answers like an
 * unknown one. ASSUMPTION: without one (none chosen yet, or deleted) the zone is not
 * weighed; place-order then refuses (FULFILMENT_REQUIRED, DAY_FULL).
 */
@Injectable()
export class ListCheckoutDaysUseCase {
  constructor(
    @Inject(CHECKOUT_CART_SOURCE) private readonly carts: CheckoutCartSource,
    @Inject(CHECKOUT_SCHEDULING)
    private readonly scheduling: CheckoutScheduling,
    @Inject(CHECKOUT_SETTINGS) private readonly settings: CheckoutSettings,
    @Inject(CustomerAddressesService)
    private readonly addresses: Pick<CustomerAddressesService, 'get'>,
    @Optional()
    @Inject(CHECKOUT_KITCHENS)
    private readonly kitchens?: CheckoutKitchens,
  ) {}

  async execute(
    userId: string,
    method: 'delivery' | 'pickup',
    deliveryAddressId?: string,
  ): Promise<CheckoutDay[]> {
    assertOrderingOpen(await this.settings.pause());
    const cart = await this.carts.cartOf(userId);
    // Contract §1: an Adha line the public no longer sees (flag or season off: no
    // fulfilment) makes no days, not FULFILMENT_NOT_SUPPORTED.
    if (
      cart.orderTypes.includes('adha') &&
      cart.lineFulfilments.includes(null)
    ) {
      return [];
    }
    const vendorId = assertMethodSupported(cart, method);
    const days = await this.scheduling.availableDays({
      vendorId,
      method,
      orderTypes: cart.orderTypes,
      lines: cart.lines,
    });
    if (this.kitchens === undefined || cart.cookedDishes.length === 0)
      return days;
    const open = await this.kitchens.daysWithKitchen({
      dishes: cart.cookedDishes,
      point:
        method === 'delivery'
          ? await this.pointOf(
              userId,
              deliveryAddressId ?? cart.deliveryAddressId,
            )
          : null,
      dates: days.filter((day) => day.isAvailable).map((day) => day.date),
    });
    return days.map((day) =>
      !day.isAvailable || open.has(day.date)
        ? day
        : { ...day, isAvailable: false, reason: 'FULL' },
    );
  }

  /** The chosen address's point; null without one, once it was deleted, or not the customer's own. */
  private async pointOf(userId: string, addressId: string | null) {
    if (addressId === null) return null;
    try {
      return (await this.addresses.get(userId, addressId)).location;
    } catch (error) {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND)
        return null;
      throw error;
    }
  }
}
