import { PAGE_SIZE } from '@common/pagination/page-size.constants';
import type { BrowseFeedListingsQuery } from '../application/browse-feed-listings-query.type';
import type { BrowseFeedListingsQueryDto } from './dto/browse-feed-listings-query.dto';
import { parseFeedNear } from './parse-feed-near';

/** The browse query of a BrowseFeedListingsQueryDto, shared by the public and the signed-in list (#998). */
export function toBrowseFeedListingsQuery(
  query: BrowseFeedListingsQueryDto,
): BrowseFeedListingsQuery {
  const near = parseFeedNear(query.near);
  return {
    ...(query.typeId === undefined ? {} : { typeId: query.typeId }),
    ...(query.city === undefined ? {} : { city: query.city }),
    ...(query.priceMin === undefined ? {} : { priceMin: query.priceMin }),
    ...(query.priceMax === undefined ? {} : { priceMax: query.priceMax }),
    ...(query.deliveryAvailable === undefined
      ? {}
      : { deliveryAvailable: true }),
    ...(query.q === undefined ? {} : { q: query.q }),
    ...(near === null ? {} : { near }),
    sort: query.sort ?? 'newest',
    ...(query.cursor === undefined ? {} : { cursor: query.cursor }),
    limit: query.limit ?? PAGE_SIZE.default,
  };
}
