import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { decodeFeedSortCursor } from './decode-feed-sort-cursor';

/**
 * The page start a `cursor` query value names, for the query whose `hashFeedQuery` is
 * `filterHash`; null without a cursor. VALIDATION_FAILED on `cursor` for text this API
 * did not write, a cursor of another query (filters or sort), or a sort value of the
 * wrong kind (`expect`: `string` for an ISO time, `integer` for a price in halalas, a
 * safe integer within the `int` column, `number` for a distance).
 */
export function readFeedSortCursor(
  text: string | undefined,
  filterHash: string,
  expect: 'string' | 'number' | 'integer',
): { sortValue: string | number; id: string } | null {
  if (text === undefined) return null;
  const cursor = decodeFeedSortCursor(text);
  if (
    cursor === null ||
    cursor.filterHash !== filterHash ||
    !isOfKind(cursor.sortValue, expect)
  ) {
    throw new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [{ field: 'cursor', constraints: ['isFeedCursor'] }],
    });
  }
  return { sortValue: cursor.sortValue, id: cursor.id };
}

/** The largest PostgreSQL `int`: a price beyond it can only come from a forged cursor. */
const MAX_INT = 2_147_483_647;

function isOfKind(
  value: string | number,
  expect: 'string' | 'number' | 'integer',
): boolean {
  if (expect !== 'integer') return typeof value === expect;
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    Math.abs(value) <= MAX_INT
  );
}
