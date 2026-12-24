import { buildCookingKit } from './cooking-test-kit.fake';
import { ReadOrderCookingEventsUseCase } from './read-order-cooking-events.use-case';

describe('ReadOrderCookingEventsUseCase', () => {
  it('lines up the audited steps and the kitchen’s own, by time', async () => {
    const kit = buildCookingKit();
    kit.jobs.seed({
      id: 'job-1',
      orderId: 'order-1',
      status: 'received',
      kitchen: { id: 'k1', name: { ar: 'مطبخ الريان', en: 'K' } },
      timestamps: {
        assignedAt: null,
        meatPreparingAt: null,
        meatSentAt: null,
        meatReceivedAt: new Date('2026-12-24T08:00:00.000Z'),
        cookingAt: null,
        readyAt: null,
        pickedUpAt: null,
        deliveredAt: null,
        cancelledAt: null,
      },
    });
    const asked: string[] = [];
    const entry = (at: string, metadata: Record<string, string>) => ({
      at: new Date(at),
      actorId: 'admin-1',
      metadata,
    });
    kit.kitchens.add({
      id: 'k1',
      name: { ar: 'مطبخ الريان', en: 'Al Rayyan Kitchen' },
    });
    const useCase = new ReadOrderCookingEventsUseCase(kit.jobs, kit.kitchens, {
      entriesOf: () => Promise.resolve([]),
      entriesOfEntity: (entity: string, id: string, action: string) => {
        asked.push(`${entity} ${id} ${action}`);
        return Promise.resolve(
          action === 'kitchens.job.assigned'
            ? [
                entry('2026-12-24T06:00:00.000Z', {
                  kitchenId: 'k1',
                  kitchenName: 'مطبخ الريان',
                }),
              ]
            : action === 'kitchens.job.meat_sent'
              ? [entry('2026-12-24T07:00:00.000Z', { courierName: 'فهد' })]
              : [],
        );
      },
    });

    const events = await useCase.cookingEventsOf('order-1');

    expect(asked).toContain('cooking_job job-1 kitchens.job.rescheduled');
    expect(
      events.map(({ kind, detail, detailEn, amount, actorId, actorName }) => [
        kind,
        detail,
        detailEn,
        amount,
        actorId,
        actorName,
      ]),
    ).toEqual([
      [
        'cooking_assigned',
        'مطبخ الريان',
        'Al Rayyan Kitchen',
        null,
        'admin-1',
        undefined,
      ],
      // A driver's name is free text: no English one.
      ['cooking_meat_sent', 'فهد', undefined, null, 'admin-1', undefined],
      // The kitchen's own step: the kitchen is its actor (QA K-5).
      ['cooking_received', 'مطبخ الريان', 'K', null, null, 'مطبخ الريان'],
    ]);
    expect(await useCase.cookingEventsOf('order-2')).toEqual([]);
  });

  it('puts a reschedule before the kitchen it moved the job to, at one audit time (QA K-4)', async () => {
    const kit = buildCookingKit();
    kit.jobs.seed({
      id: 'job-1',
      orderId: 'order-1',
      kitchen: { id: 'k2', name: { ar: 'مطبخ بعيد', en: 'Far Kitchen' } },
    });
    kit.kitchens.add({
      id: 'k2',
      name: { ar: 'مطبخ بعيد', en: 'Far Kitchen' },
    });
    const at = new Date('2026-12-24T06:00:00.000Z');
    const useCase = new ReadOrderCookingEventsUseCase(kit.jobs, kit.kitchens, {
      entriesOf: () => Promise.resolve([]),
      entriesOfEntity: (_entity: string, _id: string, action: string) =>
        Promise.resolve(
          action === 'kitchens.job.reassigned'
            ? [
                {
                  at,
                  actorId: 'admin-1',
                  metadata: { kitchenId: 'k2', kitchenName: 'مطبخ بعيد' },
                },
              ]
            : action === 'kitchens.job.rescheduled'
              ? [{ at, actorId: 'admin-1', metadata: { toDate: '2026-12-27' } }]
              : [],
        ),
    });

    const events = await useCase.cookingEventsOf('order-1');

    expect(events.map(({ kind, detailEn }) => [kind, detailEn])).toEqual([
      ['cooking_rescheduled', undefined],
      ['cooking_assigned', 'Far Kitchen'],
    ]);
  });
});
