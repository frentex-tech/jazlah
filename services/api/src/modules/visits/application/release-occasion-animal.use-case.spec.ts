import { ReleaseOccasionAnimalUseCase } from './release-occasion-animal.use-case';
import {
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

describe('ReleaseOccasionAnimalUseCase', () => {
  it('gives a linked animal back to deposit_paid once (C10)', async () => {
    const kit = reservedAnimalsKit();
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'linked_occasion',
      occasionRequestId: 'request-1',
    }));
    const useCase = new ReleaseOccasionAnimalUseCase(kit.animals);

    await useCase.release('request-1');
    await useCase.release('request-1');

    expect(kit.animals.animals[0]).toMatchObject({
      id: animal.id,
      status: 'deposit_paid',
      occasionRequestId: null,
      deposit: animal.deposit,
      visitFeeCredit: animal.visitFeeCredit,
    });
    expect(kit.animals.locks).toEqual([animal.id]);
  });

  it('leaves a slaughtered animal and a request without one alone', async () => {
    const kit = reservedAnimalsKit();
    await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'slaughtered',
      occasionRequestId: 'request-1',
    }));
    const useCase = new ReleaseOccasionAnimalUseCase(kit.animals);

    await useCase.release('request-1');
    await useCase.release('request-2');

    expect(kit.animals.animals[0]?.status).toBe('slaughtered');
  });
});
