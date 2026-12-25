/** A post's row in an admin list page: the keyset and the removal stamp the domain types leave out. */
export type FeedPostAdminRow = Readonly<{
  id: string;
  createdAt: Date;
  removedAt: Date | null;
  removedBy: string | null;
}>;
