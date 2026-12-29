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
