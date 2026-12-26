import type { FeedReport } from './feed-report.type';
import type { NamedUserRef } from './named-user-ref.type';

/** A report on the admin desk (contract §5.4): with the reporter's and the reported user's names, and whether the reported user is banned now. */
export type AdminFeedReport = FeedReport &
  Readonly<{
    reporter: NamedUserRef;
    reportedUser: NamedUserRef & Readonly<{ feedBanned: boolean }>;
  }>;
