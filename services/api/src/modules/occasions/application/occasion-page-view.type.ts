import type { Page } from '@common/pagination/page.type';
import type { OccasionActionContext } from '../domain/occasion-action-context.type';
import type { OccasionPickupPoint } from '../domain/occasion-pickup-point.type';
import type { OccasionRequest } from '../domain/occasion-request.type';

/** One page of requests and when it was read (what each item's `nextAction` is judged at). */
export type OccasionPageView = Readonly<{
  page: Page<OccasionRequest>;
  /** The platform vendor's pickup point, for the pickup rows' city; null without a pickup row. */
  pickupPoint: OccasionPickupPoint | null;
  /** Each row's action context by request id, as its detail's (`loadOccasionActionContext`). */
  contexts: ReadonlyMap<string, OccasionActionContext>;
  now: Date;
}>;
