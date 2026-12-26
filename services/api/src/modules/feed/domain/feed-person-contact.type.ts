/** A customer as an admin screen shows them: the full name and the mobile, each null when missing (no profile, a deleted account). */
export type FeedPersonContact = Readonly<{
  name: string | null;
  phone: string | null;
}>;
