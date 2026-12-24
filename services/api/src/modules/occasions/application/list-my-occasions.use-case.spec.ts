import { ListMyOccasionsUseCase } from './list-my-occasions.use-case';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';

function setUp() {
  const kit = occasionTestKit();
  const useCase = new ListMyOccasionsUseCase(
    kit.requests,
    kit.notices,
    kit.transactions,
    kit.clock,
    kit.pickupPoints,
  );
  return { ...kit, useCase };
}

describe('ListMyOccasionsUseCase', () => {
  it('lists only the customer’s requests, newest first', async () => {
    const { useCase, seed, clock } = setUp();
    const older = await seed();
    clock.set(new Date('2027-01-04T10:00:00Z'));
    const newer = await seed();
    await seed({ userId: OCCASION_KIT.otherUserId });
    const { page, now } = await useCase.execute(OCCASION_KIT.userId, {
      cursor: null,
      limit: 20,
    });
    expect(page.items.map((r) => r.id)).toEqual([newer.id, older.id]);
    expect(page.nextCursor).toBeNull();
    expect(now).toEqual(new Date('2027-01-04T10:00:00Z'));
  });

  it('expires a quote that ran out before answering it, notifying once', async () => {
    const { useCase, seed, clock, notices } = setUp();
    const request = await seed();
    clock.set(new Date('2027-01-06T09:00:00Z'));
    const page = { cursor: null, limit: 20 };
    const { page: first } = await useCase.execute(OCCASION_KIT.userId, page);
    expect(first.items[0]?.status).toBe('expired');
    await useCase.execute(OCCASION_KIT.userId, page);
    expect(notices.sent).toEqual([
      { kind: 'occasion_expired', requestId: request.id },
    ]);
  });
});
