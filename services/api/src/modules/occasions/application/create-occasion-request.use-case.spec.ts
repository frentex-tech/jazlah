import { CreateOccasionRequestUseCase } from './create-occasion-request.use-case';
import { occasionTestKit } from './occasion-test-kit.fake';

/** Replays the first result of a key and refuses another body, as `IdempotencyRunner` does. */
function replaying() {
  const outcomes = new Map<string, { fingerprint?: string; result: unknown }>();
  return {
    runOnce: async <T>(
      op: string,
      key: string,
      work: () => Promise<T>,
      fingerprint?: string,
    ) => {
      const id = `${op}:${key}`;
      const stored = outcomes.get(id);
      if (stored !== undefined) {
        if (stored.fingerprint !== fingerprint) {
          throw Object.assign(new Error('reused'), {
            code: 'IDEMPOTENCY_KEY_REUSED',
          });
        }
        return stored.result as T;
      }
      const result = await work();
      outcomes.set(id, { fingerprint, result });
      return result;
    },
  };
}

function setUp() {
  const kit = occasionTestKit(replaying());
  const useCase = new CreateOccasionRequestUseCase(
    kit.prepare,
    kit.requests,
    kit.pickupPoints,
    kit.names,
    kit.transactions,
    kit.idempotency,
    kit.clock,
    kit.linkedAnimals,
  );
  return { ...kit, useCase, body: { ...kit.command, idempotencyKey: 'key-1' } };
}

describe('CreateOccasionRequestUseCase', () => {
  it('quotes Ex A at once at the estimate, expiring in 48 hours', async () => {
    const { useCase, body } = setUp();
    const { request, actorNames, pickupPoint } = await useCase.execute(body);
    expect(request).toMatchObject({
      number: 1001,
      status: 'quoted',
      quotedById: null,
      depositPct: 30,
      reviewReason: null,
      quoteExpiresAt: new Date('2027-01-06T09:00:00Z'),
    });
    expect(request.quoted?.halalas).toBe(302_500);
    expect(request.events.map((e) => [e.kind, e.actorType])).toEqual([
      ['created', 'customer'],
      ['quoted', 'system'],
    ]);
    expect(actorNames.get('user-1')).toBe('أبو خالد');
    expect(pickupPoint).toBeNull();
  });

  it('waits for an admin quote when the customer wrote notes', async () => {
    const { useCase, body } = setUp();
    const { request } = await useCase.execute({
      ...body,
      notes: 'نبي الذبح الصبح',
    });
    expect(request).toMatchObject({
      status: 'needs_quote',
      reviewReason: 'notes',
      quoted: null,
      quoteExpiresAt: null,
      depositPct: null,
    });
  });

  it('answers a repeat of the same key with the first request, and refuses the key with another body', async () => {
    const { useCase, body, requests } = setUp();
    const first = await useCase.execute(body);
    const again = await useCase.execute(body);
    expect(again.request.id).toBe(first.request.id);
    expect(requests.requests).toHaveLength(1);
    await expect(
      useCase.execute({ ...body, hostName: 'غيره' }),
    ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
  });

  it('keeps nothing when a check refuses', async () => {
    const { useCase, body, requests } = setUp();
    await expect(
      useCase.execute({ ...body, eventDate: '2027-01-05' }),
    ).rejects.toMatchObject({ code: 'DAY_NOT_AVAILABLE' });
    expect(requests.requests).toEqual([]);
  });
});
