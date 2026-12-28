import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  ADDRESS_ID,
  animalScheduleKit,
  choice,
  DATE,
} from './animal-schedule-test-kit.fake';
import { QuoteAnimalOrderUseCase } from './quote-animal-order.use-case';
import { KIT, seedAnimal } from './reserved-animals-test-kit.fake';

function setup() {
  const kit = animalScheduleKit();
  return {
    kit,
    quote: new QuoteAnimalOrderUseCase(
      kit.animals,
      kit.pricer,
      kit.scheduling,
      kit.provider,
      kit.checkoutSettings,
      kit.checkoutWallet,
    ),
  };
}

async function codeOf(run: Promise<unknown>): Promise<string> {
  try {
    await run;
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return (error as AppError).code;
  }
  throw new Error('expected a refusal');
}

describe('QuoteAnimalOrderUseCase', () => {
  it('prices the §4.3 worked example and lists the methods for the total', async () => {
    const { kit, quote } = setup();
    const animal = await kit.seedPaid();
    const priced = await quote.execute(choice({ animalId: animal.id }));
    expect(priced.agreedPrice.halalas).toBe(210_000);
    expect(priced.packaging.halalas).toBe(1_500);
    expect(priced.pricing.deliveryFee.halalas).toBe(2_500);
    expect(priced.pricing.deposit.halalas).toBe(50_000);
    expect(priced.pricing.visitFeeCredit.halalas).toBe(5_000);
    expect(priced.pricing.total.halalas).toBe(159_000);
    expect(priced.pricing.vat.halalas).toBe(27_913);
    expect([priced.isAvailable, priced.reason]).toEqual([true, null]);
    expect(priced.paymentMethods.items).toEqual([
      { method: 'cod', isAvailable: true, reason: null },
      { method: 'mada', isAvailable: true, reason: null },
      { method: 'card', isAvailable: true, reason: null },
      { method: 'wallet', isAvailable: false, reason: 'INSUFFICIENT_BALANCE' },
    ]);
    expect(priced.paymentMethods.total.halalas).toBe(159_000);
    expect(priced.paymentMethods.walletBalance.halalas).toBe(12_000);
    expect(kit.state.dayRequests).toEqual([
      {
        vendorId: KIT.vendor,
        method: 'delivery',
        orderTypes: ['carcass'],
        carcasses: 1,
      },
    ]);
  });

  it('charges no delivery for pickup and no packaging without one', async () => {
    const { kit, quote } = setup();
    const animal = await kit.seedPaid();
    const priced = await quote.execute(
      choice({
        animalId: animal.id,
        packaging: null,
        fulfilment: { method: 'pickup', addressId: null, date: DATE },
      }),
    );
    expect(priced.pricing.total.halalas).toBe(155_000);
  });

  it('says a full or closed day is not available, with the days’ reason', async () => {
    const { kit, quote } = setup();
    const animal = await kit.seedPaid();
    kit.state.day = new AppError(ErrorCode.DAY_FULL);
    expect(await quote.execute(choice({ animalId: animal.id }))).toMatchObject({
      isAvailable: false,
      reason: 'FULL',
    });
    kit.state.day = new AppError(ErrorCode.DAY_NOT_AVAILABLE, {
      details: { reason: 'PAST_CUTOFF' },
    });
    expect(await quote.execute(choice({ animalId: animal.id }))).toMatchObject({
      isAvailable: false,
      reason: 'PAST_CUTOFF',
    });
  });

  it('leaves out COD when off and the wallet while it is off', async () => {
    const { kit, quote } = setup();
    const animal = await kit.seedPaid();
    kit.state.cod = { ...kit.state.cod, enabled: false };
    kit.state.wallet = null;
    const priced = await quote.execute(choice({ animalId: animal.id }));
    expect(priced.paymentMethods.items.map((item) => item.method)).toEqual([
      'mada',
      'card',
    ]);
  });

  it('is ANIMAL_STATUS_CONFLICT while reserved and NOT_FOUND for another customer’s', async () => {
    const { kit, quote } = setup();
    const reserved = await seedAnimal(kit.animals);
    expect(await codeOf(quote.execute(choice({ animalId: reserved.id })))).toBe(
      'ANIMAL_STATUS_CONFLICT',
    );
    const paid = await kit.seedPaid();
    expect(
      await codeOf(
        quote.execute(choice({ animalId: paid.id, userId: KIT.otherCustomer })),
      ),
    ).toBe('NOT_FOUND');
  });

  it('refuses the catalog’s first refusal, an unsupported method, another’s or an uncovered address', async () => {
    const { kit, quote } = setup();
    const animal = await kit.seedPaid();
    kit.state.refusals = ['OPTION_REQUIRED'];
    expect(await codeOf(quote.execute(choice({ animalId: animal.id })))).toBe(
      'OPTION_REQUIRED',
    );
    kit.state.refusals = ['INCOMPATIBLE_CUTTING_PACKAGING'];
    expect(await codeOf(quote.execute(choice({ animalId: animal.id })))).toBe(
      'INCOMPATIBLE_CUTTING_PACKAGING',
    );
    kit.state.refusals = [];
    kit.state.fulfilment = 'pickup';
    expect(await codeOf(quote.execute(choice({ animalId: animal.id })))).toBe(
      'FULFILMENT_NOT_SUPPORTED',
    );
    kit.state.fulfilment = 'both';
    expect(
      await codeOf(
        quote.execute(
          choice({
            animalId: animal.id,
            fulfilment: {
              method: 'delivery',
              addressId: 'f0f0f0f0-0000-4000-8000-000000000000',
              date: DATE,
            },
          }),
        ),
      ),
    ).toBe('NOT_FOUND');
    kit.state.covered = false;
    expect(
      await codeOf(
        quote.execute(
          choice({
            animalId: animal.id,
            fulfilment: {
              method: 'delivery',
              addressId: ADDRESS_ID,
              date: DATE,
            },
          }),
        ),
      ),
    ).toBe('ADDRESS_NOT_COVERED');
  });
});
