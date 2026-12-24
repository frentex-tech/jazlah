import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { OCCASION_ACTIONS } from './occasion-actions.constants';
import type { OccasionAction } from './occasion-action.type';
import type { OccasionActionContext } from './occasion-action-context.type';
import type { OccasionActorType } from './occasion-actor-type.type';
import type { OccasionAdminAction } from './occasion-admin-action.type';
import type { OccasionAudience } from './occasion-audience.type';
import type { OccasionCustomerAction } from './occasion-customer-action.type';
import type { OccasionRequest } from './occasion-request.type';
import type { OccasionTransitionRule } from './occasion-transition-rule.type';

type Subject = Pick<OccasionRequest, 'status' | 'quoteExpiresAt' | 'orderId'>;

/** Nothing is paid in these: an order they link waits for its first payment or was cancelled unpaid. */
const UNPAID = ['needs_quote', 'quoted', 'accepted', 'expired'] as const;
const PAID = ['deposit_paid', 'scheduled'] as const;
/** The statuses a request with an order can be in before it ends. */
const WITH_ORDER = ['accepted', 'deposit_paid', 'scheduled'] as const;
const NO_CONTEXT: OccasionActionContext = {
  orderCancellable: false,
  codBalance: false,
};

/**
 * The request's transitions (contract §3), one table for both the action endpoints and
 * `allowedActions`. The first payment (`pay_deposit`, `pay_full`) makes the order and
 * leaves the status; the captures move it (`capture_*`, by the payment webhook), as do the
 * order's own events (`fulfil` on delivery, `close` when it is cancelled). An unpaid
 * request is cancelled or rejected whether or not it links an order (a waiting order is
 * cancelled with it, an expired one's already was); a paid one's cancel needs its order
 * still cancellable (`OccasionActionContext`). An expired request is quoted again or
 * changed whether or not its order was cancelled at expiry; that order is unlinked then.
 */
export const OCCASION_TRANSITION_RULES: readonly OccasionTransitionRule[] = [
  {
    action: 'quote',
    from: ['needs_quote', 'expired'],
    to: 'quoted',
    who: 'admin',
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
    action: 'pay_balance',
    from: ['deposit_paid'],
    to: null,
    who: 'customer',
    withOrder: true,
  },
  {
    action: 'choose_cod_balance',
    from: ['deposit_paid'],
    to: 'scheduled',
    who: 'customer',
    withOrder: true,
    codBalance: true,
  },
  {
    action: 'cancel',
    from: UNPAID,
    to: 'cancelled',
    who: 'customer',
  },
  {
    action: 'cancel',
    from: PAID,
    to: 'cancelled',
    who: 'customer',
    withOrder: true,
    orderCancellable: true,
  },
  {
    action: 'reject',
    from: UNPAID,
    to: 'cancelled',
    who: 'admin',
  },
  {
    action: 'expire',
    from: ['quoted', 'accepted'],
    to: 'expired',
    who: 'system',
    afterQuoteExpiry: true,
    withoutOrder: true,
  },
  {
    action: 'expire',
    from: ['accepted'],
    to: 'expired',
    who: 'system',
    afterQuoteExpiry: true,
    withOrder: true,
  },
  {
    action: 'capture_deposit',
    from: ['accepted'],
    to: 'deposit_paid',
    who: 'system',
    withOrder: true,
  },
  {
    action: 'capture_full',
    from: ['accepted'],
    to: 'scheduled',
    who: 'system',
    withOrder: true,
  },
  {
    action: 'capture_balance',
    from: ['deposit_paid'],
    to: 'scheduled',
    who: 'system',
    withOrder: true,
  },
  {
    action: 'fulfil',
    from: ['deposit_paid', 'scheduled'],
    to: 'fulfilled',
    who: 'system',
    withOrder: true,
  },
  {
    action: 'close',
    from: WITH_ORDER,
    to: 'cancelled',
    who: 'system',
    withOrder: true,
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
  context: OccasionActionContext,
): boolean {
  const live =
    request.quoteExpiresAt !== null &&
    now.getTime() < request.quoteExpiresAt.getTime();
  return (
    rule.from.includes(request.status) &&
    (rule.withoutOrder !== true || request.orderId === null) &&
    (rule.withOrder !== true || request.orderId !== null) &&
    (rule.orderCancellable !== true || context.orderCancellable) &&
    (rule.codBalance !== true || context.codBalance) &&
    (rule.beforeQuoteExpiry !== true || live) &&
    (rule.afterQuoteExpiry !== true ||
      (request.quoteExpiresAt !== null && !live))
  );
}

/** The rule that lets `who` take `action` on the request now, or null. */
export function occasionRuleFor(
  request: Subject,
  action: OccasionAction,
  who: OccasionActorType,
  now: Date,
  context: OccasionActionContext = NO_CONTEXT,
): OccasionTransitionRule | null {
  return (
    OCCASION_TRANSITION_RULES.find(
      (rule) =>
        rule.action === action &&
        rule.who === who &&
        permits(rule, request, now, context),
    ) ?? null
  );
}

/** The detail's `allowedActions`: what this audience can do now, in the contract's order. */
export function allowedOccasionActions(
  request: Subject,
  audience: 'customer',
  now: Date,
  context?: OccasionActionContext,
): OccasionCustomerAction[];
export function allowedOccasionActions(
  request: Subject,
  audience: 'admin',
  now: Date,
  context?: OccasionActionContext,
): OccasionAdminAction[];
export function allowedOccasionActions(
  request: Subject,
  audience: OccasionAudience,
  now: Date,
  context: OccasionActionContext = NO_CONTEXT,
): OccasionAction[] {
  const actions: readonly OccasionAction[] = OCCASION_ACTIONS[audience];
  return actions.filter(
    (action) =>
      occasionRuleFor(request, action, audience, now, context) !== null,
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
  context: OccasionActionContext = NO_CONTEXT,
): OccasionTransitionRule {
  const rule = occasionRuleFor(request, action, who, now, context);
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
