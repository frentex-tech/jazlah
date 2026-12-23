import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { isQuoteExpired } from './is-quote-expired';
import { OCCASION_ACTIONS } from './occasion-actions.constants';
import type { OccasionAction } from './occasion-action.type';
import type { OccasionActorType } from './occasion-actor-type.type';
import type { OccasionAdminAction } from './occasion-admin-action.type';
import type { OccasionAudience } from './occasion-audience.type';
import type { OccasionCustomerAction } from './occasion-customer-action.type';
import type { OccasionRequest } from './occasion-request.type';
import type { OccasionTransitionRule } from './occasion-transition-rule.type';

type Subject = Pick<OccasionRequest, 'status' | 'quoteExpiresAt' | 'orderId'>;

const UNPAID = ['needs_quote', 'quoted', 'accepted', 'expired'] as const;

/**
 * The request's transitions (contract §3), one table for both the action endpoints and
 * `allowedActions`. #121 has only requests without an order; #122 adds `pay_balance` and
 * `choose_cod_balance` from `deposit_paid`, the paid cancel, the payment webhook moves and
 * the expiry of an accepted request whose order waits.
 */
export const OCCASION_TRANSITION_RULES: readonly OccasionTransitionRule[] = [
  {
    action: 'quote',
    from: ['needs_quote', 'expired'],
    to: 'quoted',
    who: 'admin',
    withoutOrder: true,
  },
  {
    action: 'accept',
    from: ['quoted'],
    to: 'accepted',
    who: 'customer',
    beforeQuoteExpiry: true,
  },
  {
    action: 'request_change',
    from: ['quoted', 'expired'],
    to: 'needs_quote',
    who: 'customer',
    withoutOrder: true,
  },
  {
    action: 'pay_deposit',
    from: ['accepted'],
    to: null,
    who: 'customer',
    beforeQuoteExpiry: true,
  },
  {
    action: 'pay_full',
    from: ['accepted'],
    to: null,
    who: 'customer',
    beforeQuoteExpiry: true,
  },
  {
    action: 'cancel',
    from: UNPAID,
    to: 'cancelled',
    who: 'customer',
    withoutOrder: true,
  },
  {
    action: 'reject',
    from: UNPAID,
    to: 'cancelled',
    who: 'admin',
    withoutOrder: true,
  },
  {
    action: 'expire',
    from: ['quoted', 'accepted'],
    to: 'expired',
    who: 'system',
    afterQuoteExpiry: true,
    withoutOrder: true,
  },
];

/** Actions refused with OCCASION_QUOTE_EXPIRED rather than OCCASION_ACTION_NOT_ALLOWED once the quote ran out. */
const NEEDS_LIVE_QUOTE: readonly OccasionAction[] = [
  'accept',
  'pay_deposit',
  'pay_full',
];

function permits(
  rule: OccasionTransitionRule,
  request: Subject,
  now: Date,
): boolean {
  return (
    rule.from.includes(request.status) &&
    (rule.withoutOrder !== true || request.orderId === null) &&
    (rule.beforeQuoteExpiry !== true ||
      (request.quoteExpiresAt !== null &&
        now.getTime() < request.quoteExpiresAt.getTime())) &&
    (rule.afterQuoteExpiry !== true || isQuoteExpired(request, now))
  );
}

/** The rule that lets `who` take `action` on the request now, or null. */
export function occasionRuleFor(
  request: Subject,
  action: OccasionAction,
  who: OccasionActorType,
  now: Date,
): OccasionTransitionRule | null {
  return (
    OCCASION_TRANSITION_RULES.find(
      (rule) =>
        rule.action === action &&
        rule.who === who &&
        permits(rule, request, now),
    ) ?? null
  );
}

/** The detail's `allowedActions`: what this audience can do now, in the contract's order. */
export function allowedOccasionActions(
  request: Subject,
  audience: 'customer',
  now: Date,
): OccasionCustomerAction[];
export function allowedOccasionActions(
  request: Subject,
  audience: 'admin',
  now: Date,
): OccasionAdminAction[];
export function allowedOccasionActions(
  request: Subject,
  audience: OccasionAudience,
  now: Date,
): OccasionAction[] {
  const actions: readonly OccasionAction[] = OCCASION_ACTIONS[audience];
  return actions.filter(
    (action) => occasionRuleFor(request, action, audience, now) !== null,
  );
}

/**
 * The rule for the action, or the error it answers: OCCASION_QUOTE_EXPIRED when accepting
 * or paying a quote that ran out (an `expired` request included), QUOTE_NOT_ALLOWED for an
 * admin quote from a wrong status, otherwise OCCASION_ACTION_NOT_ALLOWED with
 * `{ status, action }`.
 */
export function assertOccasionAction(
  request: Subject,
  action: OccasionAction,
  who: OccasionActorType,
  now: Date,
): OccasionTransitionRule {
  const rule = occasionRuleFor(request, action, who, now);
  if (rule !== null) return rule;
  if (
    NEEDS_LIVE_QUOTE.includes(action) &&
    (request.status === 'expired' ||
      ((request.status === 'quoted' || request.status === 'accepted') &&
        request.quoteExpiresAt !== null &&
        now.getTime() >= request.quoteExpiresAt.getTime()))
  ) {
    throw new AppError(ErrorCode.OCCASION_QUOTE_EXPIRED);
  }
  if (action === 'quote') {
    throw new AppError(ErrorCode.QUOTE_NOT_ALLOWED, {
      details: { status: request.status },
    });
  }
  throw new AppError(ErrorCode.OCCASION_ACTION_NOT_ALLOWED, {
    details: { status: request.status, action },
  });
}
