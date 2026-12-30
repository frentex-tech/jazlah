import {
  reservedAnimalsKit,
  seedAnimal,
} from './reserved-animals-test-kit.fake';

describe('ReservedAnimalViewLoader', () => {
  async function actions(
    change: (kit: ReturnType<typeof reservedAnimalsKit>) => void,
  ) {
    const kit = reservedAnimalsKit();
    kit.vendors.vendors[0] = { ...kit.vendors.vendors[0], isPlatform: true };
    kit.occasionLinks.openRequestIds.push('request-1');
    change(kit);
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'deposit_paid',
    }));
    const [view] = await kit.views.load([animal], 'customer');
    return view?.allowedActions;
  }

  it('shows no depositPayment for a wallet deposit, even beside an abandoned card attempt (P5A5-1)', async () => {
    const kit = reservedAnimalsKit();
    const animal = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'deposit_paid',
      depositPaidWith: 'wallet',
    }));
    const attempt = {
      id: 'payment-1',
      method: 'card',
      status: 'cancelled',
      amount: animal.deposit,
      nextAction: null,
      createdAt: animal.registeredAt,
    } as const;
    kit.payments.latest.set(animal.id, attempt);
    const card = await seedAnimal(kit.animals, (a) => ({
      ...a,
      status: 'deposit_paid',
      depositPaidWith: 'card',
    }));
    kit.payments.latest.set(card.id, { ...attempt, status: 'captured' });

    const [wallet, byCard] = await kit.views.load([animal, card], 'customer');

    expect(wallet?.depositPayment).toBeNull();
    expect(byCard?.depositPayment).toMatchObject({ status: 'captured' });
  });

  it('offers link_occasion for a paid platform animal with an open request and the flag on', async () => {
    expect(await actions(() => undefined)).toEqual([
      'schedule',
      'link_occasion',
      'cancel',
    ]);
  });

  it.each([
    [
      'the occasions flag off (C11)',
      (k: ReturnType<typeof reservedAnimalsKit>) => {
        k.occasionLinks.flagOn = false;
      },
    ],
    [
      'no open request',
      (k: ReturnType<typeof reservedAnimalsKit>) => {
        k.occasionLinks.openRequestIds.length = 0;
      },
    ],
    [
      'a non-platform vendor (D7)',
      (k: ReturnType<typeof reservedAnimalsKit>) => {
        k.vendors.vendors[0] = { ...k.vendors.vendors[0], isPlatform: false };
      },
    ],
  ])('leaves link_occasion out with %s', async (_, change) => {
    expect(await actions(change)).toEqual(['schedule', 'cancel']);
  });
});
