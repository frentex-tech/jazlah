import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PaymentProviderService } from '@integrations/payments';
import {
  assertOrderingOpen,
  CHECKOUT_SETTINGS,
  CHECKOUT_WALLET,
  paymentMethodsFor,
  type CheckoutSettings,
  type CheckoutWallet,
} from '@modules/checkout';
import { CustomerProfilesService } from '@modules/customers';
import {
  assertWalletPartFits,
  CreateOrderUseCase,
  ExpireOrdersForDayUseCase,
  FindCustomerOrderUseCase,
  TakeOrderWalletPartUseCase,
  TransitionOrderUseCase,
  walletHeldOf,
  type NewOrder,
  type Order,
} from '@modules/orders';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import { CapacityService, SchedulingService } from '@modules/scheduling';
import { VendorDirectory } from '@modules/vendors';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { AnimalOrderPricer } from './animal-order-pricer';
import { customerAnimalIn } from './customer-animal-in';
import { ReleaseExpiredAnimalOrdersUseCase } from './release-expired-animal-orders.use-case';
import type { ScheduleAnimalCommand } from './schedule-animal-command.type';

const OPERATION = 'animal-schedule';

/**
 * Schedules the slaughter as a carcass order (animals.md §4.3, D6, D8), in one
 * transaction keyed by the customer and `Idempotency-Key` (the same key and body answer
 * the same order; another body is IDEMPOTENCY_KEY_REUSED; a refusal keeps nothing), the
 * way place-order makes a cart's order:
 *
 * - ORDERING_PAUSED; the customer's user row locked first (as place-order), then the
 *   animal's: NOT_FOUND (`details.resource = animal`) for another customer's,
 *   ANIMAL_STATUS_CONFLICT unless `deposit_paid`, so two keys make one `scheduled`.
 * - PROFILE_INCOMPLETE without a full name; the choices priced (`AnimalOrderPricer`);
 *   the day checked for one carcass (DAY_FULL, DAY_NOT_AVAILABLE) and that carcass
 *   taken (`CapacityService.reserve`, after the day's expired orders are let go).
 * - Payment as place-order: COD when allowed for a carcass order of the cash left,
 *   `mada`/`card` while a provider is active, `wallet` (whole total, confirmed at once)
 *   or a wallet part beside another method; no coupon, no points. With a total of 0
 *   nothing is paid or checked (the method only kept): the system confirms the order.
 * - The order (`CreateOrderUseCase`): one line, `carcass`, the animal's vendor, its
 *   deposit and credit; then the animal `scheduled` with it, and its history row.
 */
@Injectable()
export class ScheduleAnimalUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(CHECKOUT_SETTINGS) private readonly settings: CheckoutSettings,
    @Inject(CustomerProfilesService)
    private readonly profiles: Pick<
      CustomerProfilesService,
      'profileOf' | 'lockAccount'
    >,
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'findById' | 'lockForWrite' | 'save' | 'recordOrder'
    >,
    @Inject(AnimalOrderPricer)
    private readonly pricer: Pick<AnimalOrderPricer, 'price'>,
    @Inject(SchedulingService)
    private readonly scheduling: Pick<
      SchedulingService,
      'assertDayAvailable' | 'pickupTerms'
    >,
    @Inject(CapacityService)
    private readonly capacity: Pick<CapacityService, 'reserve'>,
    @Inject(ExpireOrdersForDayUseCase)
    private readonly expireOrders: Pick<ExpireOrdersForDayUseCase, 'execute'>,
    @Inject(VendorDirectory)
    private readonly vendors: Pick<
      VendorDirectory,
      'storeOf' | 'commissionBasisPointsOf'
    >,
    @Inject(CreateOrderUseCase)
    private readonly createOrder: Pick<CreateOrderUseCase, 'execute'>,
    @Inject(TransitionOrderUseCase)
    private readonly transitionOrder: Pick<TransitionOrderUseCase, 'execute'>,
    @Inject(FindCustomerOrderUseCase)
    private readonly findOrder: Pick<FindCustomerOrderUseCase, 'execute'>,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'activeProvider'>,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'create'>,
    @Inject(TakeOrderWalletPartUseCase)
    private readonly takeWallet: Pick<TakeOrderWalletPartUseCase, 'execute'>,
    @Inject(CHECKOUT_WALLET) private readonly wallet: CheckoutWallet,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ReleaseExpiredAnimalOrdersUseCase)
    private readonly release: Pick<
      ReleaseExpiredAnimalOrdersUseCase,
      'execute'
    >,
  ) {}

  async execute(command: ScheduleAnimalCommand): Promise<Order> {
    // An unpaid order past its window gives the animal back first (#1089), as the views do.
    const held = await this.animals.findById(command.animalId);
    if (held !== null) await this.release.execute([held]);
    const fingerprint = hashRequestBody({
      ...command,
      idempotencyKey: undefined,
    });
    const { orderId } = await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        `${command.userId}:${command.idempotencyKey}`,
        () => this.schedule(command),
        fingerprint,
      ),
    );
    return this.findOrder.execute(command.userId, orderId);
  }

  private async schedule(
    command: ScheduleAnimalCommand,
  ): Promise<{ orderId: string }> {
    const { userId, fulfilment, paymentMethod } = command;
    assertOrderingOpen(await this.settings.pause());
    // The user row before the animal's, as place-order locks it before the cart.
    const { phone } = await this.profiles.lockAccount(userId);
    const animal = customerAnimalIn(
      await this.animals.lockForWrite(command.animalId),
      userId,
      ['deposit_paid'],
    );
    const { fullName } = await this.profiles.profileOf(userId);
    if (fullName === null) throw new AppError(ErrorCode.PROFILE_INCOMPLETE);
    const priced = await this.pricer.price(animal, command);
    const { vendorId } = animal;
    const day = await this.scheduling.assertDayAvailable(
      {
        vendorId,
        method: fulfilment.method,
        orderTypes: ['carcass'],
        carcasses: 1,
      },
      fulfilment.date,
    );
    const total = priced.pricing.total;
    const toPay = total.isGreaterThan(Money.zero());
    const walletPart = Money.of(command.walletAmountHalalas);
    const autoConfirm = toPay
      ? await this.assertPaymentAllowed(command, walletPart, total)
      : false;
    const [store, commission] = await Promise.all([
      this.vendors.storeOf(vendorId),
      this.vendors.commissionBasisPointsOf(vendorId),
    ]);
    if (store === null || commission === null) {
      throw new AppError(ErrorCode.PRODUCT_UNAVAILABLE);
    }
    const pickupPoint =
      fulfilment.method === 'pickup'
        ? (await this.scheduling.pickupTerms(vendorId)).point
        : null;
    await this.expireOrders.execute(vendorId, fulfilment.date);
    await this.capacity.reserve({
      vendorId,
      date: fulfilment.date,
      carcasses: 1,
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
      orderType: 'carcass',
      lines: [priced.line],
      fulfilment: fulfilment.method,
      fulfilmentDate: fulfilment.date,
      // A pickup order stores no window (orders_fulfilment_check).
      window: fulfilment.method === 'delivery' ? day.window : null,
      adhaSlotId: null,
      savedAddressId:
        fulfilment.method === 'delivery' ? fulfilment.addressId : null,
      address: priced.address,
      pickupPoint,
      deliveryFee: priced.pricing.deliveryFee,
      discount: Money.zero(),
      pointsDiscount: Money.zero(),
      couponCode: null,
      paymentMethod,
      notes: command.notes,
      carcasses: 1,
      reservedAnimalId: animal.id,
      deposit: animal.deposit,
      visitFeeCredit: animal.visitFeeCredit,
    } satisfies NewOrder);
    if (toPay) await this.pay(order, command, walletPart, autoConfirm);
    // Nothing to pay: a paid order at once, as a wallet-paid one (animals.md §4.3).
    else
      await this.transitionOrder.execute(order.id, 'confirmed', {
        type: 'system',
        id: null,
      });
    await this.animals.save(
      ReservedAnimalStateMachine.schedule(animal, order.id, this.clock.now()),
    );
    await this.animals.recordOrder(animal.id, order.id);
    return { orderId: order.id };
  }

  /**
   * Place-order's method checks: FEATURE_DISABLED for a wallet part while the wallet is
   * off; `wallet` needs the wallet on and no part (VALIDATION_FAILED
   * `walletMethodTakesWholeTotal`); an online method needs an active provider; COD must be
   * offered for the cash left after the wallet part. PAYMENT_METHOD_NOT_AVAILABLE
   * (`details.method`) otherwise. Answers whether COD confirms at once.
   */
  private async assertPaymentAllowed(
    command: ScheduleAnimalCommand,
    walletPart: Money,
    total: Money,
  ): Promise<boolean> {
    const method = command.paymentMethod;
    const notAvailable = new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
      details: { method },
    });
    const walletOn = (await this.wallet.balanceOf(command.userId)) !== null;
    if (walletPart.halalas > 0 && !walletOn) {
      throw new AppError(ErrorCode.FEATURE_DISABLED, {
        details: { feature: 'wallet' },
      });
    }
    if (method === 'wallet') {
      if (!walletOn) throw notAvailable;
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
      return false;
    }
    if (method !== 'cod') {
      if (
        this.providers.activeProvider === undefined ||
        (method !== 'mada' && method !== 'card')
      )
        throw notAvailable;
      return false;
    }
    const cod = await this.settings.cod();
    const cash = walletPart.isGreaterThan(total)
      ? Money.zero()
      : total.subtract(walletPart);
    if (
      !paymentMethodsFor({ orderTypes: ['carcass'], total: cash }, cod).some(
        (option) => option.method === 'cod',
      )
    )
      throw notAvailable;
    return cod.autoConfirm;
  }

  /** Takes the wallet's share, opens the online payment of the rest, and confirms an order nothing is left to wait for. */
  private async pay(
    order: Order,
    command: ScheduleAnimalCommand,
    walletPart: Money,
    autoConfirm: boolean,
  ): Promise<void> {
    const method = command.paymentMethod;
    let placed = order;
    if (method === 'wallet') {
      placed = await this.takeWallet.execute(
        order,
        order.total,
        command.idempotencyKey,
      );
    } else if (walletPart.halalas > 0) {
      assertWalletPartFits(walletPart, order.total);
      placed = await this.takeWallet.execute(
        order,
        walletPart,
        command.idempotencyKey,
      );
    }
    const provider = this.providers.activeProvider;
    // Only mada/card pass `assertPaymentAllowed` online.
    if ((method === 'mada' || method === 'card') && provider !== undefined) {
      await this.payments.create(
        {
          orderId: order.id,
          provider,
          ...(command.channel === 'web' ? { webLocale: command.locale } : {}),
          method,
          amount: placed.total.subtract(walletHeldOf(placed)),
          createdAt: order.createdAt,
        },
        command.idempotencyKey,
      );
    }
    if (autoConfirm || method === 'wallet') {
      await this.transitionOrder.execute(order.id, 'confirmed', {
        type: 'system',
        id: null,
      });
    }
  }
}
