import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A product an animal is (animals.md §3.1, §4.1): its names, image and sizes. */
export type AnimalProduct = Readonly<{
  id: string;
  name: LocalizedText;
  /** The first image's public URL; null without one. */
  imageUrl: string | null;
  /** In the catalog's order. */
  sizes: readonly Readonly<{
    id: string;
    name: LocalizedText;
    approxWeightGrams: number;
    /** Null when the size has no tag. */
    tag: LocalizedText | null;
  }>[];
}>;
