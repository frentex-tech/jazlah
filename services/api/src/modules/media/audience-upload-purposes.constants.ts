import type { UploadPurpose } from './upload-purpose.type';

/**
 * The upload purposes each audience's upload endpoint accepts: a customer uploads the
 * documents of a vendor application, the photo or video of a pickup story, a complaint's
 * photos, a chat message's photo (behind the `chat` flag), feed listing photos and a feed
 * seller's CR document, a vendor a story, its logo, cover photo and product images and a reserved animal's photo (behind the `visits` flag),
 * an admin Jazlah's stories, a vendor's logo and cover photo, JAZLA's product images and category images, and the CMS banner and pop-up images.
 * A purpose not listed for an audience is refused as invalid input. A module that adds
 * a purpose adds it here for the audiences that upload it.
 */
export const AUDIENCE_UPLOAD_PURPOSES = {
  customer: [
    'vendor.document',
    'stories.media',
    'complaint.photo',
    'feed.listing-image',
    'feed.seller-document',
    'chat.image',
  ],
  vendor: [
    'stories.media',
    'vendor.logo',
    'vendor.cover',
    'catalog.product-image',
    'freshness.media',
    'freshness.vet-stamp',
    'visits.animal-photo',
  ],
  admin: [
    'stories.media',
    'vendor.logo',
    'vendor.cover',
    'catalog.product-image',
    'catalog.category-image',
    'freshness.media',
    'freshness.vet-stamp',
    'charity.proof',
    'cms.image',
  ],
} as const satisfies Readonly<
  Record<'customer' | 'vendor' | 'admin', readonly UploadPurpose[]>
>;
