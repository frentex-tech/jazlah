import { AppError } from '@common/errors/app-error';
import { decodeFeedSortCursor } from './decode-feed-sort-cursor';
import { encodeFeedSortCursor } from './encode-feed-sort-cursor';
import { hashFeedQuery } from './hash-feed-query';
import { readFeedSortCursor } from './read-feed-sort-cursor';

const ID = '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21';
const HASH = hashFeedQuery({
  sort: 'nearest',
  near: { latitude: 24.7, longitude: 46.6 },
});
const encoded = (value: unknown): string =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

describe('feed sort cursors', () => {
  it.each([
    ['newest', '2026-12-25T09:00:00.000Z'],
    ['price', 3800],
    ['nearest', 12_345.678_901_234],
  ])('round-trips a %s cursor', (_label, sortValue) => {
    const cursor = { sortValue, id: ID, filterHash: HASH };
    expect(decodeFeedSortCursor(encodeFeedSortCursor(cursor))).toEqual(cursor);
  });

  it.each([
    ['empty', ''],
    ['not base64url', 'a+b/c='],
    ['not JSON', Buffer.from('nope').toString('base64url')],
    ['two parts', encoded([1, ID])],
    ['an object', encoded({ a: 1 })],
    ['a bad id', encoded([1, 'x', HASH])],
    ['an upper-case id', encoded([1, ID.toUpperCase(), HASH])],
    ['a bad hash', encoded([1, ID, 'zz'])],
    ['an impossible time', encoded(['2026-02-30T10:00:00.000Z', ID, HASH])],
    [
      'a time without milliseconds',
      encoded(['2026-12-25T09:00:00Z', ID, HASH]),
    ],
    ['a boolean value', encoded([true, ID, HASH])],
    ['a null value', encoded([null, ID, HASH])],
  ])('refuses %s', (_label, text) => {
    expect(decodeFeedSortCursor(text)).toBeNull();
  });

  it('hashes the same query the same whatever the key order, and another one differently', () => {
    expect(hashFeedQuery({ a: 1, b: 'x' })).toBe(
      hashFeedQuery({ b: 'x', a: 1 }),
    );
    expect(hashFeedQuery({ a: 1, b: undefined })).toBe(hashFeedQuery({ a: 1 }));
    expect(hashFeedQuery({ a: 1 })).not.toBe(hashFeedQuery({ a: 2 }));
  });

  describe('readFeedSortCursor', () => {
    const price = (sortValue: number) =>
      encodeFeedSortCursor({ sortValue, id: ID, filterHash: HASH });
    const text = encodeFeedSortCursor({
      sortValue: 10.5,
      id: ID,
      filterHash: HASH,
    });

    it('reads a whole price up to the int column', () => {
      expect(readFeedSortCursor(price(2_147_483_647), HASH, 'integer')).toEqual(
        { sortValue: 2_147_483_647, id: ID },
      );
    });

    it('is null without a cursor', () => {
      expect(readFeedSortCursor(undefined, HASH, 'number')).toBeNull();
    });

    it('reads a cursor of the same query', () => {
      expect(readFeedSortCursor(text, HASH, 'number')).toEqual({
        sortValue: 10.5,
        id: ID,
      });
    });

    it.each([
      ['another query', text, hashFeedQuery({ sort: 'newest' }), 'number'],
      ['a value of the wrong kind', text, HASH, 'string'],
      ['foreign text', 'abc', HASH, 'number'],
      ['a fractional price', text, HASH, 'integer'],
      ['a price past the int column', price(2_147_483_648), HASH, 'integer'],
      ['a price of 1e20', price(1e20), HASH, 'integer'],
    ] as const)('refuses %s on `cursor`', (_label, cursor, hash, expect_) => {
      let caught: unknown;
      try {
        readFeedSortCursor(cursor, hash, expect_);
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(AppError);
      expect((caught as AppError).details).toEqual([
        { field: 'cursor', constraints: ['isFeedCursor'] },
      ]);
    });
  });
});
