import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { GetVendorReservedAnimalUseCase } from './get-vendor-reserved-animal.use-case';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

describe('GetVendorReservedAnimalUseCase', () => {
  it('answers the vendor’s own animal with its order, NOT_FOUND for another vendor', async () => {
    const kit = reservedAnimalsKit();
    kit.orders.orders.push({
      id: 'order-1',
      number: 'JZ-1001',
      status: 'pending_payment',
      fulfilmentDate: '2027-01-04',
      expiresAt: new Date('2026-12-28T09:15:00.000Z'),
    });
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'scheduled',
      orderId: 'order-1',
    }));
    const useCase = new GetVendorReservedAnimalUseCase(
      kit.animals,
      kit.views,
      kit.schedule,
    );

    const view = await useCase.execute({
      vendorId: KIT.vendor,
      animalId: animal.id,
    });
    expect(view.order?.number).toBe('JZ-1001');
    expect(view.product.id).toBe(KIT.product);
    expect(view.size.name.en).toBe('Jadha');

    await expect(
      useCase.execute({ vendorId: KIT.otherVendor, animalId: animal.id }),
    ).rejects.toMatchObject(new AppError(ErrorCode.NOT_FOUND));
  });

  it('answers VISITS_NOT_ENABLED while the vendor’s visits are off', async () => {
    const kit = reservedAnimalsKit();
    const animal = await seedAnimal(kit.animals);
    await kit.schedule.updateVendor(KIT.vendor, { visitsEnabled: false });
    const useCase = new GetVendorReservedAnimalUseCase(
      kit.animals,
      kit.views,
      kit.schedule,
    );
    await expect(
      useCase.execute({ vendorId: KIT.vendor, animalId: animal.id }),
    ).rejects.toMatchObject(new AppError(ErrorCode.VISITS_NOT_ENABLED));
  });
});
