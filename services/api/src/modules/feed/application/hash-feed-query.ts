import { hashRequestBody } from '@common/crypto/hash-request-body';

/** The `filterHash` of a feed cursor: the query's filters and sort, canonical (a field left out is a field not sent). */
export function hashFeedQuery(
  query: Readonly<Record<string, unknown>>,
): string {
  return hashRequestBody(query).slice(0, 16);
}
