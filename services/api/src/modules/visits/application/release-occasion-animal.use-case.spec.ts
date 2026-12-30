import type { Order } from '@modules/orders';
import { ReleaseOccasionAnimalUseCase } from './release-occasion-animal.use-case';
import {
  KIT,
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

function releaser(
  kit: ReturnType<typeof reservedAnimalsKit>,
  slaughteredAt: Date | null = null,
) {
  return new ReleaseOccasionAnimalUseCase(
    kit.animals,
    // a unit test's partial double: the use case reads `slaughteredAt`
    { execute: () => Promise.resolve({ slaughteredAt } as Order) },
  );
}

describe('ReleaseOccasionAnimalUseCase', () => {
  it('gives a linked animal back to deposit_paid once (C10)', async () => {
    const kit = reservedAnimalsKit();
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'linked_occasion',
      occasionRequestId: 'request-1',
    }));
    const useCase = releaser(kit);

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
    const useCase = releaser(kit);

    await useCase.release('request-1');
    await useCase.release('request-2');

    expect(kit.animals.animals[0]?.status).toBe('slaughtered');
  });

  it('takes the slaughter time from the order (P5A3-3)', async () => {
    const kit = reservedAnimalsKit();
    await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'linked_occasion',
      occasionRequestId: 'request-1',
    }));
    const at = new Date(KIT.now.getTime() - 10 * 60_000);
    await releaser(kit, at).release('request-1', 'order-1');
    expect(kit.animals.animals[0]?.slaughteredAt).toEqual(at);
  });

  it("keeps the animal slaughtered when the request's order was cancelled after slaughter (P5A2-1), and releases it before", async () => {
    for (const [slaughteredAt, status] of [
      [KIT.now, 'slaughtered'],
      [null, 'deposit_paid'],
    ] as const) {
      const kit = reservedAnimalsKit();
      await seedAnimal(kit.animals, (a) => ({
        ...a,
        status: 'linked_occasion',
        occasionRequestId: 'request-1',
      }));
      await releaser(kit, slaughteredAt).release('request-1', 'order-1');
      expect(kit.animals.animals[0]?.status).toBe(status);
    }
  });
});
