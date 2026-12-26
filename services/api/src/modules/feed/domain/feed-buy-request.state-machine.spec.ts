import { AppError } from '@common/errors/app-error';
import { assertVisibleBuyRequest } from './assert-visible-buy-request';
import { feedBuyRequestFixture } from './fakes/in-memory-feed-buy-requests.fake';
import type { FeedBuyRequestAction } from './feed-buy-request-action.type';
import type { FeedBuyRequestStatus } from './feed-buy-request-status.type';
import {
  assertBuyRequestAction,
  buyRequestAllowedActions,
  buyRequestStatusAt,
} from './feed-buy-request.state-machine';
import { feedBuyRequestTitles } from './feed-buy-request-titles';
import { firstNameOf } from './first-name-of';

const EXPIRES = new Date('2027-01-05T20:59:59.000Z');

function outcome(status: FeedBuyRequestStatus, action: FeedBuyRequestAction) {
  try {
    return assertBuyRequestAction(status, action) ? 'move' : 'no-op';
  } catch (error) {
    return error instanceof AppError ? [error.code, error.details] : error;
  }
}

describe('feed buy request state machine (feed.md §2.3)', () => {
  it.each([
    ['open', 'edit', 'move'],
    ['open', 'close', 'move'],
    ['closed', 'close', 'no-op'],
  ] as const)('%s + %s is a %s', (status, action, expected) => {
    expect(outcome(status, action)).toBe(expected);
  });

  it.each([
    ['closed', 'edit'],
    ['expired', 'edit'],
    ['expired', 'close'],
    ['removed', 'edit'],
    ['removed', 'close'],
  ] as const)('refuses %s + %s', (status, action) => {
    expect(outcome(status, action)).toEqual([
      'FEED_BUY_REQUEST_ACTION_NOT_ALLOWED',
      { status, action },
    ]);
  });

  it('offers edit and close while open, nothing after', () => {
    expect(buyRequestAllowedActions('open', false)).toEqual(['edit', 'close']);
    for (const status of ['closed', 'expired', 'removed'] as const) {
      expect(buyRequestAllowedActions(status, false)).toEqual([]);
    }
  });

  it('offers a banned owner only close while open (K-11)', () => {
    expect(buyRequestAllowedActions('open', true)).toEqual(['close']);
    for (const status of ['closed', 'expired', 'removed'] as const) {
      expect(buyRequestAllowedActions(status, true)).toEqual([]);
    }
  });

  it('reads an open request expired from expiresAt on (D-7)', () => {
    const request = { status: 'open' as const, expiresAt: EXPIRES };
    expect(buyRequestStatusAt(request, new Date(EXPIRES.getTime() - 1))).toBe(
      'open',
    );
    expect(buyRequestStatusAt(request, EXPIRES)).toBe('expired');
    expect(buyRequestStatusAt({ ...request, status: 'closed' }, EXPIRES)).toBe(
      'closed',
    );
  });
});

describe('assertVisibleBuyRequest', () => {
  const now = new Date('2026-12-26T09:00:00.000Z');

  it.each([
    ['closed', feedBuyRequestFixture({ status: 'closed' }), 'closed'],
    ['expired', feedBuyRequestFixture({ expiresAt: now }), 'expired'],
    ['removed', feedBuyRequestFixture({ status: 'removed' }), 'removed'],
    ['unknown', null, null],
    [
      'a disabled requester’s',
      feedBuyRequestFixture({ requesterActive: false }),
      null,
    ],
  ])('hides a %s request with its reason', (_label, request, reason) => {
    expect(() => assertVisibleBuyRequest(request, now)).toThrow(
      expect.objectContaining({
        code: 'FEED_BUY_REQUEST_NOT_FOUND',
        details: { reason },
      }) as Error,
    );
  });

  it('shows an open one', () => {
    const request = feedBuyRequestFixture();
    expect(assertVisibleBuyRequest(request, now)).toBe(request);
  });
});

describe('feedBuyRequestTitles', () => {
  const type = feedBuyRequestFixture().type;

  it.each([
    [5, 'ton', 'مطلوب 5 طن برسيم', 'Wanted: 5 tons of alfalfa'],
    [200, 'bag', 'مطلوب 200 كيس برسيم', 'Wanted: 200 bags of alfalfa'],
    [3, 'bag', 'مطلوب 3 أكياس برسيم', 'Wanted: 3 bags of alfalfa'],
    [10, 'bale', 'مطلوب 10 بالات برسيم', 'Wanted: 10 bales of alfalfa'],
    [1, 'bale', 'مطلوب 1 بالة برسيم', 'Wanted: 1 bale of alfalfa'],
    [11, 'kg', 'مطلوب 11 كجم برسيم', 'Wanted: 11 kg of alfalfa'],
    [1, 'ton', 'مطلوب 1 طن برسيم', 'Wanted: 1 ton of alfalfa'],
    [1, 'kg', 'مطلوب 1 كجم برسيم', 'Wanted: 1 kg of alfalfa'],
  ] as const)('%i %s', (quantity, unit, titleAr, titleEn) => {
    expect(feedBuyRequestTitles({ quantity, unit, type })).toEqual({
      titleAr,
      titleEn,
    });
  });
});

describe('firstNameOf (D-4)', () => {
  it.each([
    ['منصور العتيبي', 'منصور'],
    ['  خالد  ', 'خالد'],
    ['', null],
    ['   ', null],
    [null, null],
  ])('%j → %j', (fullName, expected) => {
    expect(firstNameOf(fullName)).toBe(expected);
  });
});
