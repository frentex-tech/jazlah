import type { FeedPersonContact } from '../feed-person-contact.type';

export const FEED_PEOPLE = Symbol('FEED_PEOPLE');

/** Customers' names and mobiles and staff names, for the admin screens (the users, customers and staff modules). */
export interface FeedPeople {
  /** Every one of `userIds`, its name and phone null when missing. */
  contactsOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, FeedPersonContact>>;
  /** Staff names (staff name, else the phone); unknown ids left out. */
  staffNamesOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, string>>;
  /** The customers whose full name contains `text`. */
  named(text: string): Promise<readonly string[]>;
  /** The customers whose full name or mobile contains `text`. */
  matching(text: string): Promise<readonly string[]>;
}
