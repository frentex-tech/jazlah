import type { FeedPersonContact } from '../feed-person-contact.type';
import type { FeedPeople } from '../ports/feed-people.port';

/** FeedPeople from fixed maps (unit tests only); `searches` records each `named`/`matching` text. */
export class FixedFeedPeople implements FeedPeople {
  readonly searches: string[] = [];

  constructor(
    private readonly contacts: ReadonlyMap<
      string,
      FeedPersonContact
    > = new Map(),
    private readonly staff: ReadonlyMap<string, string> = new Map(),
    private readonly found: readonly string[] = [],
  ) {}

  contactsOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, FeedPersonContact>> {
    return Promise.resolve(
      new Map(
        userIds.map((id) => [
          id,
          this.contacts.get(id) ?? { name: null, phone: null },
        ]),
      ),
    );
  }

  staffNamesOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    return Promise.resolve(
      new Map(
        userIds.flatMap((id) => {
          const name = this.staff.get(id);
          return name === undefined ? [] : [[id, name] as const];
        }),
      ),
    );
  }

  named(text: string): Promise<readonly string[]> {
    this.searches.push(text);
    return Promise.resolve(this.found);
  }

  matching(text: string): Promise<readonly string[]> {
    this.searches.push(text);
    return Promise.resolve(this.found);
  }
}
