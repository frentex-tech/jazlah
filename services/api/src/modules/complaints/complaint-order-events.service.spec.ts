import type { Clock } from '@common/time/clock.port';
import type { DbContext } from '@infra/database/db-context';
import type { OperationsSettings } from '@modules/settings';
import { ComplaintOrderEventsService } from './complaint-order-events.service';

const DELIVERED = new Date('2026-12-18T10:00:00Z');
const order = {
  id: 'order-1',
  history: [
    {
      from: 'out_for_delivery' as const,
      to: 'delivered' as const,
      actorType: 'admin' as const,
      actorId: 'admin-1',
      note: null,
      at: DELIVERED,
    },
  ],
};

/** The service over plain objects: the flag, a 48-hour window, one hour after delivery, and the pending complaint (or none). */
function service(
  options: { enabled?: boolean; pending?: { id: string } | null } = {},
): { service: ComplaintOrderEventsService; asked: unknown[] } {
  const asked: unknown[] = [];
  const db = {
    client: {
      complaint: {
        findFirst: (query: unknown) => {
          asked.push(query);
          return Promise.resolve(options.pending ?? null);
        },
      },
    },
  } as unknown as DbContext;
  const clock: Clock = {
    now: () => new Date(DELIVERED.getTime() + 3_600_000),
  };
  return {
    asked,
    service: new ComplaintOrderEventsService(
      db,
      {
        current: () =>
          Promise.resolve({ complaintWindowHours: 48 } as OperationsSettings),
      },
      { isEnabled: () => Promise.resolve(options.enabled ?? true) },
      clock,
    ),
  };
}

describe('ComplaintOrderEventsService.canComplainAbout', () => {
  it('is true within the window, with the flag on and no pending complaint', async () => {
    const { service: complaints, asked } = service();

    expect(await complaints.canComplainAbout(order)).toBe(true);
    expect(asked).toEqual([
      {
        where: { orderId: 'order-1', status: 'pending' },
        select: { id: true },
      },
    ]);
  });

  it('is false while `features.complaints` is off', async () => {
    expect(
      await service({ enabled: false }).service.canComplainAbout(order),
    ).toBe(false);
  });

  it('is false while the order has a pending complaint', async () => {
    expect(
      await service({
        pending: { id: 'complaint-1' },
      }).service.canComplainAbout(order),
    ).toBe(false);
  });

  it('is false for an order not received', async () => {
    expect(
      await service().service.canComplainAbout({ id: 'order-1', history: [] }),
    ).toBe(false);
  });
});
