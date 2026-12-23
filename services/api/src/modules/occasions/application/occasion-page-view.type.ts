import type { Page } from '@common/pagination/page.type';
import type { OccasionRequest } from '../domain/occasion-request.type';

/** One page of requests and when it was read (what each item's `nextAction` is judged at). */
export type OccasionPageView = Readonly<{
  page: Page<OccasionRequest>;
  now: Date;
}>;
