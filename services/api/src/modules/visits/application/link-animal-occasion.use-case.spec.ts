import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { OccasionLinkRefusal } from '@modules/occasions';
import { LinkAnimalOccasionUseCase } from './link-animal-occasion.use-case';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

const REQUEST = 'request-1';

describe('LinkAnimalOccasionUseCase', () => {
  function setup(
    options: {
      platform?: boolean;
      flagOn?: boolean;
      refusal?: OccasionLinkRefusal | null;
      requestFound?: boolean;
    } = {},
  ) {
    const kit = reservedAnimalsKit();
    kit.vendors.vendors[0] = {
      ...kit.vendors.vendors[0],
      isPlatform: options.platform ?? true,
    };
    const calls: string[] = [];
    const requests = {
      execute: (userId: string, requestId: string) => {
        calls.push(`${userId}:${requestId}`);
        return options.requestFound === false
          ? Promise.reject(new AppError(ErrorCode.NOT_FOUND))
          : Promise.resolve(options.refusal ?? null);
      },
    };
    const flags = {
      assertEnabled: () =>
        options.flagOn === false
          ? Promise.reject(
              new AppError(ErrorCode.FEATURE_DISABLED, {
                details: { feature: 'occasions' },
              }),
            )
          : Promise.resolve(),
    };
    const useCase = new LinkAnimalOccasionUseCase(
      kit.animals,
      kit.vendors,
      requests,
      flags,
      kit.transactions,
      kit.views,
    );
    const paid = () =>
      seedAnimal(kit.animals, (a) => ({
        ...a,
        status: 'deposit_paid',
        depositPaidWith: 'wallet',
      }));
    const link = (animalId: string, userId: string = KIT.customer) =>
      useCase.execute({ userId, animalId, occasionRequestId: REQUEST });
    return { kit, calls, paid, link };
  }

  it('links a paid platform-vendor animal to an open request', async () => {
    const { kit, calls, paid, link } = setup();
    const animal = await paid();

    const view = await link(animal.id);

    expect(view.animal).toMatchObject({
      status: 'linked_occasion',
      occasionRequestId: REQUEST,
    });
    expect(view.allowedActions).toEqual([]);
    expect(calls).toEqual([`${KIT.customer}:${REQUEST}`]);
    expect(kit.animals.locks).toEqual([animal.id]);
  });

  it('refuses an animal not paid yet', async () => {
    const { kit, link } = setup();
    const reserved = await seedAnimal(kit.animals);
    await expect(link(reserved.id)).rejects.toMatchObject({
      code: ErrorCode.ANIMAL_STATUS_CONFLICT,
      details: { status: 'reserved' },
    });
  });

  it('refuses another vendor than the platform (D7)', async () => {
    const { kit, paid, link } = setup({ platform: false });
    const animal = await paid();
    await expect(link(animal.id)).rejects.toMatchObject({
      code: ErrorCode.ANIMAL_NOT_LINKABLE,
      details: { reason: 'vendor_not_platform' },
    });
    expect(kit.animals.animals[0]?.status).toBe('deposit_paid');
  });

  it.each(['occasion_not_open', 'occasion_has_animal'] as const)(
    'refuses a request the occasions module answers %s for',
    async (refusal) => {
      const { kit, paid, link } = setup({ refusal });
      const animal = await paid();
      await expect(link(animal.id)).rejects.toMatchObject({
        code: ErrorCode.ANIMAL_NOT_LINKABLE,
        details: { reason: refusal },
      });
      expect(kit.animals.animals[0]?.status).toBe('deposit_paid');
    },
  );

  it('refuses a cooked request with ANIMAL_OCCASION_COOKED, linking nothing', async () => {
    const { kit, paid, link } = setup({ refusal: 'occasion_cooked' });
    const animal = await paid();
    await expect(link(animal.id)).rejects.toMatchObject({
      code: ErrorCode.ANIMAL_OCCASION_COOKED,
    });
    expect(kit.animals.animals[0]?.status).toBe('deposit_paid');
  });

  it('answers NOT_FOUND for another customer’s animal or request', async () => {
    const { paid, link, calls } = setup();
    const animal = await paid();
    await expect(link(animal.id, KIT.otherCustomer)).rejects.toMatchObject(
      new AppError(ErrorCode.NOT_FOUND),
    );
    expect(calls).toEqual([]);
    const other = setup({ requestFound: false });
    const mine = await other.paid();
    await expect(other.link(mine.id)).rejects.toMatchObject(
      new AppError(ErrorCode.NOT_FOUND),
    );
  });

  it('answers FEATURE_DISABLED while the occasions flag is off (C11)', async () => {
    const { paid, link, calls } = setup({ flagOn: false });
    const animal = await paid();
    await expect(link(animal.id)).rejects.toMatchObject({
      code: ErrorCode.FEATURE_DISABLED,
      details: { feature: 'occasions' },
    });
    expect(calls).toEqual([]);
  });
});
