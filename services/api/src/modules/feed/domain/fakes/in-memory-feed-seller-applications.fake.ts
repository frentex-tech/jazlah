import type { FeedSellerApplication } from '../feed-seller-application.type';
import type { FeedTypeRef } from '../feed-type-ref.type';
import type { NewFeedSellerApplication } from '../new-feed-seller-application.type';
import type { FeedSellerApplicationsRepository } from '../ports/feed-seller-applications.repository.port';

/** FeedSellerApplicationsRepository in memory (unit tests only); `typeNames` resolves the type ids. */
export class InMemoryFeedSellerApplications implements FeedSellerApplicationsRepository {
  rows: FeedSellerApplication[] = [];
  private next = 1;

  constructor(
    private readonly typeNames: ReadonlyMap<string, FeedTypeRef> = new Map(),
    private readonly now: () => Date = () =>
      new Date('2026-12-25T08:00:00.000Z'),
  ) {}

  latestOf(userId: string): Promise<FeedSellerApplication | null> {
    const mine = this.rows.filter((row) => row.userId === userId);
    return Promise.resolve(mine[mine.length - 1] ?? null);
  }

  createPending(
    application: NewFeedSellerApplication,
  ): Promise<FeedSellerApplication | null> {
    if (
      this.rows.some(
        (row) => row.userId === application.userId && row.status === 'pending',
      )
    )
      return Promise.resolve(null);
    const { typeIds, ...rest } = application;
    const created: FeedSellerApplication = {
      ...rest,
      id: `00000000-0000-4000-8000-${String(this.next++).padStart(12, '0')}`,
      types: typeIds.flatMap((id) => {
        const type = this.typeNames.get(id);
        return type === undefined ? [] : [type];
      }),
      status: 'pending',
      rejectionReasonCode: null,
      rejectionNote: null,
      createdAt: this.now(),
      decidedAt: null,
    };
    this.rows = [...this.rows, created];
    return Promise.resolve(created);
  }
}
