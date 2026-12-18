import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { CHARITY_SACRIFICE_STATUSES } from '../charity-sacrifice-statuses.constants';
import type { CharityExecution } from '../charity-execution.type';
import type { CharitySacrifice } from '../charity-sacrifice.type';
import type { NewCharitySacrifice } from '../new-charity-sacrifice.type';

export const CHARITY_SACRIFICES = Symbol('CHARITY_SACRIFICES');

/** The sacrifices (table `charity_sacrifices`); shares taken count paid ones and holds alive at `now`. */
export interface CharitySacrificeRepository {
  /** The sacrifice with its row locked for the rest of the transaction; null for none. */
  lockSacrifice(id: string, now: Date): Promise<CharitySacrifice | null>;

  findSacrifice(id: string, now: Date): Promise<CharitySacrifice | null>;

  /** Several at once, by id (missing ones left out). */
  findSacrifices(
    ids: readonly string[],
    now: Date,
  ): Promise<ReadonlyMap<string, CharitySacrifice>>;

  /** Newest first, optionally of one status. */
  listSacrifices(
    status: (typeof CHARITY_SACRIFICE_STATUSES)[number] | null,
    page: PageRequest,
    now: Date,
  ): Promise<Page<CharitySacrifice>>;

  /** A new open sacrifice, numbered after the others. */
  createSacrifice(sacrifice: NewCharitySacrifice): Promise<CharitySacrifice>;

  /** Marks a locked open sacrifice full. */
  markFull(id: string): Promise<void>;

  /** Marks a locked full sacrifice executed at `at`, with its proof. */
  markExecuted(
    id: string,
    at: Date,
    execution: CharityExecution,
  ): Promise<void>;

  /** Whether any sacrifice is open. */
  anyOpen(): Promise<boolean>;
}
