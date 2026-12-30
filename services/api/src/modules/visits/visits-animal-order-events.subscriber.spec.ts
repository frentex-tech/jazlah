import type { Queue } from 'bullmq';
import { OrderStatusChangedEvent } from '@modules/orders';
import { VisitsAnimalOrderEventsSubscriber } from './visits-animal-order-events.subscriber';

/** Keeps one job per id, as BullMQ ignores an add whose id it still holds. */
function recordingQueue() {
  const jobs = new Map<string, unknown>();
  const queue = {
    add: (_name: string, data: unknown, options: { jobId: string }) => {
      if (!jobs.has(options.jobId)) jobs.set(options.jobId, data);
      return Promise.resolve();
    },
  };
  // a unit test's partial double: the subscriber calls only `add`
  return { jobs, queue: queue as unknown as Queue };
}

const event = (
  orderId: string,
  to: OrderStatusChangedEvent['to'],
  orderType: OrderStatusChangedEvent['orderType'] = 'carcass',
) =>
  new OrderStatusChangedEvent(
    orderId,
    'vendor-1',
    'user-1',
    'confirmed',
    to,
    'system',
    new Date('2027-01-04T09:00:00Z'),
    orderType,
  );

it('adds one job per carcass order slaughter, delivery or cancel, even when the event repeats', async () => {
  const { jobs, queue } = recordingQueue();
  const subscriber = new VisitsAnimalOrderEventsSubscriber(queue);
  await subscriber.onOrderStatusChanged(event('order-1', 'cancelled'));
  await subscriber.onOrderStatusChanged(event('order-1', 'cancelled'));
  await subscriber.onOrderStatusChanged(event('order-2', 'preparing'));
  await subscriber.onOrderStatusChanged(event('order-3', 'ready'));
  await subscriber.onOrderStatusChanged(
    event('order-4', 'delivered', 'ready_meat'),
  );
  // An occasion order may carry a linked animal (P5A2-1).
  await subscriber.onOrderStatusChanged(
    event('order-5', 'preparing', 'occasion'),
  );
  expect([...jobs.values()]).toEqual([
    { orderId: 'order-1', to: 'cancelled' },
    { orderId: 'order-2', to: 'preparing' },
    { orderId: 'order-5', to: 'preparing' },
  ]);
});
