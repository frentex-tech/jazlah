import { FindOccasionLinkedAnimalUseCase } from './find-occasion-linked-animal.use-case';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

describe('FindOccasionLinkedAnimalUseCase', () => {
  it('answers the request’s animal with its names and amounts, or null', async () => {
    const kit = reservedAnimalsKit();
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'linked_occasion',
      occasionRequestId: 'request-1',
    }));
    const useCase = new FindOccasionLinkedAnimalUseCase(
      kit.animals,
      kit.catalog,
    );

    const found = await useCase.findForRequest('request-1');

    expect(found).toMatchObject({
      id: animal.id,
      number: 'AN-000001',
      product: { id: KIT.product, name: { ar: 'نعيمي', en: 'Naimi' } },
      size: { id: KIT.size, name: { ar: 'جذع', en: 'Jadha' } },
      tagNumber: animal.tagNumber,
    });
    expect(found?.agreedPrice.halalas).toBe(210_000);
    expect(found?.deposit.halalas).toBe(50_000);
    expect(await useCase.findForRequest('request-2')).toBeNull();
  });
});
