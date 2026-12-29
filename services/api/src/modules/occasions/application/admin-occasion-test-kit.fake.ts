import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { DEFAULT_OCCASION_SETTINGS } from '../domain/default-occasion-settings.constants';
import { FixedOccasionActorNames } from '../domain/fakes/fixed-occasion-actor-names.fake';
import { FixedOccasionCustomers } from '../domain/fakes/fixed-occasion-customers.fake';
import { FixedOccasionOperations } from '../domain/fakes/fixed-occasion-operations.fake';
import { InMemoryOccasionDayBookings } from '../domain/fakes/in-memory-occasion-day-bookings.fake';
import { InMemoryOccasionLinkedAnimals } from '../domain/fakes/in-memory-occasion-linked-animals.fake';
import { InMemoryOccasionOrders } from '../domain/fakes/in-memory-occasion-orders.fake';
import { FixedOccasionPickupPoints } from '../domain/fakes/fixed-occasion-pickup-points.fake';
import { InMemoryOccasionRequests } from '../domain/fakes/in-memory-occasion-requests.fake';
import { InMemoryOccasionSettings } from '../domain/fakes/in-memory-occasion-settings.fake';
import { RecordedOccasionOrderDesk } from '../domain/fakes/recorded-occasion-order-desk.fake';
import { RecordedOccasionNotices } from '../domain/fakes/recorded-occasion-notices.fake';
import type { NewOccasionRequestLine } from '../domain/new-occasion-request-line.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import { openOccasionRequest } from '../domain/open-occasion-request';

/** 2027-01-04 09:00 UTC, when the kit's clock starts and its requests are made. */
export const ADMIN_KIT_NOW = new Date('2027-01-04T09:00:00.000Z');

/**
 * The admin occasion use cases' collaborators in memory (unit tests only): customer-1
 * (خالد) and admin-1 (سارة), and `open` to store a
 * request as `POST` decides it (2 × 150,000 + 2,500 delivery is quoted automatically;
 * more than 5 carcasses waits for a quote).
 */
/** Runs work every time (a spec that repeats a key passes a replaying one). */
const idempotencyOnce: Pick<IdempotencyRunner, 'runOnce'> = {
  runOnce: (_operation, _key, work) => work(),
};

export function adminOccasionTestKit() {
  const clock = new FixedClock(ADMIN_KIT_NOW);
  const requests = new InMemoryOccasionRequests();
  const settings = new InMemoryOccasionSettings();
  const orders = new InMemoryOccasionOrders();
  const linkedAnimals = new InMemoryOccasionLinkedAnimals();
  const line = (quantity: number): NewOccasionRequestLine => ({
    productId: 'product-1',
    sizeId: 'size-1',
    quantity,
    cuttingStyleId: null,
    packaging: null,
    exclusionItemIds: [],
    cookDishId: null,
    estimateUnit: Money.of(150_000),
    unit: Money.of(150_000),
    cookExtraPerUnit: Money.zero(),
    names: {
      name: { ar: 'خروف نعيمي', en: 'Naemi lamb' },
      imageUrl: null,
      size: { id: 'size-1', approxWeightGrams: 18000, tag: null },
      cutting: null,
      exclusions: [],
      cookDish: null,
    },
  });
  const open = (
    quantity: number,
    over: Partial<{ eventDate: string; createdAt: Date }> = {},
  ): Promise<OccasionRequest> =>
    requests.create(
      openOccasionRequest(
        {
          userId: 'customer-1',
          typeId: requests.types[0]?.id ?? '',
          hostName: 'أبو خالد',
          guestCount: 60,
          eventDate: over.eventDate ?? '2027-01-14',
          window: { start: '12:00', end: '14:00' },
          fulfilment: 'delivery',
          address: {
            label: 'البيت',
            city: 'الرياض',
            district: 'الياسمين',
            text: 'الرياض، الياسمين',
            latitude: 24.82,
            longitude: 46.64,
          },
          savedAddressId: 'address-1',
          locationNote: null,
          notes: null,
          lines: [line(quantity)],
          delivery: Money.of(2_500),
        },
        DEFAULT_OCCASION_SETTINGS,
        over.createdAt ?? clock.now(),
      ),
    );
  return {
    clock,
    requests,
    settings,
    open,
    audit: new InMemoryAuditLog(),
    notices: new RecordedOccasionNotices(),
    customers: new FixedOccasionCustomers(),
    names: new FixedOccasionActorNames({
      'customer-1': 'خالد',
      'admin-1': 'سارة',
    }),
    pickupPoints: new FixedOccasionPickupPoints(),
    orders,
    linkedAnimals,
    desk: new RecordedOccasionOrderDesk(orders),
    operations: new FixedOccasionOperations(),
    transactions: { run: <T>(work: () => Promise<T>) => work() },
    bookings: new InMemoryOccasionDayBookings(),
    idempotency: idempotencyOnce,
  };
}
