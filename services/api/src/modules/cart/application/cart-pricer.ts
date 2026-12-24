import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { Money } from '@common/money/money';
import { Cart } from '../domain/cart.entity';
import type { CartSettings } from '../domain/cart-settings.type';
import { COUPON_REFUSAL_CODES } from '../domain/coupon-refusal-codes.constants';
import type { LineQuote } from '../domain/line-quote.type';
import { priceCart } from '../domain/price-cart';
import type { PricedCart } from '../domain/priced-cart.type';
import type { PricedFulfilment } from '../domain/priced-fulfilment.type';
import { withCoupon } from '../domain/with-coupon';
import {
  CART_COUPONS,
  type CartCoupons,
} from '../domain/ports/cart-coupons.port';
import {
  CART_REPOSITORY,
  type CartRepository,
} from '../domain/ports/cart.repository.port';
import {
  CART_CATALOG,
  type CartCatalog,
} from '../domain/ports/cart-catalog.port';
import {
  CART_SCHEDULING,
  type CartScheduling,
} from '../domain/ports/cart-scheduling.port';
import {
  CART_SETTINGS,
  type CartSettingsSource,
} from '../domain/ports/cart-settings.port';

/**
 * Prices a cart as every cart answer shows it: today's quote of each line from the
 * catalog, the minimum order from the settings (`priceCart`), and the fulfilment once
 * chosen: delivery adds the delivery fee and shows the delivery window; pickup shows
 * where to collect (the scheduling engine's pickup point); an Adha cart shows its slot
 * and the slot's window (#131). Then the coupon saved on the
 * cart, checked by the coupon engine (`withCoupon`): one that stopped applying is
 * dropped from the cart (one conditional update) and its refusal kept as
 * `couponRefusal`, for placing an order to throw.
 */
@Injectable()
export class CartPricer {
  constructor(
    @Inject(CART_CATALOG) private readonly catalog: CartCatalog,
    @Inject(CART_SETTINGS) private readonly settings: CartSettingsSource,
    @Inject(CART_SCHEDULING) private readonly scheduling: CartScheduling,
    @Inject(CART_COUPONS) private readonly coupons: CartCoupons,
    @Inject(CART_REPOSITORY) private readonly carts: CartRepository,
  ) {}

  async price(cart: Cart | null, userId: string): Promise<PricedCart> {
    const current = cart ?? Cart.empty(userId);
    const [quotes, settings] = await Promise.all([
      this.catalog.quote(
        current.lines.map((line) => ({
          ...line.choice,
          quantity: line.quantity,
        })),
      ),
      this.settings.current(),
    ]);
    const fulfilment = await this.fulfilmentOf(current, settings);
    const priced = priceCart(current, quotes, {
      minOrder: settings.minOrder,
      deliveryFee:
        fulfilment?.method === 'delivery' ? settings.deliveryFee : Money.zero(),
      fulfilment,
    });
    return this.withSavedCoupon(current, quotes, priced);
  }

  private async withSavedCoupon(
    cart: Cart,
    quotes: readonly LineQuote[],
    priced: PricedCart,
  ): Promise<PricedCart> {
    const code = cart.couponCode;
    if (code === null || priced.vendorId === null) {
      return priced;
    }
    try {
      const coupon = await this.coupons.validate(
        {
          code,
          vendorId: priced.vendorId,
          subtotal: priced.subtotal,
          lines: priced.lines
            .map((line, index) => ({ line, quote: quotes[index] }))
            .filter(({ line }) => line.isAvailable)
            .map(({ line, quote }) => ({
              categoryId: quote?.categoryId ?? null,
              total: line.total,
            })),
        },
        cart.userId,
      );
      return withCoupon(priced, coupon);
    } catch (error) {
      if (
        !(error instanceof AppError) ||
        !COUPON_REFUSAL_CODES.includes(error.code)
      ) {
        throw error;
      }
      if (cart.id !== null) {
        await this.carts.dropCoupon(cart.userId, code);
      }
      return { ...priced, couponRefusal: error };
    }
  }

  private async fulfilmentOf(
    cart: Cart,
    settings: CartSettings,
  ): Promise<PricedFulfilment | null> {
    const chosen = cart.fulfilment;
    if (chosen === null || cart.vendorId === null) {
      return null;
    }
    // An Adha cart's window is its slot's, for pickup too (#131).
    const slot =
      chosen.slotId === null
        ? null
        : await this.scheduling.adhaSlot(chosen.slotId);
    const slotWindow =
      slot === null ? null : { start: slot.start, end: slot.end };
    if (chosen.method === 'delivery') {
      return {
        ...chosen,
        window: chosen.slotId === null ? settings.deliveryWindow : slotWindow,
        pickupPoint: null,
        slot,
      };
    }
    return {
      ...chosen,
      window: slotWindow,
      pickupPoint: await this.scheduling.pickupPoint(cart.vendorId),
      slot,
    };
  }
}
