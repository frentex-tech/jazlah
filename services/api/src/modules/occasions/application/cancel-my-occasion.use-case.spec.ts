import { CancelMyOccasionUseCase } from './cancel-my-occasion.use-case';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';

/** Replays the first result of a key, as `IdempotencyRunner` does. */
function replaying() {
  const outcomes = new Map<string, unknown>();
  return {
    runOnce: async <T>(op: string, key: string, work: () => Promise<T>) => {
      const id = `${op}:${key}`;
      if (outcomes.has(id)) return outcomes.get(id) as T;
      const result = await work();
      outcomes.set(id, result);
      return result;
    },
  };
}

function setUp() {
  const kit = occasionTestKit(replaying());
  const useCase = new CancelMyOccasionUseCase(
    kit.requests,
    kit.transactions,
    kit.idempotency,
    kit.pickupPoints,
    kit.names,
    kit.clock,
  );
  const command = (
    requestId: string,
    userId: string = OCCASION_KIT.userId,
  ) => ({
    userId,
    requestId,
    idempotencyKey: 'key-1',
    reason: 'تغيّر الموعد',
    refundTo: null,
  });
  return { ...kit, useCase, command };
}

describe('CancelMyOccasionUseCase', () => {
  it.each(['needs_quote', 'quoted', 'accepted', 'expired'] as const)(
    'cancels a %s request with no order, under its lock',
    async (status) => {
      const { useCase, seed, command, requests } = setUp();
      const request = await seed({ status });
      const view = await useCase.execute(command(request.id));
      expect(view.request).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'customer',
        cancelReason: 'تغيّر الموعد',
      });
      expect(view.request.events.at(-1)?.kind).toBe('cancelled');
      expect(requests.locks).toEqual([request.id]);
    },
  );

  it('answers a repeat of the same key with the request as it is, cancelling once', async () => {
    const { useCase, seed, command } = setUp();
    const request = await seed();
    await useCase.execute(command(request.id));
    const again = await useCase.execute(command(request.id));
    expect(again.request.status).toBe('cancelled');
    expect(
      again.request.events.filter((e) => e.kind === 'cancelled'),
    ).toHaveLength(1);
  });

  it('refuses a request with an order (#122) and one already cancelled', async () => {
    const { useCase, seed, command } = setUp();
    const paid = await seed({ status: 'deposit_paid', orderId: 'order-1' });
    await expect(useCase.execute(command(paid.id))).rejects.toMatchObject({
      code: 'OCCASION_ACTION_NOT_ALLOWED',
      details: { status: 'deposit_paid', action: 'cancel' },
    });
    const accepted = await seed({ status: 'accepted', orderId: 'order-2' });
    await expect(
      useCase.execute({ ...command(accepted.id), idempotencyKey: 'key-2' }),
    ).rejects.toMatchObject({ code: 'OCCASION_ACTION_NOT_ALLOWED' });
    const done = await seed({ status: 'cancelled' });
    await expect(
      useCase.execute({ ...command(done.id), idempotencyKey: 'key-3' }),
    ).rejects.toMatchObject({ code: 'OCCASION_ACTION_NOT_ALLOWED' });
  });

  it('answers NOT_FOUND for another customer’s request', async () => {
    const { useCase, seed, command } = setUp();
    const request = await seed();
    await expect(
      useCase.execute(command(request.id, OCCASION_KIT.otherUserId)),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
