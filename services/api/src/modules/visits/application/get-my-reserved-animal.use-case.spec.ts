import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { GetMyReservedAnimalUseCase } from './get-my-reserved-animal.use-case';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

describe('GetMyReservedAnimalUseCase', () => {
  it('answers the customer’s own animal with its latest deposit payment, NOT_FOUND for another customer', async () => {
    const kit = reservedAnimalsKit();
    const animal = await seedAnimal(kit.animals);
    kit.payments.latest.set(animal.id, {
      id: 'payment-1',
      method: 'mada',
      status: 'initiated',
      amount: Money.of(50_000),
      nextAction: null,
      createdAt: KIT.now,
    });
    const useCase = new GetMyReservedAnimalUseCase(kit.animals, kit.views);

    const view = await useCase.execute({
      userId: KIT.customer,
      animalId: animal.id,
    });
    expect(view.depositPayment?.id).toBe('payment-1');
    expect(view.paymentMethods?.total.halalas).toBe(50_000);
    expect(view.vendor.isPlatform).toBe(false);

    await expect(
      useCase.execute({ userId: KIT.otherCustomer, animalId: animal.id }),
    ).rejects.toMatchObject(new AppError(ErrorCode.NOT_FOUND));
  });
});
