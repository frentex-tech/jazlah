import type { UploadPurpose } from './upload-purpose.type';

/**
 * The upload purposes each audience's upload endpoint accepts: a customer uploads the
 * documents of a vendor application and the photo or video of a pickup story, a vendor its logo, cover photo and product images,
 * an admin a vendor's logo and cover photo, JAZLA's product images and category images.
 * A purpose not listed for an audience is refused as invalid input. A module that adds
 * a purpose adds it here for the audiences that upload it.
 */
export const AUDIENCE_UPLOAD_PURPOSES = {
  customer: ['vendor.document', 'stories.media', 'complaint.photo'],
  vendor: [
    'vendor.logo',
    'vendor.cover',
    'catalog.product-image',
    'freshness.media',
    'freshness.vet-stamp',
  ],
  admin: [
    'vendor.logo',
    'vendor.cover',
    'catalog.product-image',
    'catalog.category-image',
    'freshness.media',
    'freshness.vet-stamp',
    'charity.proof',
  ],
} as const satisfies Readonly<
  Record<'customer' | 'vendor' | 'admin', readonly UploadPurpose[]>
>;
