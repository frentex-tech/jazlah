import { PAGE_SIZE } from '@common/pagination/page-size.constants';
import type { BrowseFeedBuyRequestsQuery } from '../application/browse-feed-buy-requests-query.type';
import type { BrowseFeedBuyRequestsQueryDto } from './dto/browse-feed-buy-requests-query.dto';
import { parseFeedNear } from './parse-feed-near';

/** The browse query of a BrowseFeedBuyRequestsQueryDto, shared by the public and the signed-in list (#998). */
export function toBrowseFeedBuyRequestsQuery(
  query: BrowseFeedBuyRequestsQueryDto,
): BrowseFeedBuyRequestsQuery {
  return {
    typeId: query.typeId ?? null,
    city: query.city ?? null,
    near: parseFeedNear(query.near),
    sort: query.sort ?? 'newest',
    cursor: query.cursor,
    limit: query.limit ?? PAGE_SIZE.default,
  };
}
