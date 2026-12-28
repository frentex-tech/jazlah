import { GetMyOccasionUseCase } from './get-my-occasion.use-case';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';

function setUp() {
  const kit = occasionTestKit();
  const useCase = new GetMyOccasionUseCase(
    kit.requests,
    kit.notices,
    kit.transactions,
    kit.pickupPoints,
    kit.names,
    kit.clock,
    kit.orders,
    kit.desk,
    kit.operations,
    kit.linkedAnimals,
    kit.linkedAnimals,
  );
  return { ...kit, useCase };
}

describe('GetMyOccasionUseCase', () => {
  it('answers the customer’s request with its actors’ names', async () => {
    const { useCase, seed } = setUp();
    const request = await seed();
    const view = await useCase.execute(OCCASION_KIT.userId, request.id);
    expect(view.request.id).toBe(request.id);
    expect(view.actorNames.get(OCCASION_KIT.userId)).toBe('أبو خالد');
    expect(view.pickupPoint).toBeNull();
    expect(view.now).toEqual(new Date('2027-01-04T09:00:00Z'));
  });

  it('adds the pickup point to a pickup request', async () => {
    const { useCase, seed, pickupPoints } = setUp();
    const request = await seed({}, { fulfilment: 'pickup', addressId: null });
    const view = await useCase.execute(OCCASION_KIT.userId, request.id);
    expect(view.pickupPoint).toEqual(pickupPoints.point);
  });

  it('answers NOT_FOUND for another customer’s request or none', async () => {
    const { useCase, seed } = setUp();
    const request = await seed();
    await expect(
      useCase.execute(OCCASION_KIT.otherUserId, request.id),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      useCase.execute(OCCASION_KIT.userId, 'missing'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('expires the quote on read exactly at quoteExpiresAt, with its timeline row and one notification', async () => {
    const { useCase, seed, clock, notices } = setUp();
    const request = await seed({ status: 'accepted' });
    clock.set(new Date('2027-01-06T09:00:00Z'));
    const view = await useCase.execute(OCCASION_KIT.userId, request.id);
    expect(view.request.status).toBe('expired');
    expect(view.request.events.at(-1)).toMatchObject({
      kind: 'expired',
      actorType: 'system',
    });
    await useCase.execute(OCCASION_KIT.userId, request.id);
    expect(notices.sent).toHaveLength(1);
  });

  it('leaves a quote alone a moment before it runs out', async () => {
    const { useCase, seed, clock, notices } = setUp();
    const request = await seed();
    clock.set(new Date('2027-01-06T08:59:59.999Z'));
    const view = await useCase.execute(OCCASION_KIT.userId, request.id);
    expect(view.request.status).toBe('quoted');
    expect(notices.sent).toEqual([]);
  });
});
