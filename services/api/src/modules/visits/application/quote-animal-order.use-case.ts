import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { PaymentProviderService } from '@integrations/payments';
import {
  CHECKOUT_SETTINGS,
  CHECKOUT_WALLET,
  paymentMethodsFor,
  type CheckoutSettings,
  type CheckoutWallet,
  type PaymentMethodOption,
} from '@modules/checkout';
import {
  DAY_UNAVAILABLE_REASONS,
  SchedulingService,
} from '@modules/scheduling';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import { AnimalOrderPricer } from './animal-order-pricer';
import type { AnimalQuote } from './animal-quote.type';
import { customerAnimalIn } from './customer-animal-in';
import type { QuoteAnimalOrderCommand } from './quote-animal-order-command.type';

type DayReason = (typeof DAY_UNAVAILABLE_REASONS)[number];

/**
 * Prices an animal order without creating or holding anything (animals.md §4.3), only
 * while `deposit_paid`: the line, delivery, deposit and credit (`AnimalOrderPricer`),
 * whether the day can be taken now for one carcass (`isAvailable`, the checkout days'
 * `reason`), and the payment methods for the total by checkout's rules: cash on delivery
 * when allowed for a carcass order of that total (`paymentMethodsFor`), the online
 * methods while a provider is active, and the wallet while it is on (unavailable,
 * INSUFFICIENT_BALANCE, below the total).
 */
@Injectable()
export class QuoteAnimalOrderUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<ReservedAnimalRepository, 'findForUser'>,
    @Inject(AnimalOrderPricer)
    private readonly pricer: Pick<AnimalOrderPricer, 'price'>,
    @Inject(SchedulingService)
    private readonly scheduling: Pick<SchedulingService, 'assertDayAvailable'>,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'activeProvider'>,
    @Inject(CHECKOUT_SETTINGS)
    private readonly settings: Pick<CheckoutSettings, 'cod'>,
    @Inject(CHECKOUT_WALLET) private readonly wallet: CheckoutWallet,
  ) {}

  async execute(input: QuoteAnimalOrderCommand): Promise<AnimalQuote> {
    const animal = customerAnimalIn(
      await this.animals.findForUser(input.animalId, input.userId),
      input.userId,
      ['deposit_paid'],
    );
    const priced = await this.pricer.price(animal, input);
    const { total } = priced.pricing;
    const [reason, cod, balance] = await Promise.all([
      this.dayReason(animal.vendorId, input),
      this.settings.cod(),
      this.wallet.balanceOf(input.userId),
    ]);
    const online: PaymentMethodOption[] =
      this.providers.activeProvider === undefined
        ? []
        : [
            { method: 'mada', isAvailable: true, reason: null },
            { method: 'card', isAvailable: true, reason: null },
          ];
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
      agreedPrice: animal.agreedPrice,
      packaging: priced.packaging,
      pricing: priced.pricing,
      isAvailable: reason === null,
      reason,
      paymentMethods: {
        items: [
          ...paymentMethodsFor({ orderTypes: ['carcass'], total }, cod),
          ...online,
          ...wallet,
        ],
        walletBalance: balance ?? Money.zero(),
        total,
      },
    };
  }

  /** The day's refusal as the days list names it; null when it can be taken now. */
  private async dayReason(
    vendorId: string,
    input: QuoteAnimalOrderCommand,
  ): Promise<DayReason | null> {
    try {
      await this.scheduling.assertDayAvailable(
        {
          vendorId,
          method: input.fulfilment.method,
          orderTypes: ['carcass'],
          carcasses: 1,
        },
        input.fulfilment.date,
      );
      return null;
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      if (error.code === ErrorCode.DAY_FULL) return 'FULL';
      const reason = dayReasonOf(error.details);
      if (error.code === ErrorCode.DAY_NOT_AVAILABLE && reason !== null)
        return reason;
      throw error;
    }
  }
}

/** `details.reason` of a DAY_NOT_AVAILABLE, when it is one of the days' reasons. */
function dayReasonOf(details: unknown): DayReason | null {
  if (typeof details !== 'object' || details === null || !('reason' in details))
    return null;
  const { reason } = details;
  return DAY_UNAVAILABLE_REASONS.find((known) => known === reason) ?? null;
}
