import { pickId } from './pick-id';
import type { SeedContext } from './seed-context.type';
import { seedId } from './seed-id';
import { seedTime } from './seed-time';

/** The development kitchen's id. */
export const DEVELOPMENT_KITCHEN_ID = seedId('kitchen:development');

/** The seeded users that get kitchen access to it, with the name the invitation gives. */
const KITCHEN_USERS = [
  { user: 'dev-kitchen', name: 'مطبخ التطوير' },
  { user: 'dev-all-panels', name: 'كل اللوحات' },
] as const;

/**
 * The development kitchen (KIT-API-1), in Makkah, serving the seeded Makkah zone when
 * it still exists and cooking no dish (the seed has none), and the kitchen access of the
 * kitchen and all-panels development accounts, pointing at it through `kitchen_id`
 * (DECISIONS.md, KIT-API-1). Created once: a kitchen that exists is left as it is, as is
 * an active kitchen access (one for another kitchen is named in the summary). An access
 * the migration deactivated (it pointed at the platform vendor) is re-activated here,
 * the way an invitation re-activates it.
 */
export async function seedKitchens(
  context: Pick<SeedContext, 'db' | 'tally'>,
  users: ReadonlyMap<string, string>,
): Promise<void> {
  const { db, tally } = context;
  const kitchen = await db.client.kitchen.createMany({
    data: [
      {
        id: DEVELOPMENT_KITCHEN_ID,
        nameAr: 'مطبخ جزلة التجريبي',
        nameEn: 'Jazlah Test Kitchen',
        city: 'مكة المكرمة',
        address: 'حي العزيزية، طريق المسجد الحرام',
        latitude: 21.4058,
        longitude: 39.8738,
        phone: '+966500000003',
        dailyCapacity: 40,
        createdAt: seedTime(300),
        updatedAt: seedTime(300),
      },
    ],
    skipDuplicates: true,
  });
  tally.one('kitchens', kitchen.count === 1);
  if (kitchen.count === 1) {
    const zoneId = seedId('coverage-zone:makkah-central');
    const zone = await db.client.coverageZone.findUnique({
      where: { id: zoneId },
      select: { id: true },
    });
    if (zone !== null) {
      await db.client.kitchenZone.createMany({
        data: [{ kitchenId: DEVELOPMENT_KITCHEN_ID, zoneId }],
        skipDuplicates: true,
      });
    }
  }

  for (const { user, name } of KITCHEN_USERS) {
    const userId = pickId(users, user, 'user');
    const created = await db.client.userAccess.createMany({
      data: [
        {
          userId,
          audience: 'kitchen',
          kitchenId: DEVELOPMENT_KITCHEN_ID,
          name,
        },
      ],
      skipDuplicates: true,
    });
    const reactivated =
      created.count === 1
        ? 0
        : (
            await db.client.userAccess.updateMany({
              where: { userId, audience: 'kitchen', kitchenId: null },
              data: {
                kitchenId: DEVELOPMENT_KITCHEN_ID,
                name,
                deactivatedAt: null,
              },
            })
          ).count;
    tally.one('staff access', created.count + reactivated === 1);
    if (created.count + reactivated === 0) {
      const access = await db.client.userAccess.findUnique({
        where: { userId_audience: { userId, audience: 'kitchen' } },
      });
      if (
        access !== null &&
        (access.kitchenId !== DEVELOPMENT_KITCHEN_ID ||
          access.deactivatedAt !== null)
      ) {
        tally.note(
          `the ${user} account already had a kitchen access that is deactivated or for another kitchen; it was left as it is`,
        );
      }
    }
  }
}
