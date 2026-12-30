import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { AnimalProduct } from '../domain/animal-product.type';
import { FixedReservedAnimalCatalog } from '../domain/fakes/fixed-reserved-animal-catalog.fake';
import { FixedReservedAnimalCustomers } from '../domain/fakes/fixed-reserved-animal-customers.fake';
import { FixedReservedAnimalOrders } from '../domain/fakes/fixed-reserved-animal-orders.fake';
import { FixedReservedAnimalPaymentViews } from '../domain/fakes/fixed-reserved-animal-payment-views.fake';
import { FixedReservedAnimalPhotos } from '../domain/fakes/fixed-reserved-animal-photos.fake';
import { FixedReservedAnimalSettings } from '../domain/fakes/fixed-reserved-animal-settings.fake';
import { FixedReservedAnimalVendors } from '../domain/fakes/fixed-reserved-animal-vendors.fake';
import { FixedVisitBookingReader } from '../domain/fakes/fixed-visit-booking-reader.fake';
import { InMemoryReservedAnimals } from '../domain/fakes/in-memory-reserved-animals.fake';
import { InMemoryVisitSchedule } from '../domain/fakes/in-memory-visit-schedule.fake';
import { RecordedAnimalDepositRefunds } from '../domain/fakes/recorded-animal-deposit-refunds.fake';
import { RecordedAnimalNotices } from '../domain/fakes/recorded-animal-notices.fake';
import { RecordedVisitEarnings } from '../domain/fakes/recorded-visit-earnings.fake';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import { ReservedAnimalViewLoader } from './reserved-animal-view-loader';

/** Ids and the instant the reserved-animal use case tests share (unit tests only). */
export const KIT = {
  vendor: 'vendor-1',
  otherVendor: 'vendor-2',
  customer: 'user-1',
  otherCustomer: 'user-2',
  staff: 'staff-1',
  booking: 'booking-1',
  product: 'product-1',
  size: 'size-1',
  photo: 'photo-1',
  now: new Date('2026-12-28T09:00:00.000Z'),
} as const;

/** The fakes behind the reserved-animal use cases, seeded with one vendor, customer, booking, product and photo. */
export function reservedAnimalsKit() {
  const product: AnimalProduct = {
    id: KIT.product,
    name: { ar: 'نعيمي', en: 'Naimi' },
    imageUrl: null,
    sizes: [
      {
        id: KIT.size,
        name: { ar: 'جذع', en: 'Jadha' },
        approxWeightGrams: 12_000,
        tag: { ar: 'جذع', en: 'Jadha' },
      },
    ],
  };
  const catalog = new FixedReservedAnimalCatalog();
  catalog.carcass.set(KIT.vendor, [product]);
  catalog.all.push(product);
  const vendors = new FixedReservedAnimalVendors();
  vendors.vendors.push({
    id: KIT.vendor,
    name: { ar: 'مزرعة', en: 'Farm' },
    isPlatform: false,
  });
  const customers = new FixedReservedAnimalCustomers();
  customers.customers.push({
    id: KIT.customer,
    name: 'Test Customer',
    phone: '+966500000001',
  });
  const bookings = new FixedVisitBookingReader();
  bookings.bookings.push({
    id: KIT.booking,
    number: 1001,
    vendorId: KIT.vendor,
    userId: KIT.customer,
    status: 'checked_in',
    feeHalalas: 5000,
    feeCreditHalalas: 5000,
  });
  const photos = new FixedReservedAnimalPhotos();
  photos.files.push({
    id: KIT.photo,
    ownerId: KIT.staff,
    purpose: 'visits.animal-photo',
    isReady: true,
  });
  /** Visits are on for both vendors, so another vendor's call reaches the ownership check. */
  const schedule = new InMemoryVisitSchedule();
  schedule.addVendor({ vendorId: KIT.vendor });
  schedule.addVendor({ vendorId: KIT.otherVendor });
  const orders = new FixedReservedAnimalOrders();
  const payments = new FixedReservedAnimalPaymentViews();
  const animals = new InMemoryReservedAnimals();
  /** The `occasions` flag and the customer's linkable occasion request ids the views read (`link_occasion`). */
  const occasionLinks = { flagOn: true, openRequestIds: [] as string[] };
  const views = new ReservedAnimalViewLoader(
    catalog,
    vendors,
    customers,
    photos,
    orders,
    payments,
    { isEnabled: () => Promise.resolve(occasionLinks.flagOn) },
    { execute: () => Promise.resolve([...occasionLinks.openRequestIds]) },
    // Nothing to release unless a test says so (release-expired-animal-orders.use-case.spec.ts).
    { execute: (animals) => Promise.resolve(animals) },
  );
  return {
    catalog,
    vendors,
    customers,
    bookings,
    photos,
    orders,
    payments,
    animals,
    views,
    occasionLinks,
    schedule,
    settings: new FixedReservedAnimalSettings(),
    notices: new RecordedAnimalNotices(),
    earnings: new RecordedVisitEarnings(),
    refunds: new RecordedAnimalDepositRefunds(),
    clock: new FixedClock(KIT.now),
    transactions: { run: <T>(work: () => Promise<T>) => work() },
  };
}

/** Stores an animal of the kit's vendor and customer, registered at `KIT.now`, then `change` applied. */
export async function seedAnimal(
  animals: InMemoryReservedAnimals,
  change: (animal: ReservedAnimal) => ReservedAnimal = (a) => a,
  deposit = 50_000,
): Promise<ReservedAnimal> {
  const created = await animals.create(
    ReservedAnimalStateMachine.register(
      {
        bookingId: KIT.booking,
        vendorId: KIT.vendor,
        userId: KIT.customer,
        productId: KIT.product,
        sizeId: KIT.size,
        tagNumber: `SA-${animals.animals.length + 1}`,
        weightKg: null,
        ageMonths: null,
        photoMediaId: null,
        agreedPrice: Money.of(210_000),
        deposit: Money.of(deposit),
        bookingFeeCredit: Money.zero(),
        depositPayHours: 48,
      },
      KIT.now,
    ),
  );
  return animals.save(change(created));
}
