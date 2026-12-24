import type { CreatePlatformVendorUseCase } from '@modules/vendors';
import { SEED_PARTNER_VENDORS } from './data/partner-vendors.constants';
import { SEED_VENDOR_APPLICATIONS } from './data/vendor-applications.constants';
import { ensureUsers } from './ensure-users';
import { grantAllPanelsAccess } from './grant-all-panels-access';
import { grantDevelopmentStaffAccess } from './grant-development-staff-access';
import { pickId } from './pick-id';
import type { SeedContext } from './seed-context.type';
import { seedCoupons } from './seed-coupons';
import { seedCoverageZones } from './seed-coverage-zones';
import { seedCustomers } from './seed-customers';
import { seedDemoLedger } from './seed-demo-ledger';
import { seedDemoOrders } from './seed-demo-orders';
import { seedKitchens } from './seed-kitchens';
import { seedPlatformVendorImages } from './seed-platform-vendor-images';
import { seedProducts } from './seed-products';
import { seedReferenceLists } from './seed-reference-lists';
import { seedStories } from './seed-stories';
import { seedVendors } from './seed-vendors';

/**
 * The whole development seed, in dependency order: the platform vendor (exactly as
 * `pnpm vendor:create-platform` creates it, through its use case), the users, the
 * admin access, the admin lists, the applications and partner vendors, the
 * products, the customers, the sample coverage zones, the development kitchen with the kitchen
 * accounts' access (seedKitchens), the demo coupons, the demo pickup stories,
 * the demo order history of the last 14 days (seedDemoOrders, relative to the run's now) and the
 * ledger sales of those delivered or collected (seedDemoLedger). Every step creates only what is missing,
 * so running it again changes nothing (the coverage zones are created once and never touched again: seedCoverageZones). The updates: re-granting the development
 * admin re-activates that admin access if it was deactivated (grantAdminAccess), the
 * platform vendor gets the design logo and cover where it has none, and a seeded file
 * whose bytes changed is uploaded again with its media row (ensureSeedFile). For the
 * demo on Makkah and Taif only (2026-11-30): seeded vendors still at their old Riyadh or Jeddah point move
 * (seedVendors), and seeded customers' addresses converge: the old seed's Riyadh rows
 * that no order refers to are the only rows it deletes (seedCustomers).
 */
export async function seedDevelopmentData(
  context: SeedContext,
  platformVendor: Pick<CreatePlatformVendorUseCase, 'execute'>,
): Promise<void> {
  const platform = await platformVendor.execute();
  context.tally.one('platform vendor', platform.created);

  const users = await ensureUsers(context);
  const adminId = pickId(users, 'dev-admin', 'user');
  await grantDevelopmentStaffAccess(context, users);
  await seedPlatformVendorImages(context, platform.vendor.id, adminId);
  await seedReferenceLists(context, adminId);

  const partners = await seedVendors(context, users, adminId);
  const vendorIds = new Map([['platform', platform.vendor.id], ...partners]);
  await grantAllPanelsAccess(context, users, vendorIds);
  const ownerIds = new Map([
    // The platform's images and products are the admins' work.
    ['platform', adminId],
    ...SEED_PARTNER_VENDORS.map((vendor): [string, string] => {
      const application = SEED_VENDOR_APPLICATIONS.find(
        (candidate) => candidate.key === vendor.application,
      );
      if (application === undefined) {
        throw new Error(`Seed vendor ${vendor.key} has no application`);
      }
      return [vendor.key, pickId(users, application.applicant, 'user')];
    }),
  ]);
  await seedProducts(context, vendorIds, ownerIds, adminId);
  await seedCustomers(context, users);
  await seedCoverageZones(context);
  await seedKitchens(context, users);
  await seedCoupons(context);
  await seedStories(
    context,
    vendorIds,
    pickId(users, 'dev-customer', 'user'),
    adminId,
  );
  const now = new Date();
  await seedDemoOrders(context, users, vendorIds, ownerIds, now);
  await seedDemoLedger(context, now);
}
