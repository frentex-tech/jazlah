import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { StoryLinks } from '../domain/ports/story-links.port';
import type { StoryVendors } from '../domain/ports/story-vendors.port';
import type { StoryLink } from '../domain/story-link.type';

/**
 * A link a story may carry: a published product or an existing store, and for a vendor
 * (`ownVendorId`) only its own. Otherwise VALIDATION_FAILED on `link.id` (`notFound`).
 */
export async function assertStoryLink(
  link: StoryLink | null,
  links: StoryLinks,
  vendors: StoryVendors,
  ownVendorId: string | null,
): Promise<void> {
  if (link === null) return;
  const vendorId =
    link.kind === 'product'
      ? await links.publishedProductVendorOf(link.id)
      : (await vendors.cardsOf([link.id])).has(link.id)
        ? link.id
        : null;
  if (vendorId === null || (ownVendorId !== null && vendorId !== ownVendorId)) {
    throw new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [{ field: 'link.id', constraints: ['notFound'] }],
    });
  }
}
