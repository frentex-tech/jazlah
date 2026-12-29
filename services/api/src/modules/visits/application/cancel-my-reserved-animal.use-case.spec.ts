import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { CancelMyReservedAnimalUseCase } from './cancel-my-reserved-animal.use-case';
import { InMemoryAnimalPayments } from './in-memory-animal-payments.fake';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

describe('CancelMyReservedAnimalUseCase', () => {
  function setup() {
    const kit = reservedAnimalsKit();
    const payments = new InMemoryAnimalPayments();
    const useCase = new CancelMyReservedAnimalUseCase(
      kit.animals,
      payments,
      kit.notices,
      kit.transactions,
      kit.clock,
      kit.views,
      kit.earnings,
    );
    return { kit, payments, useCase };
  }

  it('cancels a paid animal, forfeiting the deposit, and tells the vendor', async () => {
    const { kit, useCase } = setup();
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'deposit_paid',
      depositPaidWith: 'wallet',
    }));

    const view = await useCase.execute({
      userId: KIT.customer,
      animalId: animal.id,
    });

    expect(view.animal).toMatchObject({
      status: 'cancelled',
      cancelReason: 'customer_cancelled',
      refundStatus: null,
    });
    expect(view.allowedActions).toEqual([]);
    expect(kit.animals.locks).toEqual([animal.id]);
    expect(kit.notices.sent).toEqual([
      { kind: 'animal_cancelled_by_customer', animalId: animal.id },
    ]);
  });

  it('refuses a linked animal and another customer’s', async () => {
    const { kit, useCase } = setup();
    const linked = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'linked_occasion',
    }));
    await expect(
      useCase.execute({ userId: KIT.customer, animalId: linked.id }),
    ).rejects.toMatchObject({
      code: ErrorCode.ANIMAL_STATUS_CONFLICT,
      details: { status: 'linked_occasion' },
    });
    await expect(
      useCase.execute({ userId: KIT.otherCustomer, animalId: linked.id }),
    ).rejects.toMatchObject(new AppError(ErrorCode.NOT_FOUND));
    expect(kit.notices.sent).toEqual([]);
  });

  it('cancels a pending card/mada deposit attempt with the animal', async () => {
    const { kit, payments, useCase } = setup();
    const animal = await seedAnimal(kit.animals);
    const attempt = await payments.create({
      orderId: null,
      reservedAnimalId: animal.id,
      provider: 'fake',
      method: 'mada',
      amount: animal.deposit,
      createdAt: KIT.now,
    });

    const view = await useCase.execute({
      userId: KIT.customer,
      animalId: animal.id,
    });

    expect(view.animal.status).toBe('cancelled');
    expect(payments.moves).toEqual([{ id: attempt.id, to: 'cancelled' }]);
  });

  it('earns the vendor the credit (E2) and the paid deposit (E3) on a customer cancel', async () => {
    const { kit, useCase } = setup();
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'deposit_paid',
      depositPaidWith: 'mada',
      depositPaidAt: KIT.now,
      visitFeeCredit: Money.of(5_000),
      creditedBookingId: KIT.booking,
    }));
    await useCase.execute({ userId: KIT.customer, animalId: animal.id });
    expect(kit.earnings.entries).toEqual([
      {
        referenceType: 'visit-fee-credit',
        referenceId: animal.id,
        vendorId: KIT.vendor,
        grossHalalas: 5_000,
        reference: 'AN-000001',
      },
      {
        referenceType: 'animal-deposit',
        referenceId: animal.id,
        vendorId: KIT.vendor,
        grossHalalas: 50_000,
        reference: 'AN-000001',
      },
    ]);
  });

  it('earns nothing for an unpaid animal with no credit', async () => {
    const { kit, useCase } = setup();
    const animal = await seedAnimal(kit.animals);
    await useCase.execute({ userId: KIT.customer, animalId: animal.id });
    expect(kit.earnings.entries).toEqual([]);
  });
});
