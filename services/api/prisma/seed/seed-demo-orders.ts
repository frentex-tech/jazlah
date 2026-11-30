import { Money } from '@common/money/money';
import { VAT_IN_GROSS } from '@common/money/vat.constants';
import { normalizeSaudiMobileNumber } from '@common/phone/normalize-saudi-mobile-number';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { formatOrderNumber } from '@modules/orders';
import { SEED_CUSTOMERS } from './data/customers.constants';
import type { DemoOrder } from './data/demo-order.type';
import { SEED_PRODUCTS } from './data/products.constants';
import { SEED_USERS } from './data/users.constants';
import { pickId } from './pick-id';
import { planDemoOrders } from './plan-demo-orders';
import { productSizeId } from './product-size-id';
import type { SeedContext } from './seed-context.type';
import { seedId } from './seed-id';

/** A flat delivery fee for the demo orders, 25 SAR. */
const DELIVERY_FEE = Money.of(2_500);
const WINDOW = { start: '16:00', end: '20:00' } as const;

/**
 * The demo order history for the dashboard (issue #365, planDemoOrders), each order
 * created only when its seedId (`demo-order:<day>:<slot>`) is free, in one transaction
 * with its lines and history: a second run the same day creates nothing, a run on a
 * later day adds that day's orders. An order's number is taken from the day's
 * `order_number_counters` row exactly as the orders module takes it (one atomic upsert),
 * so a real order placed later that day gets the next number and never a seeded one.
 * Cash on delivery (no payment row), no coupon (no redemption), no wallet, and no
 * `day_capacities` write: nothing is due after today, and the demo orders take no real
 * capacity. No saved address link (the snapshot only), so a demo order never locks an
 * address. `owners` maps each vendor key to the user who moves its orders (the platform's: the admin).
 */
export async function seedDemoOrders(
  context: SeedContext,
  users: ReadonlyMap<string, string>,
  vendorIds: ReadonlyMap<string, string>,
  owners: ReadonlyMap<string, string>,
  now: Date,
): Promise<void> {
  const { db, transactions, tally } = context;
  const planned = planDemoOrders(now);
  const ids = planned.map((order) => seedId(`demo-order:${order.key}`));
  const existing = new Set(
    (
      await db.client.order.findMany({
        where: { id: { in: ids } },
        select: { id: true },
      })
    ).map((row) => row.id),
  );
  const vendors = new Map(
    (
      await db.client.vendor.findMany({
        where: { id: { in: [...vendorIds.values()] } },
        select: {
          id: true,
          nameAr: true,
          nameEn: true,
          contactPhone: true,
          latitude: true,
          longitude: true,
          city: true,
          commissionBasisPoints: true,
        },
      })
    ).map((vendor) => [vendor.id, vendor]),
  );

  let created = 0;
  for (const [index, order] of planned.entries()) {
    const id = ids[index] ?? '';
    if (existing.has(id)) {
      continue;
    }
    const vendorId = pickId(vendorIds, order.vendor, 'vendor');
    const vendor = vendors.get(vendorId);
    if (vendor === undefined) {
      throw new Error(`Seed vendor ${order.vendor} is missing`);
    }
    const data = orderData(order, {
      userId: pickId(users, order.customer, 'user'),
      vendorId,
      vendor,
      ownerId: pickId(owners, order.vendor, 'vendor owner'),
      actorType: order.vendor === 'platform' ? 'admin' : 'vendor',
    });
    await transactions.run(async () => {
      if ((await db.client.order.findUnique({ where: { id } })) !== null) {
        return;
      }
      const day = RiyadhCalendar.dateOf(order.placedAt);
      const [counter] = await db.client.$queryRaw<{ lastValue: number }[]>`
        INSERT INTO "order_number_counters" ("day", "last_value")
        VALUES (${day}::date, 1)
        ON CONFLICT ("day") DO UPDATE
          SET "last_value" = "order_number_counters"."last_value" + 1
        RETURNING "last_value" AS "lastValue"`;
      if (counter === undefined) {
        throw new Error('The order number counter answered nothing');
      }
      await db.client.order.create({
        data: {
          id,
          number: formatOrderNumber(day, counter.lastValue),
          ...data,
        },
      });
      created += 1;
    });
  }
  tally.add('demo orders', created, planned.length - created);
}

function orderData(
  order: DemoOrder,
  people: Readonly<{
    userId: string;
    vendorId: string;
    vendor: Readonly<{
      nameAr: string;
      nameEn: string;
      contactPhone: string | null;
      latitude: number | null;
      longitude: number | null;
      city: string | null;
      commissionBasisPoints: number;
    }>;
    ownerId: string;
    actorType: 'admin' | 'vendor';
  }>,
) {
  const customer = SEED_CUSTOMERS.find((c) => c.user === order.customer);
  const address = customer?.addresses.find((a) => a.isDefault);
  const phone = normalizeSaudiMobileNumber(
    SEED_USERS.find((user) => user.key === order.customer)?.phone ?? '',
  );
  if (customer?.fullName == null || address === undefined || phone === null) {
    throw new Error(`Seed customer ${order.customer} cannot order`);
  }
  const lines = order.lines.map((line, position) => {
    const product = SEED_PRODUCTS.find((p) => p.key === line.product);
    const size = product?.sizes[line.sizePosition];
    if (product === undefined || size === undefined) {
      throw new Error(`Seed product ${line.product} has no such size`);
    }
    const sizeId = productSizeId(product.key, line.sizePosition);
    const unitPrice = Money.of(size.priceHalalas);
    return {
      position,
      productId: seedId(`product:${product.key}`),
      sizeId,
      quantity: line.quantity,
      unitPriceHalalas: unitPrice.halalas,
      total: unitPrice.multiply(line.quantity),
      snapshot: {
        name: product.name,
        size: {
          id: sizeId,
          approxWeightGrams: size.approxWeightGrams,
          tag: size.tag,
        },
        cutting: null,
        exclusions: [],
      },
    };
  });
  // The order's money as priceOrder makes it, without a discount.
  const subtotal = Money.sum(lines.map((line) => line.total));
  const total = subtotal.add(DELIVERY_FEE);
  const vat = total.multiplyByFraction(
    VAT_IN_GROSS.numerator,
    VAT_IN_GROSS.denominator,
  );
  const { vendor } = people;
  return {
    userId: people.userId,
    vendorId: people.vendorId,
    status: order.history.at(-1)?.to ?? 'new',
    orderType: 'ready_meat' as const,
    fulfilmentMethod: 'delivery' as const,
    fulfilmentDate: new Date(`${order.fulfilmentDate}T00:00:00.000Z`),
    windowStart: WINDOW.start,
    windowEnd: WINDOW.end,
    paymentMethod: 'cod' as const,
    subtotalHalalas: BigInt(subtotal.halalas),
    deliveryFeeHalalas: DELIVERY_FEE.halalas,
    vatHalalas: BigInt(vat.halalas),
    totalHalalas: BigInt(total.halalas),
    commissionBasisPoints: vendor.commissionBasisPoints,
    cancelReason: order.cancelReason,
    customerName: customer.fullName,
    customerPhone: phone,
    vendorSnapshot: {
      name: { ar: vendor.nameAr, en: vendor.nameEn },
      phone: vendor.contactPhone,
      location:
        vendor.latitude === null || vendor.longitude === null
          ? null
          : { latitude: vendor.latitude, longitude: vendor.longitude },
      city: vendor.city,
    },
    addressSnapshot: {
      label: address.label,
      location: { latitude: address.latitude, longitude: address.longitude },
      city: address.city,
      district: address.district,
      street: address.street,
      building: address.building,
      shortNationalAddress: address.shortNationalAddress,
      driverInstructions: address.driverInstructions,
    },
    createdAt: order.placedAt,
    updatedAt: order.history.at(-1)?.at ?? order.placedAt,
    items: {
      create: lines.map(({ total: lineTotal, ...line }) => ({
        ...line,
        totalHalalas: BigInt(lineTotal.halalas),
      })),
    },
    history: {
      create: order.history.map((move, index) => ({
        id: seedId(`demo-order-history:${order.key}:${index}`),
        fromStatus: move.from,
        toStatus: move.to,
        actorType: index === 0 ? ('customer' as const) : people.actorType,
        actorId: index === 0 ? people.userId : people.ownerId,
        createdAt: move.at,
      })),
    },
  };
}
