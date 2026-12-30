import { linkedAnimal } from '../domain/fakes/linked-animal.fake';
import { occasionAnimalLineChange } from '../domain/occasion-animal-line-change';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';
import { RequestOccasionChangeUseCase } from './request-occasion-change.use-case';

function setUp() {
  const kit = occasionTestKit();
  const useCase = new RequestOccasionChangeUseCase(
    kit.requests,
    kit.transactions,
    kit.pickupPoints,
    kit.names,
    kit.clock,
    kit.linkedAnimals,
  );
  return { ...kit, useCase };
}

describe('RequestOccasionChangeUseCase', () => {
  it.each(['quoted', 'expired'] as const)(
    'sends a %s request back for a quote with the note, the quote cleared',
    async (status) => {
      const { useCase, seed, requests } = setUp();
      const request = await seed({ status });
      const view = await useCase.execute(
        OCCASION_KIT.userId,
        request.id,
        'نبيها 3 بدل 2',
      );
      expect(view.request).toMatchObject({
        status: 'needs_quote',
        reviewReason: 'change_request',
        changeRequestNote: 'نبيها 3 بدل 2',
        quoted: null,
        quoteExpiresAt: null,
        depositPct: null,
      });
      expect(view.request.delivery.halalas).toBe(2_500);
      expect(view.request.events.at(-1)).toMatchObject({
        kind: 'change_requested',
        note: 'نبيها 3 بدل 2',
      });
      expect(requests.locks).toEqual([request.id]);
    },
  );

  it('drops the linked animal’s line in the estimate reset (P5A3-1, P5A4-1)', async () => {
    const { useCase, seed, requests } = setUp();
    const request = await seed({ status: 'quoted' });
    const withAnimal = await requests.applyAnimalLineChange(
      request.id,
      occasionAnimalLineChange(request.lines, linkedAnimal(50_000, 0)),
    );
    expect(withAnimal.lines).toHaveLength(2);
    const view = await useCase.execute(
      OCCASION_KIT.userId,
      request.id,
      'نبيها ثلاث',
    );
    expect(view.request.status).toBe('needs_quote');
    expect(view.request.delivery.halalas).toBe(2_500);
    // P5A4-1: the line is gone until the next quote, so the breakdown and carcasses match the total.
    expect(view.request.lines).toHaveLength(1);
    const stored = await requests.lockForWrite(request.id);
    expect(stored?.lines.map((line) => line.names.reservedAnimalId)).toEqual([
      undefined,
    ]);
  });

  it('refuses any other status', async () => {
    const { useCase, seed } = setUp();
    const request = await seed({ status: 'accepted' });
    await expect(
      useCase.execute(OCCASION_KIT.userId, request.id, 'تعديل'),
    ).rejects.toMatchObject({ code: 'OCCASION_ACTION_NOT_ALLOWED' });
  });

  it('answers NOT_FOUND for another customer’s request', async () => {
    const { useCase, seed } = setUp();
    const request = await seed();
    await expect(
      useCase.execute(OCCASION_KIT.otherUserId, request.id, 'تعديل'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
