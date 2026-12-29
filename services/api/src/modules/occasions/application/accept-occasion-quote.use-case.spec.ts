import { AcceptOccasionQuoteUseCase } from './accept-occasion-quote.use-case';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';

function setUp() {
  const kit = occasionTestKit();
  const useCase = new AcceptOccasionQuoteUseCase(
    kit.requests,
    kit.notices,
    kit.transactions,
    kit.pickupPoints,
    kit.names,
    kit.clock,
    kit.linkedAnimals,
    kit.linkedAnimals,
  );
  return { ...kit, useCase };
}

describe('AcceptOccasionQuoteUseCase', () => {
  it('accepts a running quote under the request’s lock', async () => {
    const { useCase, seed, requests } = setUp();
    const request = await seed();
    const view = await useCase.execute(OCCASION_KIT.userId, request.id);
    expect(view.request.status).toBe('accepted');
    expect(view.request.events.at(-1)).toMatchObject({
      kind: 'accepted',
      actorType: 'customer',
      actorId: OCCASION_KIT.userId,
    });
    expect(requests.locks).toEqual([request.id]);
  });

  it('expires a quote that ran out and answers OCCASION_QUOTE_EXPIRED, exactly at quoteExpiresAt too', async () => {
    const { useCase, seed, clock, requests, notices } = setUp();
    const request = await seed();
    clock.set(new Date('2027-01-06T09:00:00Z'));
    await expect(
      useCase.execute(OCCASION_KIT.userId, request.id),
    ).rejects.toMatchObject({ code: 'OCCASION_QUOTE_EXPIRED' });
    expect(requests.requests[0]?.status).toBe('expired');
    expect(notices.sent).toHaveLength(1);
    await expect(
      useCase.execute(OCCASION_KIT.userId, request.id),
    ).rejects.toMatchObject({ code: 'OCCASION_QUOTE_EXPIRED' });
    expect(notices.sent).toHaveLength(1);
  });

  it('refuses any other status', async () => {
    const { useCase, seed } = setUp();
    const request = await seed({ status: 'accepted' });
    await expect(
      useCase.execute(OCCASION_KIT.userId, request.id),
    ).rejects.toMatchObject({
      code: 'OCCASION_ACTION_NOT_ALLOWED',
      details: { status: 'accepted', action: 'accept' },
    });
  });

  it('answers NOT_FOUND for another customer’s request', async () => {
    const { useCase, seed } = setUp();
    const request = await seed();
    await expect(
      useCase.execute(OCCASION_KIT.otherUserId, request.id),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
