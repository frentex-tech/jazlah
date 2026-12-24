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
    const useCase = new ReadOrderCookingEventsUseCase(kit.jobs, {
      entriesOf: () => Promise.resolve([]),
      entriesOfEntity: (entity: string, id: string, action: string) => {
        asked.push(`${entity} ${id} ${action}`);
        return Promise.resolve(
          action === 'kitchens.job.assigned'
            ? [
                entry('2026-12-24T06:00:00.000Z', {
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
      events.map(({ kind, detail, amount }) => [kind, detail, amount]),
    ).toEqual([
      ['cooking_assigned', 'مطبخ الريان', null],
      ['cooking_meat_sent', 'فهد', null],
      ['cooking_received', 'مطبخ الريان', null],
    ]);
    expect(await useCase.cookingEventsOf('order-2')).toEqual([]);
  });
});
