import type { PageCursor } from './page-cursor.type';

/**
 * The opaque text a client sends back as `cursor` for the next page: base64url of the
 * creation time, the id and the rank when there is one. Clients must not read or build it.
 */
export function encodePageCursor(cursor: PageCursor): string {
  return Buffer.from(
    JSON.stringify(
      cursor.rank === undefined
        ? [cursor.createdAt.toISOString(), cursor.id]
        : [cursor.createdAt.toISOString(), cursor.id, cursor.rank],
    ),
  ).toString('base64url');
}
