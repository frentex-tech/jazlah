import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { CancelReservedAnimalByVendorUseCase } from './cancel-reserved-animal-by-vendor.use-case';
import { InMemoryAnimalPayments } from './in-memory-animal-payments.fake';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

describe('CancelReservedAnimalByVendorUseCase', () => {
  function setup() {
    const kit = reservedAnimalsKit();
    const payments = new InMemoryAnimalPayments();
    const useCase = new CancelReservedAnimalByVendorUseCase(
      kit.animals,
      payments,
      kit.refunds,
      kit.notices,
      kit.transactions,
      kit.clock,
      kit.views,
      kit.schedule,
      kit.earnings,
    );
    return { kit, payments, useCase };
  }
  const cancel = (
    useCase: CancelReservedAnimalByVendorUseCase,
    animalId: string,
    vendorId: string = KIT.vendor,
  ) =>
    useCase.execute({
      vendorId,
      userId: KIT.staff,
      animalId,
      note: 'الحيوان مرض',
    });

  it('cancels an unpaid animal with the note, after locking it; no refund', async () => {
    const { kit, useCase } = setup();
    const animal = await seedAnimal(kit.animals);

    const view = await cancel(useCase, animal.id);

    expect(view.animal).toMatchObject({
      status: 'cancelled',
      cancelReason: 'vendor_cancelled',
      cancelNote: 'الحيوان مرض',
      refundStatus: null,
      cancelledAt: KIT.now,
    });
    expect(kit.animals.locks).toEqual([animal.id]);
    expect(kit.refunds.refunded).toEqual([]);
    expect(kit.notices.sent).toEqual([
      { kind: 'animal_cancelled_by_vendor', animalId: animal.id },
    ]);
  });

  it('refunds a paid deposit in full (pending for card/mada)', async () => {
    const { kit, useCase } = setup();
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'deposit_paid',
      depositPaidWith: 'mada',
    }));

    const view = await cancel(useCase, animal.id);

    expect(view.animal.refundStatus).toBe('pending');
    expect(kit.refunds.refunded).toEqual([animal.id]);
  });

  it('refuses a scheduled animal and another vendor’s', async () => {
    const { kit, useCase } = setup();
    const scheduled = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'scheduled',
    }));
    await expect(cancel(useCase, scheduled.id)).rejects.toMatchObject({
      code: ErrorCode.ANIMAL_STATUS_CONFLICT,
      details: { status: 'scheduled' },
    });
    await expect(
      cancel(useCase, scheduled.id, KIT.otherVendor),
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

    const view = await cancel(useCase, animal.id);

    expect(view.animal.status).toBe('cancelled');
    expect(payments.moves).toEqual([{ id: attempt.id, to: 'cancelled' }]);
  });

  it('answers VISITS_NOT_ENABLED while the vendor’s visits are off', async () => {
    const { kit, useCase } = setup();
    const animal = await seedAnimal(kit.animals);
    await kit.schedule.updateVendor(KIT.vendor, { visitsEnabled: false });
    await expect(cancel(useCase, animal.id)).rejects.toMatchObject(
      new AppError(ErrorCode.VISITS_NOT_ENABLED),
    );
    expect(kit.animals.animals[0]?.status).toBe('reserved');
    expect(kit.notices.sent).toEqual([]);
  });

  it('earns the credit (E2) but refunds the deposit, so no E3', async () => {
    const { kit, useCase } = setup();
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'deposit_paid',
      depositPaidWith: 'wallet',
      depositPaidAt: KIT.now,
      visitFeeCredit: Money.of(5_000),
      creditedBookingId: KIT.booking,
    }));
    await cancel(useCase, animal.id);
    expect(kit.earnings.entries).toEqual([
      {
        referenceType: 'visit-fee-credit',
        referenceId: animal.id,
        vendorId: KIT.vendor,
        grossHalalas: 5_000,
        reference: 'AN-000001',
      },
    ]);
  });

  it('can’t refund a deposit the customer forfeited (already cancelled)', async () => {
    const { kit, useCase } = setup();
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'cancelled',
      cancelReason: 'customer_cancelled',
      depositPaidWith: 'wallet',
      depositPaidAt: KIT.now,
    }));
    await expect(cancel(useCase, animal.id)).rejects.toMatchObject({
      code: ErrorCode.ANIMAL_STATUS_CONFLICT,
      details: { status: 'cancelled' },
    });
    expect(kit.refunds.refunded).toEqual([]);
    expect(kit.earnings.entries).toEqual([]);
  });
});
