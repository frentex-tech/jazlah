/**
 * A customer's feed ban columns (moderation.md §8, `users.feed_ban*`), as
 * `UsersService.feedBansOf` reads them: every ban field is null while `feedBanned` is false.
 */
export type CustomerFeedBan = Readonly<{
  id: string;
  /** E.164 (`+9665XXXXXXXX`). */
  phone: string;
  isFeedSeller: boolean;
  feedBanned: boolean;
  feedBannedAt: Date | null;
  feedBanReason: string | null;
  /** The staff member who banned. */
  feedBannedBy: string | null;
  /** The report the ban came from; null for a ban from the banned-users screen. */
  feedBanReportId: string | null;
}>;
