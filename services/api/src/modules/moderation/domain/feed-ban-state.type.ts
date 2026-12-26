import type { NamedUserRef } from './named-user-ref.type';

/** A customer's feed ban state (contract §5.5); the ban fields are null while `feedBanned` is false. */
export type FeedBanState = Readonly<{
  id: string;
  name: string | null;
  phone: string;
  isFeedSeller: boolean;
  feedBanned: boolean;
  feedBannedAt: Date | null;
  feedBanReason: string | null;
  bannedBy: NamedUserRef | null;
  reportId: string | null;
}>;
