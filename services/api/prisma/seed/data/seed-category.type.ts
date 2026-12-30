import type { SeedReferenceItem } from './seed-reference-item.type';

/**
 * A category the seed creates: an admin list entry with its display order (lower first),
 * and whether its products are whole animals (reserved animals, #1068).
 */
export type SeedCategory = SeedReferenceItem &
  Readonly<{ sortOrder: number; isWholeAnimal: boolean }>;
