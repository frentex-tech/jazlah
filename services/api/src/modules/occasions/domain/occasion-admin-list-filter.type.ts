import type { OccasionRequestStatus } from './occasion-request-status.type';

/**
 * The admin list's filters (contract §5.2). Without `status`, `needs_quote` rows come first,
 * then the rest, each newest first. `search` holds what the typed text matched, either of
 * which selects a row: a request number (`parseOccasionNumber`), or the customers whose name
 * or mobile matched (looked up by the use case in the customers module; empty for none).
 */
export type OccasionAdminListFilter = Readonly<{
  status?: OccasionRequestStatus | undefined;
  search?:
    Readonly<{ number: number | null; userIds: readonly string[] }> | undefined;
  /** Event days from this one, `yyyy-MM-dd`, included. */
  eventFrom?: string | undefined;
  /** Event days up to this one, included. */
  eventTo?: string | undefined;
  /** Only `deposit_paid` requests whose balance is marked overdue. */
  balanceOverdue?: boolean | undefined;
}>;
