import type { Page } from '@common/pagination/page.type';
import type { MyFeedBuyRequestView } from './my-feed-buy-request-view.type';

/** A page of the owner's requests (feed.md §4.5). */
export type MyFeedBuyRequestPageView = Page<MyFeedBuyRequestView>;
