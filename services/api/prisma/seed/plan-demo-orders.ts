import { createHash } from 'node:crypto';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { SEED_CUSTOMERS } from './data/customers.constants';
import type { DemoOrder, DemoOrderStatus } from './data/demo-order.type';
import { SEED_PRODUCTS } from './data/products.constants';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** Days of history, today included. */
export const DEMO_ORDER_DAYS = 14;
const CANCEL_REASON = 'نفدت الكمية المطلوبة لدى المتجر.';

/** Published products a customer can have delivered, with their orderable sizes, by vendor key. */
const PRODUCTS = SEED_PRODUCTS.filter(
  (product) =>
    product.status === 'published' &&
    product.isAvailable &&
    product.fulfilment !== 'pickup',
).map((product) => ({
  key: product.key,
  vendor: product.vendor,
  sizes: product.sizes
    .map((size, position) => ({ position, available: size.isAvailable }))
    .filter((size) => size.available !== false)
    .map((size) => size.position),
}));
const VENDORS = [...new Set(PRODUCTS.map((product) => product.vendor))];
/** Seeded customers with a name and a default address (Makkah or Taif). */
const CUSTOMERS = SEED_CUSTOMERS.filter(
  (customer) =>
    customer.fullName !== null &&
    customer.addresses.some((address) => address.isDefault),
).map((customer) => customer.user);
/**
 * The development customer (0500000001) signs in on the demo, so its «طلباتي» stays short:
 * only the first order of these days back gets it, 3 days or more ago, so each is
 * finished (delivered, or cancelled) at any hour of the run. Every other order goes to
 * the other seeded customers.
 */
const DEV_CUSTOMER = 'dev-customer';
const DEV_CUSTOMER_DAYS_BACK = [13, 10, 6, 3];
const OTHER_CUSTOMERS = CUSTOMERS.filter(
  (customer) => customer !== DEV_CUSTOMER,
);

/**
 * The demo order history (issue #365): 10 to 18 delivery orders on each of the last 14
 * Riyadh days before `now`, today included, over the seeded vendors' published products
 * at their seeded prices and the seeded customers. Everything but `now` comes from each
 * order's key, so a run on the same day plans the same orders; a later day plans the
 * new days too. Each order follows the state machine (new, confirmed, preparing, ready,
 * picked up, out for delivery, delivered; or new then cancelled by the store, about 8%),
 * cut at `now`: past days end mostly delivered (about 10% a day late), today's are still
 * on their way. Today's orders are placed between midnight and `now`; nothing is due
 * after today, so no future day's capacity is involved.
 */
export function planDemoOrders(now: Date): DemoOrder[] {
  const today = RiyadhCalendar.dateOf(now);
  const orders: DemoOrder[] = [];
  for (let back = DEMO_ORDER_DAYS - 1; back >= 0; back -= 1) {
    const date = RiyadhCalendar.addDays(today, -back);
    const count = 10 + pick(`count:${date}`, 9);
    for (let slot = 0; slot < count; slot += 1) {
      const customer =
        slot === 0 && DEV_CUSTOMER_DAYS_BACK.includes(back)
          ? DEV_CUSTOMER
          : (OTHER_CUSTOMERS[
              pick(`customer:${date}:${slot}`, OTHER_CUSTOMERS.length)
            ] ?? DEV_CUSTOMER);
      orders.push(
        planOrder(`${date}:${slot}`, date, slot, count, now, today, customer),
      );
    }
  }
  return orders;
}

function planOrder(
  key: string,
  date: string,
  slot: number,
  count: number,
  now: Date,
  today: string,
  customer: string,
): DemoOrder {
  const start = RiyadhCalendar.startOf(date).getTime();
  const placedAt = new Date(
    date === today
      ? start + ((now.getTime() - start) * (slot + 1)) / (count + 1)
      : start + 8 * HOUR + pick(`placed:${key}`, 14 * 60) * MINUTE,
  );
  const morning = RiyadhCalendar.minuteOfDay(placedAt) < 12 * 60;
  const nextDay = RiyadhCalendar.addDays(date, 1);
  const fulfilmentDate =
    date === today || (morning && pick(`same-day:${key}`, 2) === 0)
      ? date
      : nextDay;
  const fulfilmentStart = RiyadhCalendar.startOf(fulfilmentDate).getTime();

  const steps: [DemoOrderStatus, number][] = [['new', placedAt.getTime()]];
  if (pick(`cancel:${key}`, 100) < 8) {
    steps.push(['cancelled', placedAt.getTime() + 20 * MINUTE]);
  } else {
    const confirmed = placedAt.getTime() + 15 * MINUTE;
    const preparing = Math.max(
      confirmed + 30 * MINUTE,
      fulfilmentStart + 8 * HOUR,
    );
    const ready = preparing + 2 * HOUR;
    const pickedUp = ready + 30 * MINUTE;
    const out = pickedUp + 15 * MINUTE;
    const late = pick(`late:${key}`, 10) === 0;
    steps.push(
      ['confirmed', confirmed],
      ['preparing', preparing],
      ['ready', ready],
      ['picked_up', pickedUp],
      ['out_for_delivery', out],
      [
        'delivered',
        late
          ? RiyadhCalendar.startOf(
              RiyadhCalendar.addDays(fulfilmentDate, 1),
            ).getTime() +
            11 * HOUR
          : out + (40 + pick(`ride:${key}`, 50)) * MINUTE,
      ],
    );
  }
  const done = steps.filter(([, at]) => at <= now.getTime());
  const history = done.map(([to, at], index) => ({
    from: index === 0 ? null : (done[index - 1]?.[0] ?? null),
    to,
    at: new Date(at),
  }));
  const last = history.at(-1)?.to ?? 'new';

  const vendor = VENDORS[pick(`vendor:${key}`, VENDORS.length)] ?? 'platform';
  const products = PRODUCTS.filter((product) => product.vendor === vendor);
  const lines = Array.from(
    { length: 1 + pick(`lines:${key}`, Math.min(2, products.length)) },
    (_, index) => {
      const product =
        products[
          (pick(`product:${key}`, products.length) + index) % products.length
        ];
      if (product === undefined) {
        throw new Error(`Seed vendor ${vendor} has no deliverable product`);
      }
      return {
        product: product.key,
        sizePosition:
          product.sizes[pick(`size:${key}:${index}`, product.sizes.length)] ??
          0,
        quantity: 1 + pick(`quantity:${key}:${index}`, 2),
      };
    },
  );
  return {
    key,
    vendor,
    customer,
    lines,
    placedAt,
    fulfilmentDate,
    history,
    cancelReason: last === 'cancelled' ? CANCEL_REASON : null,
  };
}

/** A whole number from 0 to `below - 1`, the same for the same `name` on every run. */
function pick(name: string, below: number): number {
  return createHash('sha1').update(name).digest().readUInt32BE(0) % below;
}
