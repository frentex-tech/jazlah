/** A user as an admin screen names them (`removedBy`, `decidedBy`); `name` is null when they have none. */
export type FeedNamedUser = Readonly<{ id: string; name: string | null }>;
