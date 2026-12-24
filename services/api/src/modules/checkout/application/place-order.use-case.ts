import { Inject, Injectable, Optional } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { PaymentProviderService } from '@integrations/payments';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { ClearCartUseCase, LockCartForCheckoutUseCase } from '@modules/cart';
import {
  CustomerAddressesService,
  CustomerProfilesService,
} from '@modules/customers';
import {
  CreateOrderUseCase,
  ExpireOrdersForDayUseCase,
  FindCustomerOrderUseCase,
  TakeOrderWalletPartUseCase,
  TransitionOrderUseCase,
  assertWalletPartFits,
  orderTypeOf,
  walletHeldOf,
  type NewOrder,
  type Order,
  type OrderAddressSnapshot,
  type OrderPickupSnapshot,
} from '@modules/orders';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  adhaDemandOf,
  CapacityService,
  SchedulingService,
} from '@modules/scheduling';
import { VendorDirectory } from '@modules/vendors';
import { assertLinesOrderable } from '../domain/assert-lines-orderable';
import { assertMethodSupported } from '../domain/assert-method-supported';
import { assertMinimumReached } from '../domain/assert-minimum-reached';
import { assertOrderingOpen } from '../domain/assert-ordering-open';
import type { CheckoutCart } from '../domain/checkout-cart.type';
import { paymentMethodsFor } from '../domain/payment-methods-for';
import {
  CHECKOUT_KITCHENS,
  type CheckoutKitchens,
} from '../domain/ports/checkout-kitchens.port';
import type { PlaceOrderRequest } from '../domain/place-order-request.type';
import {
  CHECKOUT_COUPONS,
  type CheckoutCoupons,
} from '../domain/ports/checkout-coupons.port';
import {
  CHECKOUT_WALLET,
  type CheckoutWallet,
} from '../domain/ports/checkout-wallet.port';
import {
  CHECKOUT_POINTS,
  type CheckoutPoints,
} from '../domain/ports/checkout-points.port';
import {
  CHECKOUT_SETTINGS,
  type CheckoutSettings,
} from '../domain/ports/checkout-settings.port';
import { PLACE_ORDER_OPERATION } from './place-order-operation.constants';
import type { PlacedOrderOutcome } from './placed-order-outcome.type';
import { toCheckoutCart } from './to-checkout-cart';
import { toOrderLine } from './to-order-line';

/**
 * Turns the customer's cart into an order (POST /v1/customer/orders, ORD-API-1),
 * in one transaction keyed by `Idempotency-Key`:
 *
 * - **The key.** Kept per customer with a hash of the request body
 *   (`IdempotencyRunner.runOnce`). The same key and body answer the first order again,
 *   whatever the cart is now; the same key with another body is IDEMPOTENCY_KEY_REUSED;
 *   two requests at once with one key make one order. A refusal keeps nothing.
 * - **The locks, in this order:** the user row of the customer first (UNAUTHORIZED for
 *   a deleted account, ACCOUNT_DISABLED for a disabled one, for pickup as for delivery;
 *   account deletion takes the same lock first), then the cart row.
 * - **The cart.** ORDERING_PAUSED; the cart read again under its lock
 *   (`LockCartForCheckoutUseCase`), so two placements of one cart happen one after the
 *   other; CART_EMPTY for an empty cart.
 * - **The customer.** PROFILE_INCOMPLETE without a full name.
 * - **The lines**, priced again on the server by the catalog, never by the client: lines
 *   no longer orderable (unpublished, off, a store not active, an incompatible cutting
 *   and packaging) are ITEM_UNAVAILABLE and lines whose price moved since the customer
 *   accepted it are PRICE_CHANGED, both with `details.lineIds` (nothing is charged at a
 *   price the customer did not see); then MIN_ORDER_NOT_MET.
 * - **Fulfilment.** FULFILMENT_REQUIRED (none chosen, or the address is gone),
 *   FULFILMENT_NOT_SUPPORTED, ADDRESS_NOT_COVERED, then the day through the scheduling
 *   engine, as the days route does (DAY_NOT_AVAILABLE, DAY_FULL; a cooking cart's day
 *   also needs a kitchen that fits it for the address, DAY_FULL), and its capacity
 *   taken by `CapacityService.reserve` (an atomic conditional update: of two orders for
 *   the last place, one wins). An Adha cart (#131, adha contract §4.4) is checked on its
 *   slot instead (ADHA_SLOT_REQUIRED, ADHA_CUT_NOT_ALLOWED, ADHA_COOKING_NOT_ALLOWED,
 *   DAY_NOT_AVAILABLE `NOT_SEASON_DAY`, DAY_FULL) and reserves its carcasses (the
 *   Adha quantities) in the slot, never on the day; the order keeps the slot and its
 *   window, for pickup too.
 * - **Payment.** Cash on delivery when the cart may use it (`paymentMethodsFor`), an
 *   online method when a provider is active, or `wallet` while the wallet is on;
 *   otherwise PAYMENT_METHOD_NOT_AVAILABLE (`details.method`). The wallet pays the
 *   whole total (`wallet`, the order confirmed at once) or a part beside another method
 *   (`walletAmountHalalas`, less than the total: VALIDATION_FAILED `lessThanTotal`),
 *   taken in this transaction (FEATURE_DISABLED while the wallet is off; `TakeOrderWalletPartUseCase`: WALLET_INSUFFICIENT beyond
 *   the balance, with balance 0 while the wallet is off); the online payment is the rest.
 * - **The coupon** (CRT-API-3), checked when the cart was priced under its lock: one
 *   that stopped applying is its refusal (COUPON_*), after the minimum order. Its
 *   discount enters the order, and the order's use is recorded under the coupon's row
 *   lock (`CheckoutCoupons.redeem`), so of two orders taking a coupon's last use one is
 *   COUPON_LIMIT_REACHED and is rolled back.
 * - **Loyalty points** (`pointsToRedeem`, LOY-API-1), after the coupon: priced under the
 *   customer's points lock, taken after the cart lock (`CheckoutPoints.price`:
 *   FEATURE_DISABLED, POINTS_REDEMPTION_OUT_OF_RANGE, POINTS_INSUFFICIENT), they enter
 *   the order as `pointsDiscount` (never on the delivery fee) and are recorded in the
 *   points ledger against it in this transaction. Jazlah bears them, as a platform
 *   coupon. The order's total, and so its payment and the COD cap, is what is left.
 * - **The order** is made by `CreateOrderUseCase` with snapshots of everything. When
 *   COD is configured for auto-confirmation, `TransitionOrderUseCase` moves it from
 *   `new` to `confirmed` as the system in this same transaction. The cart is emptied,
 *   and both order events are delivered after the commit.
 */
@Injectable()
export class PlaceOrderUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(CHECKOUT_SETTINGS) private readonly settings: CheckoutSettings,
    @Inject(LockCartForCheckoutUseCase)
    private readonly carts: Pick<LockCartForCheckoutUseCase, 'execute'>,
    @Inject(ClearCartUseCase)
    private readonly clearCart: Pick<ClearCartUseCase, 'execute'>,
    @Inject(CustomerProfilesService)
    private readonly profiles: Pick<
      CustomerProfilesService,
      'profileOf' | 'lockAccount'
    >,
    @Inject(CustomerAddressesService)
    private readonly addresses: Pick<CustomerAddressesService, 'get'>,
    @Inject(VendorDirectory)
    private readonly vendors: Pick<
      VendorDirectory,
      'storeOf' | 'commissionBasisPointsOf'
    >,
    @Inject(SchedulingService)
    private readonly scheduling: Pick<
      SchedulingService,
      'assertDayAvailable' | 'pickupTerms'
    >,
    @Inject(CapacityService)
    private readonly capacity: Pick<CapacityService, 'reserve'>,
    @Inject(CreateOrderUseCase)
    private readonly createOrder: Pick<CreateOrderUseCase, 'execute'>,
    @Inject(TransitionOrderUseCase)
    private readonly transitionOrder: Pick<TransitionOrderUseCase, 'execute'>,
    @Inject(FindCustomerOrderUseCase)
    private readonly findOrder: Pick<FindCustomerOrderUseCase, 'execute'>,
    @Inject(CHECKOUT_COUPONS) private readonly coupons: CheckoutCoupons,
    @Inject(CHECKOUT_POINTS) private readonly points: CheckoutPoints,
    @Inject(ExpireOrdersForDayUseCase)
    private readonly expireOrders: Pick<ExpireOrdersForDayUseCase, 'execute'>,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'activeProvider'>,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'create'>,
    @Inject(TakeOrderWalletPartUseCase)
    private readonly takeWallet: Pick<TakeOrderWalletPartUseCase, 'execute'>,
    @Inject(CHECKOUT_WALLET) private readonly wallet: CheckoutWallet,
    @Optional()
    @Inject(CHECKOUT_KITCHENS)
    private readonly kitchens?: CheckoutKitchens,
  ) {}

  async execute(
    userId: string,
    idempotencyKey: string,
    request: PlaceOrderRequest,
  ): Promise<Order> {
    const bodyHash = hashRequestBody(request);
    const outcome = await this.transactions.run(async () => {
      const stored = await this.idempotency.runOnce<PlacedOrderOutcome>(
        PLACE_ORDER_OPERATION,
        `${userId}:${idempotencyKey}`,
        () => this.place(userId, idempotencyKey, request, bodyHash),
      );
      if (stored.bodyHash !== bodyHash) {
        throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED);
      }
      return stored;
    });
    return this.findOrder.execute(userId, outcome.orderId);
  }

  private async place(
    userId: string,
    idempotencyKey: string,
    request: PlaceOrderRequest,
    bodyHash: string,
  ): Promise<PlacedOrderOutcome> {
    assertOrderingOpen(await this.settings.pause());
    // The user row before the cart row: account deletion locks the user, then deletes
    // the cart under it, so the other order could deadlock.
    const { phone } = await this.profiles.lockAccount(userId);
    const cart = await this.carts.execute(userId);
    if (cart.vendorId === null || cart.lines.length === 0) {
      throw new AppError(ErrorCode.CART_EMPTY);
    }
    const { fullName } = await this.profiles.profileOf(userId);
    if (fullName === null) {
      throw new AppError(ErrorCode.PROFILE_INCOMPLETE);
    }
    assertLinesOrderable(cart.issues);
    assertMinimumReached(cart.minOrder, cart.minOrderRemaining);
    if (cart.couponRefusal !== null) {
      throw cart.couponRefusal;
    }
    const { fulfilment } = cart;
    if (fulfilment === null) {
      throw new AppError(ErrorCode.FULFILMENT_REQUIRED);
    }
    const checkoutCart = toCheckoutCart(cart);
    const vendorId = assertMethodSupported(checkoutCart, fulfilment.method);
    const address =
      fulfilment.method === 'delivery'
        ? await this.addressOf(userId, fulfilment.addressId)
        : null;
    const adha = cart.orderTypes.includes('adha')
      ? adhaDemandOf(checkoutCart.lines)
      : null;
    const day = await this.scheduling.assertDayAvailable(
      {
        vendorId,
        method: fulfilment.method,
        orderTypes: cart.orderTypes,
        ...(adha === null ? {} : { adha }),
      },
      fulfilment.date,
      fulfilment.slotId,
    );
    await this.assertKitchenFits(checkoutCart, address, fulfilment.date);
    const { paymentMethod } = request;
    const provider = this.providers.activeProvider;
    const walletPart = Money.of(request.walletAmountHalalas ?? 0);
    // A wallet part while the wallet is off is the feature being off, not a balance of 0 (QA-8).
    if (
      walletPart.halalas > 0 &&
      (await this.wallet.balanceOf(userId)) === null
    ) {
      throw new AppError(ErrorCode.FEATURE_DISABLED, {
        details: { feature: 'wallet' },
      });
    }
    if (paymentMethod === 'wallet') {
      if ((await this.wallet.balanceOf(userId)) === null) {
        throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
          details: { method: paymentMethod },
        });
      }
      if (walletPart.halalas > 0) {
        throw new AppError(ErrorCode.VALIDATION_FAILED, {
          details: [
            {
              field: 'walletAmountHalalas',
              constraints: ['walletMethodTakesWholeTotal'],
            },
          ],
        });
      }
    } else if (
      paymentMethod !== 'cod' &&
      (provider === undefined ||
        (paymentMethod !== 'mada' && paymentMethod !== 'card'))
    ) {
      throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
        details: { method: paymentMethod },
      });
    }
    const pointsToRedeem = request.pointsToRedeem ?? 0;
    const pointsDiscount =
      pointsToRedeem > 0
        ? await this.points.price(
            userId,
            pointsToRedeem,
            cart.subtotal.subtract(cart.discount),
          )
        : Money.zero();
    // The COD cap is on the cash collected at the door: the total after the points and
    // the wallet part (a part as large as that is refused later, lessThanTotal).
    const afterPoints = checkoutCart.total.subtract(pointsDiscount);
    const autoConfirm = await this.assertPaymentAllowed(
      {
        ...checkoutCart,
        total: walletPart.isGreaterThan(afterPoints)
          ? Money.zero()
          : afterPoints.subtract(walletPart),
      },
      request,
    );
    const [store, commission] = await Promise.all([
      this.vendors.storeOf(vendorId),
      this.vendors.commissionBasisPointsOf(vendorId),
    ]);
    if (store === null || commission === null) {
      throw new AppError(ErrorCode.ITEM_UNAVAILABLE, {
        details: { lineIds: cart.lines.map((line) => line.id) },
      });
    }
    const pickupPoint: OrderPickupSnapshot | null =
      fulfilment.method === 'pickup'
        ? (await this.scheduling.pickupTerms(vendorId)).point
        : null;
    // ASSUMPTION (DECISIONS.md, "Every cart order is ready_meat in Sprint 3"): no
    // carcasses are counted on ordinary days; an Adha cart's are its Adha quantities.
    const carcasses = adha?.carcasses ?? 0;
    const adhaSlotId = adha === null ? null : fulfilment.slotId;
    await this.expireOrders.execute(vendorId, fulfilment.date);
    await this.capacity.reserve({
      vendorId,
      date: fulfilment.date,
      carcasses,
      ...(adhaSlotId === null ? {} : { adhaSlotId }),
    });
    const order = await this.createOrder.execute({
      userId,
      customer: { name: fullName, phone },
      vendorId,
      vendor: {
        name: store.name,
        phone: store.contactPhone,
        location: store.location,
        city: store.city,
        logoUrl: store.logoUrl,
      },
      commissionBasisPoints: commission,
      orderType: orderTypeOf(cart.orderTypes),
      lines: cart.lines.map(toOrderLine),
      fulfilment: fulfilment.method,
      fulfilmentDate: fulfilment.date,
      // A pickup order stores no window (orders_fulfilment_check); an Adha one reads its slot's (orderWindowOf).
      window: fulfilment.method === 'delivery' ? day.window : null,
      adhaSlotId,
      savedAddressId:
        fulfilment.method === 'delivery' ? fulfilment.addressId : null,
      address,
      pickupPoint,
      deliveryFee: cart.deliveryFee,
      discount: cart.discount,
      pointsDiscount,
      couponCode: cart.coupon?.code ?? null,
      paymentMethod,
      notes: request.notes ?? null,
      carcasses,
    } satisfies NewOrder);
    if (cart.coupon !== null) {
      await this.coupons.redeem({
        code: cart.coupon.code,
        userId,
        orderId: order.id,
        discount: cart.coupon.discount,
        termsAt: cart.coupon.termsAt,
      });
    }
    if (pointsToRedeem > 0) {
      await this.points.redeem(userId, order.id, pointsToRedeem);
    }
    let placed = order;
    if (paymentMethod === 'wallet') {
      placed = await this.takeWallet.execute(
        order,
        order.total,
        idempotencyKey,
      );
    } else if (walletPart.halalas > 0) {
      assertWalletPartFits(walletPart, order.total);
      placed = await this.takeWallet.execute(order, walletPart, idempotencyKey);
    }
    if (
      paymentMethod !== 'cod' &&
      paymentMethod !== 'wallet' &&
      provider !== undefined
    ) {
      await this.payments.create(
        {
          orderId: order.id,
          provider,
          ...(request.channel === 'web'
            ? { webLocale: request.locale ?? 'ar' }
            : {}),
          method: paymentMethod,
          amount: placed.total.subtract(walletHeldOf(placed)),
          createdAt: order.createdAt,
        },
        idempotencyKey,
      );
    }
    // Paid in full from the wallet: nothing left to wait for.
    if (autoConfirm || paymentMethod === 'wallet') {
      await this.transitionOrder.execute(order.id, 'confirmed', {
        type: 'system',
        id: null,
      });
    }
    await this.clearCart.execute(userId);
    return { orderId: order.id, bodyHash };
  }

  /** The delivery address as it is now; FULFILMENT_REQUIRED when it was deleted, ADDRESS_NOT_COVERED outside every active zone. */
  private async addressOf(
    userId: string,
    addressId: string | null,
  ): Promise<OrderAddressSnapshot> {
    if (addressId === null) {
      throw new AppError(ErrorCode.FULFILMENT_REQUIRED);
    }
    let address;
    try {
      address = await this.addresses.get(userId, addressId);
    } catch (error) {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND) {
        throw new AppError(ErrorCode.FULFILMENT_REQUIRED, { cause: error });
      }
      throw error;
    }
    if (!address.isCovered) {
      throw new AppError(ErrorCode.ADDRESS_NOT_COVERED);
    }
    return {
      label: address.label,
      location: address.location,
      city: address.city,
      district: address.district,
      street: address.street,
      building: address.building,
      shortNationalAddress: address.shortNationalAddress,
      driverInstructions: address.driverInstructions,
    };
  }

  /** A cooking cart's day needs a kitchen that fits it (contract kitchens.md §5.5): DAY_FULL. */
  private async assertKitchenFits(
    cart: CheckoutCart,
    address: OrderAddressSnapshot | null,
    date: string,
  ): Promise<void> {
    if (this.kitchens === undefined || cart.cookedDishes.length === 0) return;
    const open = await this.kitchens.daysWithKitchen({
      dishes: cart.cookedDishes,
      point: address?.location ?? null,
      dates: [date],
    });
    if (!open.has(date)) throw new AppError(ErrorCode.DAY_FULL);
  }

  private async assertPaymentAllowed(
    cart: CheckoutCart,
    request: PlaceOrderRequest,
  ): Promise<boolean> {
    if (request.paymentMethod !== 'cod') return false;
    const codRules = await this.settings.cod();
    const offered = paymentMethodsFor(cart, codRules);
    if (!offered.some((option) => option.method === 'cod')) {
      throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
        details: { method: 'cod' },
      });
    }
    return codRules.autoConfirm;
  }
}
