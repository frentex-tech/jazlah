import type { FeedSortCursor } from './feed-sort-cursor.type';

const TEXT = /^[A-Za-z0-9_-]{1,300}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const HASH = /^[0-9a-f]{16}$/;

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // Not JSON: not a cursor this API wrote; the caller answers null for it.
    return undefined;
  }
}

function isSortValue(value: unknown): value is string | number {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'string' || !ISO_TIME.test(value)) return false;
  const time = new Date(value);
  return !Number.isNaN(time.getTime()) && time.toISOString() === value;
}

/** The cursor `encodeFeedSortCursor` wrote, or null for anything else (tampered or foreign text). */
export function decodeFeedSortCursor(text: string): FeedSortCursor | null {
  if (!TEXT.test(text)) return null;
  const parsed = parseJson(Buffer.from(text, 'base64url').toString('utf8'));
  if (
    !Array.isArray(parsed) ||
    parsed.length !== 3 ||
    !isSortValue(parsed[0]) ||
    typeof parsed[1] !== 'string' ||
    !UUID.test(parsed[1]) ||
    typeof parsed[2] !== 'string' ||
    !HASH.test(parsed[2])
  ) {
    return null;
  }
  return { sortValue: parsed[0], id: parsed[1], filterHash: parsed[2] };
}
