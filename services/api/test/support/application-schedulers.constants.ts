import type { Type } from '@nestjs/common';
import { CharityScheduler } from '@modules/charity/charity.scheduler';
import { FinanceScheduler } from '@modules/finance/finance.scheduler';
import { FeedScheduler } from '@modules/feed/feed.scheduler';
import { LoyaltyScheduler } from '@modules/loyalty/loyalty.scheduler';
import { MediaCleanupScheduler } from '@modules/media/media-cleanup.scheduler';
import { NotificationScheduler } from '@modules/notifications/notification.scheduler';
import { OccasionsScheduler } from '@modules/occasions/occasions.scheduler';
import { CancelledPaymentRecheckScheduler } from '@modules/orders/cancelled-payment-recheck.scheduler';
import { LateRefundsScheduler } from '@modules/orders/late-refunds.scheduler';
import { WalletHoldReleaseScheduler } from '@modules/orders/wallet-hold-release.scheduler';
import { RatingsScheduler } from '@modules/ratings/ratings.scheduler';
import { CardRefundsScheduler } from '@modules/refunds/card-refunds.scheduler';
import { VisitsScheduler } from '@modules/visits/visits.scheduler';
import { VisitBookingsScheduler } from '@modules/visits/visit-bookings.scheduler';
import { VendorApplicationMessagesScheduler } from '@modules/vendors/vendor-application-messages.scheduler';

/**
 * Every application scheduler (each `src/modules/**\/*.scheduler.ts`), which an app built
 * with `workersEnabledByConfig` keeps off: their repeating jobs sweep the shared test
 * database (the finance and loyalty feeds read every suite's outbox rows), so another
 * suite's orders would gain ledger entries mid-run and fail its cleanup (#781).
 * `createQueueProbeApp` checks this list against the files.
 */
export const APPLICATION_SCHEDULERS: readonly Type[] = [
  CharityScheduler,
  FeedScheduler,
  FinanceScheduler,
  LoyaltyScheduler,
  MediaCleanupScheduler,
  NotificationScheduler,
  OccasionsScheduler,
  CancelledPaymentRecheckScheduler,
  LateRefundsScheduler,
  WalletHoldReleaseScheduler,
  RatingsScheduler,
  CardRefundsScheduler,
  VisitsScheduler,
  VisitBookingsScheduler,
  VendorApplicationMessagesScheduler,
];
