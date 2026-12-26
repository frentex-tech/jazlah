/** A user as a moderation screen names them (`reporter`, `decidedBy`, `removedBy`, `by`); `name` is null when they have none. */
export type NamedUserRef = Readonly<{ id: string; name: string | null }>;
