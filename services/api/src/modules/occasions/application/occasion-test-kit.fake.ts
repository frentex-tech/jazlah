import { FixedClock } from '@common/time/fixed-clock.fake';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { DEFAULT_OCCASION_SETTINGS } from '../domain/default-occasion-settings.constants';
import { FixedOccasionActorNames } from '../domain/fakes/fixed-occasion-actor-names.fake';
import { FixedOccasionAddresses } from '../domain/fakes/fixed-occasion-addresses.fake';
import { FixedOccasionCatalog } from '../domain/fakes/fixed-occasion-catalog.fake';
import { FixedOccasionOperations } from '../domain/fakes/fixed-occasion-operations.fake';
import { FixedOccasionPickupPoints } from '../domain/fakes/fixed-occasion-pickup-points.fake';
import { InMemoryOccasionLinkedAnimals } from '../domain/fakes/in-memory-occasion-linked-animals.fake';
import { InMemoryOccasionOrders } from '../domain/fakes/in-memory-occasion-orders.fake';
import { InMemoryOccasionPayments } from '../domain/fakes/in-memory-occasion-payments.fake';
import { RecordedOccasionOrderDesk } from '../domain/fakes/recorded-occasion-order-desk.fake';
import { InMemoryOccasionDayBookings } from '../domain/fakes/in-memory-occasion-day-bookings.fake';
import { InMemoryOccasionRequests } from '../domain/fakes/in-memory-occasion-requests.fake';
import { InMemoryOccasionSettings } from '../domain/fakes/in-memory-occasion-settings.fake';
import { InMemoryOccasionTypes } from '../domain/fakes/in-memory-occasion-types.fake';
import { RecordedOccasionNotices } from '../domain/fakes/recorded-occasion-notices.fake';
import { openOccasionRequest } from '../domain/open-occasion-request';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionDraftCommand } from './occasion-draft-command.type';
import { PrepareOccasionDraftUseCase } from './prepare-occasion-draft.use-case';
import { toOccasionRequestDraft } from './to-occasion-request-draft';

/** The ids and names the kit's fakes know. */
export const OCCASION_KIT = {
  userId: 'user-1',
  otherUserId: 'user-2',
  typeId: '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10',
  naemiId: 'a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607',
  sizeId: '5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7',
  cutId: 'c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
  homeId: 'c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f',
  farId: 'f0f0f0f0-0a4b-4c5d-9e6f-7a8b9c0d1e2f',
  otherHomeId: 'e0e0e0e0-0a4b-4c5d-9e6f-7a8b9c0d1e2f',
} as const;

/**
 * The occasion use cases' collaborators in memory (unit tests only), at 2027-01-04
 * 09:00 UTC (12:00 in Riyadh), with the contract's Ex A: one product «خروف نعيمي» at
 * 150,000 a carcass (size 140,000 + cut 5,000 + vacuum 5,000), delivery 2,500, the
 * default settings offering it, 3 lead days. A spec passes a replaying idempotency
 * double to test repeats; by default every run is a first run.
 */
export function occasionTestKit(
  idempotency: Pick<IdempotencyRunner, 'runOnce'> = {
    runOnce: (_operation, _key, work) => work(),
  },
) {
  const k = OCCASION_KIT;
  const clock = new FixedClock(new Date('2027-01-04T09:00:00Z'));
  const requests = new InMemoryOccasionRequests();
  const settings = new InMemoryOccasionSettings({
    ...DEFAULT_OCCASION_SETTINGS,
    productIds: [k.naemiId],
  });
  const types = new InMemoryOccasionTypes();
  const bookings = new InMemoryOccasionDayBookings();
  const operations = new FixedOccasionOperations();
  const address = {
    label: 'البيت',
    city: 'الرياض',
    district: 'الياسمين',
    text: 'الرياض، الياسمين، شارع 12',
    latitude: 24.82,
    longitude: 46.64,
  };
  const addresses = new FixedOccasionAddresses({
    [k.homeId]: { userId: k.userId, address, isCovered: true },
    [k.farId]: { userId: k.userId, address, isCovered: false },
    [k.otherHomeId]: { userId: k.otherUserId, address, isCovered: true },
  });
  const catalog = new FixedOccasionCatalog({
    [k.naemiId]: {
      unitHalalas: 150_000,
      firstCuttingStyleId: k.cutId,
      firstPackaging: 'vacuum',
      names: {
        name: { ar: 'خروف نعيمي', en: 'Naemi lamb' },
        imageUrl: 'https://cdn.jazla-sa.com/p/naemi.jpg',
        size: {
          id: k.sizeId,
          approxWeightGrams: 18_000,
          tag: { ar: 'وسط', en: 'Medium' },
        },
        cutting: { id: k.cutId, name: { ar: 'تقطيع ثلاجة', en: 'Fridge cut' } },
        exclusions: [],
        cookDish: null,
      },
    },
  });
  const pickupPoints = new FixedOccasionPickupPoints();
  const names = new FixedOccasionActorNames({ [k.userId]: 'أبو خالد' });
  const notices = new RecordedOccasionNotices();
  const orders = new InMemoryOccasionOrders();
  const linkedAnimals = new InMemoryOccasionLinkedAnimals();
  const desk = new RecordedOccasionOrderDesk(orders);
  const payments = new InMemoryOccasionPayments(orders);
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  const prepare = new PrepareOccasionDraftUseCase(
    types,
    settings,
    operations,
    bookings,
    addresses,
    catalog,
  );
  /** Ex A's `POST` body: 2 × نعيمي on 2027-01-14, 12:00–14:00, delivered home. */
  const command: OccasionDraftCommand = {
    userId: k.userId,
    typeId: k.typeId,
    hostName: 'أبو خالد',
    guestCount: 60,
    eventDate: '2027-01-14',
    window: { start: '12:00', end: '14:00' },
    fulfilment: 'delivery',
    addressId: k.homeId,
    locationNote: null,
    notes: null,
    lines: [
      {
        productId: k.naemiId,
        sizeId: k.sizeId,
        quantity: 2,
        cuttingStyleId: null,
        packaging: null,
        exclusionItemIds: [],
        cookDishId: null,
      },
    ],
  };
  /** Stores Ex A as `POST` would (auto `quoted`), then applies `changes`. */
  const seed = async (
    changes: Partial<OccasionRequest> = {},
    body: Partial<OccasionDraftCommand> = {},
  ): Promise<OccasionRequest> => {
    const full = { ...command, ...body };
    const prepared = await prepare.execute(full, clock.now());
    const created = await requests.create(
      openOccasionRequest(
        toOccasionRequestDraft(full, prepared),
        prepared.settings,
        clock.now(),
      ),
    );
    const changed = { ...created, ...changes };
    requests.requests = requests.requests.map((r) =>
      r.id === created.id ? changed : r,
    );
    return changed;
  };
  return {
    clock,
    requests,
    settings,
    types,
    bookings,
    operations,
    addresses,
    catalog,
    pickupPoints,
    names,
    notices,
    orders,
    linkedAnimals,
    desk,
    payments,
    transactions,
    idempotency,
    prepare,
    command,
    seed,
  };
}
