/** A feed ban `UsersService.setFeedBan` sets: when, the reason the user is told, who, and the report it came from (null for none). */
export type CustomerFeedBanChange = Readonly<{
  at: Date;
  reason: string;
  byId: string;
  reportId: string | null;
}>;
