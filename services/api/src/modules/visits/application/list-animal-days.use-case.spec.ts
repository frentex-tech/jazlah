import { AppError } from '@common/errors/app-error';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { ADDRESS_ID, animalScheduleKit } from './animal-schedule-test-kit.fake';
import { ListAnimalDaysUseCase } from './list-animal-days.use-case';
import { KIT, seedAnimal } from './reserved-animals-test-kit.fake';

async function refusal(run: Promise<unknown>): Promise<AppError> {
  try {
    await run;
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return error as AppError;
  }
  throw new Error('expected a refusal');
}

function setup() {
  const kit = animalScheduleKit();
  kit.state.days = [
    {
      date: '2027-01-04',
      isAvailable: true,
      reason: null,
      window: { start: '16:00', end: '22:00' },
      label: null,
      hijriDay: null,
      slots: null,
    },
  ];
  return {
    kit,
    days: new ListAnimalDaysUseCase(kit.animals, kit.addresses, kit.scheduling),
  };
}

describe('ListAnimalDaysUseCase', () => {
  it('lists the vendor’s carcass days for one carcass, with no slots, while reserved (B6)', async () => {
    const { kit, days } = setup();
    const animal = await seedAnimal(kit.animals);
    const found = await days.execute({
      userId: KIT.customer,
      animalId: animal.id,
      method: 'delivery',
      deliveryAddressId: ADDRESS_ID,
    });
    expect(found).toEqual([expect.objectContaining({ slots: [] })]);
    expect(kit.state.dayRequests).toEqual([
      {
        vendorId: KIT.vendor,
        method: 'delivery',
        orderTypes: ['carcass'],
        carcasses: 1,
      },
    ]);
  });

  it('lists pickup days while deposit_paid without an address', async () => {
    const { kit, days } = setup();
    const animal = await kit.seedPaid();
    await expect(
      days.execute({
        userId: KIT.customer,
        animalId: animal.id,
        method: 'pickup',
        deliveryAddressId: null,
      }),
    ).resolves.toHaveLength(1);
  });

  it('is NOT_FOUND (animal) for another customer’s animal', async () => {
    const { kit, days } = setup();
    const animal = await seedAnimal(kit.animals);
    const error = await refusal(
      days.execute({
        userId: KIT.otherCustomer,
        animalId: animal.id,
        method: 'pickup',
        deliveryAddressId: null,
      }),
    );
    expect([error.code, error.details]).toEqual([
      'NOT_FOUND',
      { resource: 'animal' },
    ]);
  });

  it('is ANIMAL_STATUS_CONFLICT once scheduled or cancelled', async () => {
    const { kit, days } = setup();
    const scheduled = await seedAnimal(kit.animals, (a) =>
      ReservedAnimalStateMachine.schedule(
        ReservedAnimalStateMachine.depositCaptured(a, 'mada', KIT.now),
        'order-1',
        KIT.now,
      ),
    );
    const cancelled = await seedAnimal(kit.animals, (a) =>
      ReservedAnimalStateMachine.cancelByCustomer(a, KIT.now),
    );
    for (const animal of [scheduled, cancelled]) {
      const error = await refusal(
        days.execute({
          userId: KIT.customer,
          animalId: animal.id,
          method: 'pickup',
          deliveryAddressId: null,
        }),
      );
      expect(error.code).toBe('ANIMAL_STATUS_CONFLICT');
    }
  });

  it('is NOT_FOUND (address) for delivery to an address not the customer’s, or none', async () => {
    const { kit, days } = setup();
    const animal = await seedAnimal(kit.animals);
    for (const deliveryAddressId of [
      'f0f0f0f0-0000-4000-8000-000000000000',
      null,
    ]) {
      const error = await refusal(
        days.execute({
          userId: KIT.customer,
          animalId: animal.id,
          method: 'delivery',
          deliveryAddressId,
        }),
      );
      expect([error.code, error.details]).toEqual([
        'NOT_FOUND',
        { resource: 'address' },
      ]);
    }
    expect(kit.state.dayRequests).toEqual([]);
  });
});
