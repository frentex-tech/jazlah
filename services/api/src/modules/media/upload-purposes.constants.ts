import type { UploadPurposePolicy } from './upload-purpose-policy.type';

const MEGABYTE = 1024 * 1024;

/**
 * Every upload purpose: why a file is uploaded, which bucket it goes to, which types
 * and how large. A lookup table: a module that needs uploads adds its purpose here,
 * named `<module>.<what>` in kebab-case (the object key starts with it, dots as
 * slashes), and calls MediaService with it. A type that content-type detection does
 * not recognise yet needs its signature in `src/common/files/` first.
 *
 * Which audience may upload for which purpose: AUDIENCE_UPLOAD_PURPOSES.
 */
export const UPLOAD_PURPOSES = {
  'catalog.product-image': {
    visibility: 'public',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeBytes: 5 * MEGABYTE,
  },
  'catalog.category-image': {
    visibility: 'public',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeBytes: 2 * MEGABYTE,
  },
  'vendor.logo': {
    visibility: 'public',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeBytes: 2 * MEGABYTE,
  },
  'vendor.cover': {
    visibility: 'public',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeBytes: 2 * MEGABYTE,
  },
  // A short pickup video fits in 30 MB; a photo is far smaller (one limit per purpose).
  'stories.media': {
    visibility: 'public',
    // video/quicktime: an iPhone `.mov`; no other purpose lists it.
    contentTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'video/mp4',
      'video/quicktime',
    ],
    maxSizeBytes: 30 * MEGABYTE,
    // A story video plays at most 30 s (STY-API-1), read from the file when confirmed.
    maxVideoDurationMs: 30_000,
  },
  // Home banners and pop-ups (CMS-API-1).
  'cms.image': {
    visibility: 'public',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeBytes: 2 * MEGABYTE,
  },
  'vendor.document': {
    visibility: 'private',
    contentTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeBytes: 10 * MEGABYTE,
  },
  'freshness.media': {
    visibility: 'private',
    contentTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'video/mp4',
      'video/quicktime',
    ],
    maxSizeBytes: 30 * MEGABYTE,
    maxVideoDurationMs: 30_000,
  },
  // Proof of an executed Sahm Al-Khair sacrifice, shown to every contributor.
  'charity.proof': {
    visibility: 'public',
    contentTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'video/mp4',
      'video/quicktime',
    ],
    maxSizeBytes: 30 * MEGABYTE,
  },
  // A complaint's photos: only its customer and admins see them.
  'complaint.photo': {
    visibility: 'private',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic'],
    maxSizeBytes: 30 * MEGABYTE,
  },
  // A feed listing's photos (feed.md §5): public, the stable URL in `images[].url`.
  'feed.listing-image': {
    visibility: 'public',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeBytes: 5 * MEGABYTE,
    feature: 'feed',
  },
  // A feed seller application's CR document, an image; only admins read it (signed URL).
  'feed.seller-document': {
    visibility: 'private',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeBytes: 10 * MEGABYTE,
    feature: 'feed',
  },
  'freshness.vet-stamp': {
    visibility: 'private',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeBytes: 5 * MEGABYTE,
  },
  // A chat message's photo (chat.md §8): read only by the two participants.
  'chat.image': {
    visibility: 'private',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeBytes: 10 * MEGABYTE,
    feature: 'chat',
  },
  // A reserved animal's photo (animals.md §5): the vendor uploads it; the visits module hands its vendor and customer a signed link.
  'visits.animal-photo': {
    visibility: 'private',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeBytes: 5 * MEGABYTE,
    feature: 'visits',
  },
} as const satisfies Readonly<Record<string, UploadPurposePolicy>>;
