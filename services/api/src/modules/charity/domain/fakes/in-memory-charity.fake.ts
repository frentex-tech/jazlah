import { Money } from '@common/money/money';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { CHARITY_SACRIFICE_STATUSES } from '../charity-sacrifice-statuses.constants';
import type { CharityContribution } from '../charity-contribution.type';
import type { CharityExecution } from '../charity-execution.type';
import type { CharitySacrifice } from '../charity-sacrifice.type';
import type { NewCharityContribution } from '../new-charity-contribution.type';
import type { NewCharitySacrifice } from '../new-charity-sacrifice.type';
import type { CharityContributionRepository } from '../ports/charity-contribution.repository.port';
import type { CharitySacrificeRepository } from '../ports/charity-sacrifice.repository.port';

type StoredSacrifice = Omit<CharitySacrifice, 'takenShares' | 'paidShares'>;
type StoredContribution = CharityContribution & { idempotencyKey: string };

/**
 * Both charity repositories over one in-memory store (unit tests only), so shares taken
 * follow the contributions as the database does. `locks` lists the rows locked, in order.
 */
export class InMemoryCharity
  implements CharitySacrificeRepository, CharityContributionRepository
{
  sacrifices: StoredSacrifice[] = [];
  contributions: StoredContribution[] = [];
  locks: string[] = [];
  private nextId = 1;

  constructor(private readonly now: () => Date = () => new Date(0)) {}

  seedSacrifice(sacrifice: Partial<StoredSacrifice> = {}): StoredSacrifice {
    const row: StoredSacrifice = {
      id: `sacrifice-${this.nextId++}`,
      number: this.sacrifices.length + 1,
      animal: 'camel',
      status: 'open',
      totalShares: 7,
      pricePerShare: Money.of(120_000),
      executedAt: null,
      slaughteredAt: null,
      distributionArea: null,
      familiesServed: null,
      proof: [],
      createdAt: this.now(),
      ...sacrifice,
    };
    this.sacrifices = [...this.sacrifices, row];
    return row;
  }

  lockSacrifice(id: string, now: Date): Promise<CharitySacrifice | null> {
    this.locks.push(id);
    return this.findSacrifice(id, now);
  }

  findSacrifice(id: string, now: Date): Promise<CharitySacrifice | null> {
    const row = this.sacrifices.find((sacrifice) => sacrifice.id === id);
    return Promise.resolve(
      row === undefined ? null : this.withShares(row, now),
    );
  }

  async findSacrifices(
    ids: readonly string[],
    now: Date,
  ): Promise<ReadonlyMap<string, CharitySacrifice>> {
    const found = new Map<string, CharitySacrifice>();
    for (const id of ids) {
      const sacrifice = await this.findSacrifice(id, now);
      if (sacrifice !== null) found.set(id, sacrifice);
    }
    return found;
  }

  listSacrifices(
    status: (typeof CHARITY_SACRIFICE_STATUSES)[number] | null,
    page: PageRequest,
    now: Date,
  ): Promise<Page<CharitySacrifice>> {
    const rows = this.sacrifices
      .filter((row) => status === null || row.status === status)
      .map((row) => this.withShares(row, now));
    return Promise.resolve(keysetPage(rows, page));
  }

  createSacrifice(sacrifice: NewCharitySacrifice): Promise<CharitySacrifice> {
    return Promise.resolve(
      this.withShares(this.seedSacrifice(sacrifice), this.now()),
    );
  }

  markFull(id: string): Promise<void> {
    this.sacrifices = this.sacrifices.map((row) =>
      row.id === id ? { ...row, status: 'full' } : row,
    );
    return Promise.resolve();
  }

  markExecuted(
    id: string,
    at: Date,
    { proof, ...details }: CharityExecution,
  ): Promise<void> {
    this.sacrifices = this.sacrifices.map((row) =>
      row.id === id && row.status === 'full'
        ? {
            ...row,
            ...details,
            status: 'executed',
            executedAt: at,
            proof: proof.map(({ kind, url }) => ({ kind, url })),
          }
        : row,
    );
    return Promise.resolve();
  }

  paidContributorIds(sacrificeId: string): Promise<string[]> {
    const paid = this.contributions.filter(
      (row) => row.sacrificeId === sacrificeId && row.status === 'paid',
    );
    return Promise.resolve([...new Set(paid.map((row) => row.userId))]);
  }

  anyOpen(): Promise<boolean> {
    return Promise.resolve(
      this.sacrifices.some((row) => row.status === 'open'),
    );
  }

  findContribution(id: string): Promise<CharityContribution | null> {
    return Promise.resolve(
      this.contributions.find((row) => row.id === id) ?? null,
    );
  }

  lockContribution(id: string): Promise<CharityContribution | null> {
    this.locks.push(id);
    return this.findContribution(id);
  }

  findByKey(
    userId: string,
    idempotencyKey: string,
  ): Promise<CharityContribution | null> {
    return Promise.resolve(
      this.contributions.find(
        (row) => row.userId === userId && row.idempotencyKey === idempotencyKey,
      ) ?? null,
    );
  }

  createContribution(
    contribution: NewCharityContribution,
  ): Promise<CharityContribution> {
    const row: StoredContribution = {
      id: `contribution-${this.nextId++}`,
      status: 'pending_payment',
      paidAt: null,
      ...contribution,
    };
    this.contributions = [...this.contributions, row];
    return Promise.resolve(row);
  }

  listOfUser(
    userId: string,
    page: PageRequest,
  ): Promise<Page<CharityContribution>> {
    return Promise.resolve(
      keysetPage(
        this.contributions.filter((row) => row.userId === userId),
        page,
      ),
    );
  }

  listOfSacrifice(
    sacrificeId: string,
    page: PageRequest,
  ): Promise<Page<CharityContribution>> {
    return Promise.resolve(
      keysetPage(
        this.contributions.filter((row) => row.sacrificeId === sacrificeId),
        page,
      ),
    );
  }

  markPaid(id: string, at: Date): Promise<void> {
    this.updateContribution(id, {
      status: 'paid',
      paidAt: at,
      expiresAt: null,
    });
    return Promise.resolve();
  }

  markFailed(id: string): Promise<void> {
    this.updateContribution(id, { status: 'failed', expiresAt: null });
    return Promise.resolve();
  }

  heldOfUser(userId: string, now: Date): Promise<CharityContribution[]> {
    return Promise.resolve(
      this.contributions.filter(
        (row) =>
          row.userId === userId &&
          row.status === 'pending_payment' &&
          row.expiresAt !== null &&
          row.expiresAt > now,
      ),
    );
  }

  expiredHolds(now: Date, limit: number): Promise<CharityContribution[]> {
    return Promise.resolve(
      this.contributions
        .filter(
          (row) =>
            row.status === 'pending_payment' &&
            row.expiresAt !== null &&
            row.expiresAt <= now,
        )
        .slice(0, limit),
    );
  }

  private updateContribution(
    id: string,
    changes: Partial<StoredContribution>,
  ): void {
    this.contributions = this.contributions.map((row) =>
      row.id === id ? { ...row, ...changes } : row,
    );
  }

  private withShares(row: StoredSacrifice, now: Date): CharitySacrifice {
    const mine = this.contributions.filter((c) => c.sacrificeId === row.id);
    const paidShares = sum(mine.filter((c) => c.status === 'paid'));
    const held = sum(
      mine.filter(
        (c) =>
          c.status === 'pending_payment' &&
          c.expiresAt !== null &&
          c.expiresAt > now,
      ),
    );
    return { ...row, paidShares, takenShares: paidShares + held };
  }
}

function sum(rows: readonly CharityContribution[]): number {
  return rows.reduce((total, row) => total + row.shares, 0);
}
