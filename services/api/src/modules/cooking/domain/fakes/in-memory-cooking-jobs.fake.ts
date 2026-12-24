import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { CookingJob } from '../cooking-job.type';
import type { CookingJobChanges } from '../cooking-job-changes.type';
import type { CookingJobStatus } from '../cooking-job-status.type';
import type { NewCookingJob } from '../new-cooking-job.type';
import type {
  CookingJobDayFilter,
  CookingJobRepository,
} from '../ports/cooking-job.repository.port';

const EMPTY_TIMESTAMPS: CookingJob['timestamps'] = {
  assignedAt: null,
  meatPreparingAt: null,
  meatSentAt: null,
  meatReceivedAt: null,
  cookingAt: null,
  readyAt: null,
  pickedUpAt: null,
  deliveredAt: null,
  cancelledAt: null,
};

/** CookingJobRepository in memory, for use case unit tests: `jobs` by id, `locked` the ids locked. */
export class InMemoryCookingJobs implements CookingJobRepository {
  jobs = new Map<string, CookingJob>();
  readonly locked: string[] = [];
  /** The order facts of jobs made here, by order id (else `defaultOrder`). */
  orders = new Map<string, CookingJob['order']>();
  kitchenNames = new Map<string, { ar: string; en: string }>();
  private next = 1;

  /** Timestamps of a job nothing has happened to yet. */
  static emptyTimestamps(): CookingJob['timestamps'] {
    return { ...EMPTY_TIMESTAMPS };
  }

  static order(
    overrides: Partial<CookingJob['order']> = {},
  ): CookingJob['order'] {
    return {
      number: 'JZ-261224-0001',
      status: 'confirmed',
      orderType: 'cooked',
      notes: null,
      vendorName: { ar: 'جزلة', en: 'Jazlah' },
      location: { latitude: 24.7, longitude: 46.7 },
      preparingAt: null,
      ...overrides,
    };
  }

  /** A saved job, for a test's starting state. */
  seed(overrides: Partial<CookingJob> = {}): CookingJob {
    const id = overrides.id ?? `job-${this.next++}`;
    const job: CookingJob = {
      id,
      orderId: `order-${id}`,
      order: InMemoryCookingJobs.order(),
      kitchen: null,
      status: 'unassigned',
      assignedBy: null,
      dueAt: new Date('2026-12-24T13:00:00.000Z'),
      dueDate: '2026-12-24',
      quantity: 2,
      meatCourier: null,
      timestamps: EMPTY_TIMESTAMPS,
      items: [],
      ...overrides,
    };
    this.jobs.set(id, job);
    return job;
  }

  create(job: NewCookingJob): Promise<CookingJob> {
    if (this.findSync((each) => each.orderId === job.orderId) !== null) {
      throw new Error(`a job exists for order ${job.orderId}`);
    }
    return Promise.resolve(
      this.seed({
        orderId: job.orderId,
        order: this.orders.get(job.orderId) ?? InMemoryCookingJobs.order(),
        kitchen: this.kitchenOf(job.kitchenId),
        status: job.status,
        assignedBy: job.assignedBy,
        dueAt: job.dueAt,
        dueDate: job.dueDate,
        quantity: job.quantity,
        timestamps: { ...EMPTY_TIMESTAMPS, assignedAt: job.assignedAt },
        items: job.items,
      }),
    );
  }

  findById(id: string): Promise<CookingJob | null> {
    return Promise.resolve(this.jobs.get(id) ?? null);
  }

  findOfOrder(orderId: string): Promise<CookingJob | null> {
    return Promise.resolve(this.findSync((job) => job.orderId === orderId));
  }

  lockForWrite(id: string): Promise<CookingJob | null> {
    this.locked.push(id);
    return this.findById(id);
  }

  lockOfOrder(orderId: string): Promise<CookingJob | null> {
    const job = this.findSync((each) => each.orderId === orderId);
    if (job !== null) this.locked.push(job.id);
    return Promise.resolve(job);
  }

  update(id: string, changes: CookingJobChanges): Promise<CookingJob> {
    const job = this.jobs.get(id);
    if (job === undefined) throw new Error(`no job ${id}`);
    const {
      status,
      kitchenId,
      assignedBy,
      dueAt,
      dueDate,
      meatCourier,
      ...timestamps
    } = changes;
    const updated: CookingJob = {
      ...job,
      status: status ?? job.status,
      kitchen:
        kitchenId === undefined ? job.kitchen : this.kitchenOf(kitchenId),
      assignedBy: assignedBy === undefined ? job.assignedBy : assignedBy,
      dueAt: dueAt ?? job.dueAt,
      dueDate: dueDate ?? job.dueDate,
      meatCourier: meatCourier === undefined ? job.meatCourier : meatCourier,
      timestamps: { ...job.timestamps, ...timestamps },
    };
    this.jobs.set(id, updated);
    return Promise.resolve(updated);
  }

  listOfDay(
    filter: CookingJobDayFilter,
    page: PageRequest,
  ): Promise<Page<CookingJob>> {
    const rows = this.sorted(
      (job) =>
        job.dueDate === filter.date &&
        (filter.status === undefined || job.status === filter.status) &&
        (filter.kitchenId === undefined ||
          job.kitchen?.id === filter.kitchenId),
    ).filter(
      (job) =>
        page.cursor === null ||
        job.dueAt > page.cursor.createdAt ||
        (job.dueAt.getTime() === page.cursor.createdAt.getTime() &&
          job.id > page.cursor.id),
    );
    const items = rows.slice(0, page.limit);
    const last = items.at(-1);
    return Promise.resolve({
      items,
      nextCursor:
        rows.length > page.limit && last !== undefined
          ? { createdAt: last.dueAt, id: last.id }
          : null,
    });
  }

  listOfKitchen(
    kitchenId: string,
    from: string,
    to: string,
  ): Promise<CookingJob[]> {
    return Promise.resolve(
      this.sorted(
        (job) =>
          job.kitchen?.id === kitchenId &&
          job.status !== 'cancelled' &&
          job.dueDate >= from &&
          job.dueDate <= to,
      ),
    );
  }

  listFinished(
    kitchenId: string,
    since: Date,
    page: PageRequest,
  ): Promise<Page<CookingJob>> {
    const finishedAt = (job: CookingJob) =>
      job.timestamps.pickedUpAt ?? job.timestamps.cancelledAt;
    const rows = [...this.jobs.values()]
      .filter((job) => {
        const at = finishedAt(job);
        return (
          job.kitchen?.id === kitchenId &&
          (job.status === 'picked_up' || job.status === 'cancelled') &&
          at !== null &&
          at >= since &&
          (page.cursor === null ||
            at < page.cursor.createdAt ||
            (at.getTime() === page.cursor.createdAt.getTime() &&
              job.id < page.cursor.id))
        );
      })
      .sort(
        (a, b) =>
          (finishedAt(b)?.getTime() ?? 0) - (finishedAt(a)?.getTime() ?? 0) ||
          (a.id < b.id ? 1 : -1),
      );
    const items = rows.slice(0, page.limit);
    const last = items.at(-1);
    const lastAt = last === undefined ? null : finishedAt(last);
    return Promise.resolve({
      items,
      nextCursor:
        rows.length > page.limit && last !== undefined && lastAt !== null
          ? { createdAt: lastAt, id: last.id }
          : null,
    });
  }

  countByDay(from: string, to: string): Promise<ReadonlyMap<string, number>> {
    const counts = new Map<string, number>();
    for (const job of this.jobs.values()) {
      if (
        job.status !== 'cancelled' &&
        job.dueDate >= from &&
        job.dueDate <= to
      ) {
        counts.set(job.dueDate, (counts.get(job.dueDate) ?? 0) + 1);
      }
    }
    return Promise.resolve(counts);
  }

  countByStatus(date: string): Promise<ReadonlyMap<CookingJobStatus, number>> {
    const counts = new Map<CookingJobStatus, number>();
    for (const job of this.jobs.values()) {
      if (job.dueDate === date) {
        counts.set(job.status, (counts.get(job.status) ?? 0) + 1);
      }
    }
    return Promise.resolve(counts);
  }

  unassignedOn(dates: readonly string[]): Promise<CookingJob[]> {
    return Promise.resolve(
      this.sorted(
        (job) => job.status === 'unassigned' && dates.includes(job.dueDate),
      ),
    );
  }

  private kitchenOf(id: string | null): CookingJob['kitchen'] {
    return id === null
      ? null
      : { id, name: this.kitchenNames.get(id) ?? { ar: id, en: id } };
  }

  private findSync(match: (job: CookingJob) => boolean): CookingJob | null {
    return [...this.jobs.values()].find(match) ?? null;
  }

  private sorted(match: (job: CookingJob) => boolean): CookingJob[] {
    return [...this.jobs.values()]
      .filter(match)
      .sort(
        (a, b) =>
          a.dueAt.getTime() - b.dueAt.getTime() || (a.id < b.id ? -1 : 1),
      );
  }
}
