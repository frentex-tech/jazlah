import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type {
  GetPublicProductUseCase,
  PublicProductView,
} from '@modules/catalog';
import { animalScheduleKit } from './animal-schedule-test-kit.fake';
import { GetAnimalOptionsUseCase } from './get-animal-options.use-case';
import { KIT, seedAnimal } from './reserved-animals-test-kit.fake';

const PRODUCT = { id: KIT.product, fulfilment: 'both' };

function setup(visible = true) {
  const kit = animalScheduleKit();
  const products: Pick<GetPublicProductUseCase, 'execute'> = {
    execute: (id) =>
      visible && id === KIT.product
        ? // a unit test's partial double: the use case passes `product` on
          Promise.resolve({ product: PRODUCT } as unknown as PublicProductView)
        : Promise.reject(new AppError(ErrorCode.NOT_FOUND)),
  };
  return {
    kit,
    options: new GetAnimalOptionsUseCase(kit.animals, products, kit.scheduling),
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

describe('GetAnimalOptionsUseCase', () => {
  it('answers the animal’s product and its vendor’s pickup while deposit_paid', async () => {
    const { kit, options } = setup();
    const animal = await kit.seedPaid();
    const view = await options.execute({
      userId: KIT.customer,
      animalId: animal.id,
    });
    expect(view.product).toBe(PRODUCT);
    expect(view.pickup.isOffered).toBe(true);
  });

  it('is ANIMAL_STATUS_CONFLICT while reserved, NOT_FOUND for another customer’s', async () => {
    const { kit, options } = setup();
    const reserved = await seedAnimal(kit.animals);
    expect(
      await codeOf(
        options.execute({ userId: KIT.customer, animalId: reserved.id }),
      ),
    ).toBe('ANIMAL_STATUS_CONFLICT');
    const paid = await kit.seedPaid();
    expect(
      await codeOf(
        options.execute({ userId: KIT.otherCustomer, animalId: paid.id }),
      ),
    ).toBe('NOT_FOUND');
  });

  it('is PRODUCT_UNAVAILABLE once the public can’t see the product', async () => {
    const { kit, options } = setup(false);
    const animal = await kit.seedPaid();
    expect(
      await codeOf(
        options.execute({ userId: KIT.customer, animalId: animal.id }),
      ),
    ).toBe('PRODUCT_UNAVAILABLE');
  });
});
