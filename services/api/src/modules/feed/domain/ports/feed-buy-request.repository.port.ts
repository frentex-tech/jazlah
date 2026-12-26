import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { FeedBuyRequestBoardPage } from '../feed-buy-request-board-page.type';
import type { FeedBuyRequestBoardQuery } from '../feed-buy-request-board-query.type';
import type { FeedBuyRequestFields } from '../feed-buy-request-fields.type';
import type { FeedBuyRequestStatus } from '../feed-buy-request-status.type';
import type { FeedBuyRequest } from '../feed-buy-request.type';
import type { FeedTypeRef } from '../feed-type-ref.type';
import type { NewFeedBuyRequest } from '../new-feed-buy-request.type';

export const FEED_BUY_REQUESTS = Symbol('FEED_BUY_REQUESTS');

/** Buy requests and their responses (`feed_buy_requests`, `feed_buy_request_responses`). */
export interface FeedBuyRequestRepository {
  /** A feed type by id, hidden ones included; null when unknown. */
  typeOf(typeId: string): Promise<(FeedTypeRef & { isHidden: boolean }) | null>;
  /** Serialises the requester's posts until the transaction ends (the open-request limit). */
  lockRequester(requesterId: string): Promise<void>;
  /** The requester's requests that are `open` and not expired at `now`. */
  countOpen(requesterId: string, now: Date): Promise<number>;
  create(request: NewFeedBuyRequest): Promise<string>;
  findById(id: string): Promise<FeedBuyRequest | null>;
  /** The request locked for an owner action until the transaction ends; null when unknown. */
  lockById(id: string): Promise<FeedBuyRequest | null>;
  update(
    id: string,
    fields: FeedBuyRequestFields,
    expiresAt: Date,
  ): Promise<void>;
  setStatus(id: string, status: FeedBuyRequestStatus): Promise<void>;
  /** The requester's requests, newest first; `status` as of `now` (D-7), null for all. */
  listForRequester(
    requesterId: string,
    status: FeedBuyRequestStatus | null,
    page: PageRequest,
    now: Date,
  ): Promise<Page<FeedBuyRequest>>;
  /** The public board at `now` (feed.md §4.1). */
  board(
    query: FeedBuyRequestBoardQuery,
    now: Date,
  ): Promise<FeedBuyRequestBoardPage>;
  /** Requests by id, any status; a missing id is left out. */
  findMany(ids: readonly string[]): Promise<FeedBuyRequest[]>;
  /** Whether this seller already responded to this request. */
  hasResponded(requestId: string, sellerId: string): Promise<boolean>;
  /** Records the seller's response (`ON CONFLICT DO NOTHING`); true only for a new row. */
  recordResponse(
    requestId: string,
    sellerId: string,
    at: Date,
  ): Promise<boolean>;
  /** Writes `expired` on up to `batch` `open` requests past `expiresAt` (`FOR UPDATE SKIP LOCKED`); how many. */
  expireDue(now: Date, batch: number): Promise<number>;
}
