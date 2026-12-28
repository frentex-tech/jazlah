import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { PaymentProviderService } from '@integrations/payments';
import type { PricingService, LineQuote } from '@modules/catalog';
import type { CheckoutSettings } from '@modules/checkout';
import type { CustomerAddressesService } from '@modules/customers';
import type { CheckoutDay, SchedulingService } from '@modules/scheduling';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { AnimalOrderPricer } from './animal-order-pricer';
import type { QuoteAnimalOrderCommand } from './quote-animal-order-command.type';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

/** The customer's covered address the schedule kit knows (unit tests only). */
export const ADDRESS_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
export const DATE = '2027-01-04';

/** The §4.3 choices: delivery to the kit's address on `DATE`, vacuum packaging (unit tests only). */
export function choice(
  extra: Partial<QuoteAnimalOrderCommand> = {},
): QuoteAnimalOrderCommand {
  return {
    userId: KIT.customer,
    animalId: 'animal-1',
    fulfilment: { method: 'delivery', addressId: ADDRESS_ID, date: DATE },
    cuttingStyleId: 'cut-1',
    packaging: 'vacuum',
    exclusionItemIds: [],
    notes: null,
    ...extra,
  };
}

/**
 * The reserved-animals kit plus what the schedule screen reads (unit tests only): the
 * catalog's line quote (vacuum at 1,500, a cut, delivery or pickup), one covered address,
 * a delivery fee of 2,500, the day as `day` says, COD on, wallet balance `wallet`.
 */
export function animalScheduleKit() {
  const base = reservedAnimalsKit();
  const state = {
    refusals: [] as LineQuote['priced']['errors'],
    fulfilment: 'both' as 'both' | 'delivery' | 'pickup',
    covered: true,
    /** null: available; else the error the day check throws. */
    day: null as AppError | null,
    days: [] as CheckoutDay[],
    cod: {
      enabled: true,
      maxOrder: null,
      allowedOrderTypes: ['carcass'],
      autoConfirm: false,
    } as Awaited<ReturnType<CheckoutSettings['cod']>>,
    wallet: Money.of(12_000) as Money | null,
    dayRequests: [] as unknown[],
  };
  const catalog: Pick<PricingService, 'quoteLines'> = {
    quoteLines: (lines) =>
      Promise.resolve(
        lines.map((line): LineQuote => ({
          priced: {
            unitPrice: Money.of(1),
            lineTotal: Money.of(1),
            breakdown:
              line.packaging === 'vacuum'
                ? [
                    {
                      kind: 'packaging',
                      optionId: 'vacuum',
                      amount: Money.of(1_500),
                    },
                  ]
                : [],
            errors: state.refusals,
          },
          product: {
            id: line.productId,
            vendorId: KIT.vendor,
            categoryId: 'category-1',
            vendorName: { ar: 'مزرعة', en: 'Farm' },
            name: { ar: 'نعيمي', en: 'Naimi' },
            imageUrl: null,
            fulfilment: state.fulfilment,
            orderType: 'ready_meat',
            size: { id: line.sizeId, approxWeightGrams: 38_500, tag: null },
            cutting:
              line.cuttingStyleId === null
                ? null
                : {
                    id: line.cuttingStyleId,
                    name: { ar: 'مفطح', en: 'Mafatah' },
                  },
            exclusions: [],
            cook: null,
            dish: null,
          },
        })),
      ),
  };
  const addresses: Pick<CustomerAddressesService, 'get'> = {
    get: (userId, id) =>
      userId === KIT.customer && id === ADDRESS_ID
        ? Promise.resolve({
            id,
            label: 'Home',
            location: { latitude: 24.7, longitude: 46.7 },
            city: 'Riyadh',
            district: null,
            street: null,
            building: null,
            shortNationalAddress: null,
            driverInstructions: null,
            isDefault: true,
            isCovered: state.covered,
            isLocked: false,
            createdAt: KIT.now,
            updatedAt: KIT.now,
          })
        : Promise.reject(new AppError(ErrorCode.NOT_FOUND)),
  };
  const settings = {
    current: () => Promise.resolve({ deliveryFeeHalalas: 2_500 }),
  };
  const pickupPoint = {
    name: { ar: 'مزرعة', en: 'Farm' },
    address: null,
    location: null,
    phone: null,
    hours: null,
  };
  const scheduling: Pick<
    SchedulingService,
    'assertDayAvailable' | 'availableDays' | 'pickupTerms'
  > = {
    assertDayAvailable: (request, date) => {
      state.dayRequests.push(request);
      return state.day === null
        ? Promise.resolve({
            date,
            isAvailable: true,
            reason: null,
            window: { start: '16:00', end: '22:00' },
            label: null,
            hijriDay: null,
            slots: null,
          })
        : Promise.reject(state.day);
    },
    availableDays: (request) => {
      state.dayRequests.push(request);
      return Promise.resolve(state.days);
    },
    pickupTerms: () =>
      Promise.resolve({
        isOffered: true,
        window: { start: '10:00', end: '18:00' },
        point: pickupPoint,
      }),
  };
  return {
    ...base,
    state,
    catalog,
    addresses,
    scheduling,
    pricer: new AnimalOrderPricer(catalog, addresses, settings),
    checkoutSettings: <CheckoutSettings>{
      pause: () =>
        Promise.resolve({ isPaused: false, messageAr: null, messageEn: null }),
      cod: () => Promise.resolve(state.cod),
    },
    checkoutWallet: { balanceOf: () => Promise.resolve(state.wallet) },
    provider: { activeProvider: 'fake' } as {
      activeProvider: PaymentProviderService['activeProvider'];
    },
    /** A `deposit_paid` animal: agreed 210,000, deposit 50,000, credit 5,000 (the §4.3 example). */
    seedPaid: () =>
      seedAnimal(base.animals, (a) =>
        ReservedAnimalStateMachine.depositCaptured(
          { ...a, visitFeeCredit: Money.of(5_000) },
          'mada',
          KIT.now,
        ),
      ),
  };
}
