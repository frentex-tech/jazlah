import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { RegisterReservedAnimalCommand } from './register-reserved-animal-command.type';
import { RegisterReservedAnimalUseCase } from './register-reserved-animal.use-case';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

describe('RegisterReservedAnimalUseCase', () => {
  const command = (
    change: Partial<RegisterReservedAnimalCommand> = {},
  ): RegisterReservedAnimalCommand => ({
    vendorId: KIT.vendor,
    userId: KIT.staff,
    bookingId: KIT.booking,
    productId: KIT.product,
    sizeId: KIT.size,
    tagNumber: 'SA-4471',
    weightKg: 38.5,
    ageMonths: 14,
    photoMediaId: KIT.photo,
    agreedPriceHalalas: 210_000,
    depositHalalas: 50_000,
    ...change,
  });

  function setup() {
    const kit = reservedAnimalsKit();
    const useCase = new RegisterReservedAnimalUseCase(
      kit.bookings,
      kit.catalog,
      kit.photos,
      kit.settings,
      kit.animals,
      kit.notices,
      kit.transactions,
      kit.clock,
      kit.views,
      kit.schedule,
      kit.earnings,
    );
    return { kit, useCase };
  }

  const rejects = (promise: Promise<unknown>, code: ErrorCode) =>
    expect(promise).rejects.toMatchObject(new AppError(code));

  it('registers a reserved animal for the booking’s customer, credits the fee once, and notifies', async () => {
    const { kit, useCase } = setup();
    kit.settings.hours = 24;

    const view = await useCase.execute(command());

    expect(view.animal).toMatchObject({
      status: 'reserved',
      userId: KIT.customer,
      vendorId: KIT.vendor,
      depositDueAt: new Date('2026-12-29T09:00:00.000Z'),
      creditedBookingId: KIT.booking,
    });
    expect(view.animal.visitFeeCredit.halalas).toBe(5000);
    expect(view.photo).toEqual({ id: KIT.photo, url: `signed:${KIT.photo}` });
    expect(view.customer?.phone).toBe('+966500000001');
    expect(kit.notices.sent).toEqual([
      { kind: 'animal_registered', animalId: view.animal.id },
    ]);

    const second = await useCase.execute(command({ tagNumber: 'SA-4472' }));
    expect(second.animal.visitFeeCredit.halalas).toBe(0);
    expect(second.animal.creditedBookingId).toBeNull();
    // The whole fee became credit: no E1 (c = fee).
    expect(kit.earnings.entries).toEqual([]);
  });

  it('writes E1 for the fee left over when the A1 cap makes the credit smaller (fee − c)', async () => {
    const { kit, useCase } = setup();
    const view = await useCase.execute(
      command({ agreedPriceHalalas: 52_000, depositHalalas: 50_000 }),
    );
    expect(view.animal.visitFeeCredit.halalas).toBe(2_000);
    expect(kit.earnings.entries).toEqual([
      {
        referenceType: 'visit-fee',
        referenceId: KIT.booking,
        vendorId: KIT.vendor,
        grossHalalas: 3_000,
        reference: 'VS-1001',
      },
    ]);
  });

  it('gives no credit to a second animal once the credited one was cancelled (usable once)', async () => {
    const { kit, useCase } = setup();
    const first = await useCase.execute(command());
    await kit.animals.save({
      ...first.animal,
      status: 'cancelled',
      cancelReason: 'customer_cancelled',
    });
    const second = await useCase.execute(command({ tagNumber: 'SA-4472' }));
    expect(second.animal.visitFeeCredit.halalas).toBe(0);
    expect(second.animal.creditedBookingId).toBeNull();
    expect(kit.earnings.entries).toEqual([]);
  });

  it('leaves the credit to the next animal when the first can take none (deposit = agreed, P5A-4)', async () => {
    const { kit, useCase } = setup();
    const first = await useCase.execute(
      command({ agreedPriceHalalas: 50_000, depositHalalas: 50_000 }),
    );
    expect(first.animal.visitFeeCredit.halalas).toBe(0);
    expect(first.animal.creditedBookingId).toBeNull();

    const second = await useCase.execute(command({ tagNumber: 'SA-4472' }));
    expect(second.animal.visitFeeCredit.halalas).toBe(5_000);
    expect(second.animal.creditedBookingId).toBe(KIT.booking);

    const third = await useCase.execute(command({ tagNumber: 'SA-4473' }));
    expect(third.animal.visitFeeCredit.halalas).toBe(0);
    // Credited once, in full: no E1.
    expect(kit.earnings.entries).toEqual([]);
  });

  it('writes nothing when the booking has no credit to give', async () => {
    const { kit, useCase } = setup();
    kit.bookings.bookings.splice(0, 1, {
      ...kit.bookings.bookings[0],
      feeCreditHalalas: 0,
    });
    const view = await useCase.execute(command());
    expect(view.animal.visitFeeCredit.halalas).toBe(0);
    expect(kit.earnings.entries).toEqual([]);
  });

  it('starts deposit_paid with no due time for a deposit of 0, and takes no photo when none is given', async () => {
    const { useCase } = setup();
    const view = await useCase.execute(
      command({ depositHalalas: 0, photoMediaId: null }),
    );
    expect(view.animal.status).toBe('deposit_paid');
    expect(view.animal.depositDueAt).toBeNull();
    expect(view.photo).toBeNull();
  });

  it('answers NOT_FOUND for another vendor’s booking', async () => {
    const { useCase } = setup();
    await rejects(
      useCase.execute(command({ vendorId: KIT.otherVendor })),
      ErrorCode.NOT_FOUND,
    );
  });

  it('refuses a booking that is not checked_in or completed', async () => {
    const { kit, useCase } = setup();
    kit.bookings.bookings.splice(0, 1, {
      id: KIT.booking,
      number: 1001,
      vendorId: KIT.vendor,
      userId: KIT.customer,
      status: 'booked',
      feeHalalas: 5000,
      feeCreditHalalas: 0,
    });
    await expect(useCase.execute(command())).rejects.toMatchObject({
      code: ErrorCode.VISIT_ACTION_NOT_ALLOWED,
      details: { status: 'booked', action: 'register_animal' },
    });
  });

  it('answers NOT_FOUND for a product or size that isn’t the vendor’s carcass product', async () => {
    const { useCase } = setup();
    await rejects(
      useCase.execute(command({ productId: 'product-9' })),
      ErrorCode.NOT_FOUND,
    );
    await rejects(
      useCase.execute(command({ sizeId: 'size-9' })),
      ErrorCode.NOT_FOUND,
    );
  });

  it('answers MEDIA_NOT_FOUND for a photo that is unknown, another user’s, of another purpose or not ready', async () => {
    const { kit, useCase } = setup();
    kit.photos.files.push(
      {
        id: 'other',
        ownerId: 'staff-9',
        purpose: 'visits.animal-photo',
        isReady: true,
      },
      {
        id: 'purpose',
        ownerId: KIT.staff,
        purpose: 'stories.media',
        isReady: true,
      },
      {
        id: 'pending',
        ownerId: KIT.staff,
        purpose: 'visits.animal-photo',
        isReady: false,
      },
    );
    for (const photoMediaId of ['missing', 'other', 'purpose', 'pending']) {
      await rejects(
        useCase.execute(command({ photoMediaId })),
        ErrorCode.MEDIA_NOT_FOUND,
      );
    }
    expect(kit.animals.animals).toEqual([]);
  });

  it('refuses a deposit above the agreed price', async () => {
    const { useCase } = setup();
    await rejects(
      useCase.execute(command({ depositHalalas: 210_001 })),
      ErrorCode.ANIMAL_DEPOSIT_TOO_HIGH,
    );
  });

  it('refuses a tag a live animal of the vendor already has', async () => {
    const { kit, useCase } = setup();
    kit.animals.uniqueTags = true;
    await seedAnimal(kit.animals, (a) => ({ ...a, tagNumber: 'sa-4471' }));
    await rejects(useCase.execute(command()), ErrorCode.ANIMAL_TAG_TAKEN);
    expect(kit.notices.sent).toEqual([]);
  });

  it('answers VISITS_NOT_ENABLED while the vendor’s visits are off', async () => {
    const { kit, useCase } = setup();
    await kit.schedule.updateVendor(KIT.vendor, { visitsEnabled: false });
    await rejects(useCase.execute(command()), ErrorCode.VISITS_NOT_ENABLED);
    expect(kit.animals.animals).toEqual([]);
  });
});
