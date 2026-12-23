import type { BannerRow } from './banner-row.type';

type BannerImages = Partial<
  Pick<
    BannerRow,
    'imageArId' | 'imageEnId' | 'phoneImageArId' | 'phoneImageEnId'
  >
>;

/** The image uploads a banner, or a change to one, refers to: those set, wide then phone. */
export function imageIdsOf(images: BannerImages): string[] {
  return [
    images.imageArId,
    images.imageEnId,
    images.phoneImageArId,
    images.phoneImageEnId,
  ].filter((id): id is string => id != null);
}
