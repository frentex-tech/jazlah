import { ensureSeedFile } from './ensure-seed-file';
import type { SeedContext } from './seed-context.type';
import { vendorImageFile } from './vendor-image-file';

/**
 * The platform vendor's design logo and cover photo (`jazla`), uploaded by the admin
 * development account as the partners' are (vendorImageFile, ensureSeedFile), then set
 * on the vendor only where it has none: `pnpm vendor:create-platform` makes it without
 * images, and an image someone set later is left as it is.
 */
export async function seedPlatformVendorImages(
  context: SeedContext,
  platformVendorId: string,
  adminId: string,
): Promise<void> {
  const logo = vendorImageFile('logo', 'jazla', adminId);
  const cover = vendorImageFile('cover', 'jazla', adminId);
  await ensureSeedFile(context, logo);
  await ensureSeedFile(context, cover);
  const vendors = context.db.client.vendor;
  const logoSet = await vendors.updateMany({
    where: { id: platformVendorId, logoMediaId: null },
    data: { logoMediaId: logo.id },
  });
  const coverSet = await vendors.updateMany({
    where: { id: platformVendorId, coverMediaId: null },
    data: { coverMediaId: cover.id },
  });
  context.tally.one('platform vendor logo', logoSet.count === 1);
  context.tally.one('platform vendor cover', coverSet.count === 1);
}
