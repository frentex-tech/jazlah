/** A ban to set (contract §5.5): the reason the user is told, who, and the report it came from (null from §5.5). */
export type FeedBan = Readonly<{
  reason: string;
  actorId: string;
  reportId: string | null;
  at: Date;
}>;
