import type { Queue } from 'bullmq';
import { OrderStatusChangedEvent } from '@modules/orders';
import { OccasionOrderEventsSubscriber } from './occasion-order-events.subscriber';

/** Keeps one job per id, as BullMQ ignores an add whose id it still holds. */
function recordingQueue() {
  const jobs = new Map<string, { name: string; data: unknown }>();
  const queue = {
    add: (name: string, data: unknown, options: { jobId: string }) => {
      if (!jobs.has(options.jobId)) jobs.set(options.jobId, { name, data });
      return Promise.resolve();
    },
  };
  // a unit test's partial double: the subscriber calls only `add`
  return { jobs, queue: queue as unknown as Queue };
}

const at = new Date('2027-01-04T09:00:00Z');

it('adds one job per occasion order cancel or delivery, keyed by the order, and ignores the rest', async () => {
  const { jobs, queue } = recordingQueue();
  const subscriber = new OccasionOrderEventsSubscriber(queue);
  const cancelled = new OrderStatusChangedEvent(
    'order-1',
    'vendor-1',
    'user-1',
    'new',
    'cancelled',
    'customer',
    at,
    'occasion',
  );
  await subscriber.onOrderStatusChanged(cancelled);
  await subscriber.onOrderStatusChanged(cancelled);
  await subscriber.onOrderStatusChanged(
    new OrderStatusChangedEvent(
      'order-2',
      'vendor-1',
      'user-1',
      'out_for_delivery',
      'delivered',
      'vendor',
      at,
      'occasion',
    ),
  );
  await subscriber.onOrderStatusChanged(
    new OrderStatusChangedEvent(
      'order-3',
      'vendor-1',
      'user-1',
      'new',
      'cancelled',
      'customer',
      at,
      'ready_meat',
    ),
  );
  await subscriber.onOrderStatusChanged(
    new OrderStatusChangedEvent(
      'order-4',
      'vendor-1',
      'user-1',
      'new',
      'confirmed',
      'vendor',
      at,
      'occasion',
    ),
  );
  expect([...jobs.values()]).toEqual([
    {
      name: 'follow-order',
      data: {
        orderId: 'order-1',
        from: 'new',
        to: 'cancelled',
        actorType: 'customer',
      },
    },
    {
      name: 'follow-order',
      data: {
        orderId: 'order-2',
        from: 'out_for_delivery',
        to: 'delivered',
        actorType: 'vendor',
      },
    },
  ]);
});

it('adds one job per occasion order return, keyed by the order apart from its cancel', async () => {
  const { jobs, queue } = recordingQueue();
  const subscriber = new OccasionOrderEventsSubscriber(queue);
  const returned = new OrderStatusChangedEvent(
    'order-1',
    'vendor-1',
    'user-1',
    'delivery_failed',
    'returned',
    'admin',
    at,
    'occasion',
  );
  await subscriber.onOrderStatusChanged(returned);
  await subscriber.onOrderStatusChanged(returned);
  expect([...jobs.entries()]).toEqual([
    [
      expect.stringContaining('occasion-return') as string,
      {
        name: 'follow-order',
        data: {
          orderId: 'order-1',
          from: 'delivery_failed',
          to: 'returned',
          actorType: 'admin',
        },
      },
    ],
  ]);
});
