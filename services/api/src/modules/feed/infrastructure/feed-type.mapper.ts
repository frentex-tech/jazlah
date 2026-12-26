import type { AdminFeedType } from '../domain/admin-feed-type.type';
import type { FeedType } from '../domain/feed-type.type';

type FeedTypeRow = Readonly<{
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  sortOrder: number;
  isHidden: boolean;
  createdAt: Date;
  updatedAt: Date;
}>;

/** `feed_types` rows as feed types. */
export const FeedTypeMapper = {
  toType(row: FeedTypeRow): FeedType {
    return {
      id: row.id,
      code: row.code,
      name: { ar: row.nameAr, en: row.nameEn },
      sortOrder: row.sortOrder,
      isHidden: row.isHidden,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  },

  toAdminType(
    row: FeedTypeRow & Readonly<{ _count: { listings: number } }>,
  ): AdminFeedType {
    return {
      ...FeedTypeMapper.toType(row),
      activeListingsCount: row._count.listings,
    };
  },
};
