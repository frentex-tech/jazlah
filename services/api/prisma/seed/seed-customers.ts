import { CUSTOMER_LIMITS } from '@modules/customers';
import { SEED_CUSTOMERS } from './data/customers.constants';
import { RETIRED_ADDRESS_POINTS } from './data/retired-address-points.constants';
import type { SeedCustomer } from './data/seed-customer.type';
import { pickId } from './pick-id';
import type { SeedContext } from './seed-context.type';
import { seedTime } from './seed-time';

/**
 * Each seeded customer's profile, saved addresses and marketing consent history, in one
 * transaction per customer, under the lock on the user's row (UsersService.lockForWrite,
 * as the customers module writes). The profile and the consent history are written only
 * when the customer has none yet, so what a developer changed stays and the insert-only
 * history is never touched once it exists.
 *
 * The addresses converge (convergeAddresses), so a database seeded before the demo moved
 * to Makkah and Taif ends on the new ones without a reset.
 */
export async function seedCustomers(
  context: SeedContext,
  users: ReadonlyMap<string, string>,
): Promise<void> {
  for (const [index, customer] of SEED_CUSTOMERS.entries()) {
    await seedCustomer(
      context,
      customer,
      index,
      pickId(users, customer.user, 'user'),
    );
  }
}

async function seedCustomer(
  context: SeedContext,
  customer: SeedCustomer,
  index: number,
  userId: string,
): Promise<void> {
  const { db, transactions, tally } = context;
  const base = 120 + index * 10;
  const done = await transactions.run(async () => {
    // The root lock of a customer's data, as the customers module takes it.
    if ((await context.users.lockForWrite(userId)) === null) {
      throw new Error(
        `Seed customer ${customer.user} was deleted during the seed`,
      );
    }
    const profile = await db.client.customerProfile.createMany({
      data: [
        {
          userId,
          fullName: customer.fullName,
          email: customer.email,
          preferredLanguage: customer.preferredLanguage,
          createdAt: seedTime(base),
        },
      ],
      skipDuplicates: true,
    });

    const addresses = await convergeAddresses(context, customer, userId, base);

    const hasConsents =
      (await db.client.consentRecord.count({
        where: { userId, kind: 'marketing' },
      })) > 0;
    if (!hasConsents && customer.marketingConsents.length > 0) {
      await db.client.consentRecord.createMany({
        data: customer.marketingConsents.map((granted, position) => ({
          userId,
          kind: 'marketing',
          granted,
          sequence: position + 1,
          source: 'customer',
          createdAt: seedTime(base + 5 + position),
        })),
      });
    }
    return {
      profile: profile.count === 1,
      addresses,
      consents: hasConsents ? 0 : customer.marketingConsents.length,
    };
  });
  tally.one('customer profiles', done.profile);
  tally.add(
    'customer addresses',
    done.addresses,
    customer.addresses.length - done.addresses,
  );
  tally.add(
    'consent records',
    done.consents,
    customer.marketingConsents.length - done.consents,
  );
}

/**
 * One customer's seeded addresses, matched by city and district: deletes the rows at a
 * retired seed point that no order refers to (orders keep their address snapshot, but the
 * seed never takes their link away; a referenced one stays and is reported), adds each
 * seeded address the customer lacks, and makes the seeded default the default when the
 * current one is none of the seeded addresses. Never past the limit of ten (then it adds
 * nothing and reports it); one default at a time (cleared before set). A second run
 * finds everything in place and writes nothing. Returns how many rows it created.
 */
async function convergeAddresses(
  context: SeedContext,
  customer: SeedCustomer,
  userId: string,
  base: number,
): Promise<number> {
  const { db, tally } = context;
  const atRetiredPoint = RETIRED_ADDRESS_POINTS.map((point) => ({
    latitude: point.latitude,
    longitude: point.longitude,
  }));
  const removed = await db.client.customerAddress.deleteMany({
    where: { userId, orders: { none: {} }, OR: atRetiredPoint },
  });
  if (removed.count > 0) {
    tally.note(
      `${customer.user}: ${removed.count} retired Riyadh address(es) deleted`,
    );
  }
  const kept = await db.client.customerAddress.count({
    where: { userId, OR: atRetiredPoint },
  });
  if (kept > 0) {
    tally.note(
      `${customer.user}: ${kept} retired Riyadh address(es) kept: an order refers to them`,
    );
  }

  const rows = await db.client.customerAddress.findMany({
    where: { userId },
    select: { id: true, city: true, district: true, isDefault: true },
  });
  const present = new Set(rows.map(placeOf));
  const missing = customer.addresses
    .map((address, position) => ({ address, position }))
    .filter(({ address }) => !present.has(placeOf(address)));
  if (rows.length + missing.length > CUSTOMER_LIMITS.addresses) {
    tally.note(
      `${customer.user}: ${missing.length} seeded address(es) not added: past the limit of ${CUSTOMER_LIMITS.addresses}`,
    );
    return 0;
  }
  if (missing.length > 0) {
    await db.client.customerAddress.createMany({
      data: missing.map(({ address, position }) => ({
        userId,
        ...address,
        // Set below, once: the partial unique index allows one default at a time.
        isDefault: false,
        createdAt: seedTime(base + 1 + position),
      })),
    });
  }

  const seededDefault = customer.addresses.find((address) => address.isDefault);
  const seededPlaces = new Set(customer.addresses.map(placeOf));
  const current = rows.find((row) => row.isDefault);
  if (
    seededDefault !== undefined &&
    (current === undefined || !seededPlaces.has(placeOf(current)))
  ) {
    const target = await db.client.customerAddress.findFirst({
      where: {
        userId,
        city: seededDefault.city,
        district: seededDefault.district,
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    if (target !== null) {
      await db.client.customerAddress.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
      await db.client.customerAddress.update({
        where: { id: target.id },
        data: { isDefault: true },
      });
    }
  }
  return missing.length;
}

/** Where an address is, for matching a saved one to a seeded one. */
function placeOf(
  address: Readonly<{ city: string | null; district: string | null }>,
): string {
  return `${address.city ?? ''}|${address.district ?? ''}`;
}
