import type { AdminFeedType } from '../admin-feed-type.type';
import type { FeedType } from '../feed-type.type';
import type { FeedTypeChanges } from '../feed-type-changes.type';
import type { NewFeedType } from '../new-feed-type.type';
import type { FeedTypesRepository } from '../ports/feed-types.repository.port';

const AT = new Date('2026-12-26T00:01:00.000Z');

/** A visible type for tests; `overrides` change any field. */
export function feedTypeFixture(overrides: Partial<FeedType> = {}): FeedType {
  return {
    id: '00000000-0000-4000-8000-0000000f0001',
    code: 'alfalfa',
    name: { ar: 'برسيم', en: 'Alfalfa' },
    sortOrder: 1,
    isHidden: false,
    createdAt: AT,
    updatedAt: AT,
    ...overrides,
  };
}

/** FeedTypesRepository in memory (unit tests only); `activeListings` holds each type's live listings count. */
export class InMemoryFeedTypes implements FeedTypesRepository {
  readonly activeListings = new Map<string, number>();
  readonly locks: string[] = [];
  private next = 1;

  constructor(public types: FeedType[] = []) {}

  listVisible(): Promise<FeedType[]> {
    return Promise.resolve(this.sorted().filter((type) => !type.isHidden));
  }

  listForAdmin(includeHidden: boolean): Promise<AdminFeedType[]> {
    return Promise.resolve(
      this.sorted()
        .filter((type) => includeHidden || !type.isHidden)
        .map((type) => this.withCount(type)),
    );
  }

  findByIds(ids: readonly string[]): Promise<FeedType[]> {
    return Promise.resolve(this.types.filter((type) => ids.includes(type.id)));
  }

  findForAdmin(id: string): Promise<AdminFeedType | null> {
    const type = this.types.find((each) => each.id === id);
    return Promise.resolve(type === undefined ? null : this.withCount(type));
  }

  lockForWrite(id: string): Promise<FeedType | null> {
    this.locks.push(id);
    return Promise.resolve(this.types.find((type) => type.id === id) ?? null);
  }

  create(type: NewFeedType): Promise<FeedType | null> {
    if (this.types.some((each) => each.code === type.code))
      return Promise.resolve(null);
    const created = feedTypeFixture({
      ...type,
      id: `00000000-0000-4000-8000-${String(this.next++).padStart(12, '0')}`,
    });
    this.types = [...this.types, created];
    return Promise.resolve(created);
  }

  update(id: string, changes: FeedTypeChanges): Promise<void> {
    this.types = this.types.map((type) =>
      type.id === id ? { ...type, ...changes } : type,
    );
    return Promise.resolve();
  }

  private sorted(): FeedType[] {
    return [...this.types].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.ar.localeCompare(b.name.ar),
    );
  }

  private withCount(type: FeedType): AdminFeedType {
    return {
      ...type,
      activeListingsCount: this.activeListings.get(type.id) ?? 0,
    };
  }
}
