import { Money } from '@common/money/money';
import { isPaidOccasionPayment } from './is-paid-occasion-payment';
import { isPaymentUnderWay } from './is-payment-under-way';
import { OCCASION_CASH_COLLECTED_AT } from './occasion-cash-collected-at.constants';
import type { OccasionOrderPayment } from './occasion-order-payment.type';
import type { OccasionOrderState } from './occasion-order-state.type';
import type { OccasionPaymentPart } from './occasion-payment-part.type';
import type { OccasionRequest } from './occasion-request.type';
import type { OccasionTimelineKind } from './occasion-timeline-kind.type';
import { occasionRuleFor } from './occasion-request.state-machine';
import { refundedPerPayment } from './refunded-per-payment';
import { splitOccasionDeposit } from './split-occasion-deposit';

type Kind = OccasionPaymentPart['part'];

const PAID_KIND: Readonly<Record<Kind, OccasionTimelineKind>> = {
  deposit: 'deposit_paid',
  balance: 'balance_paid',
  full: 'paid_full',
};

/**
 * The detail's `payments[]` (contract §5.3): none until the request is quoted; then
 * `[deposit, balance]` (`[deposit]` when the balance is 0), or `[full]` once paid in full.
 * A part is `paid` (or `refunded` when refunded whole) once its payment was captured (a
 * payment captured late counts as none), `pending` while an attempt of it is under
 * `attemptWindowMs` old, `cod` for a balance in cash (`paid`, method `cod`, once the order
 * is delivered or collected: the cash is collected, §6.2), `due` while it can be paid now,
 * `refunded` when its only capture came late (refunded whole to its card, §6.1), `void`
 * when the request was cancelled before it was paid, whatever its method (nothing is due),
 * else `locked`. `paidAt` is the capture's timeline row (the cash's: `fulfilled`); the
 * balance `opensAt` the deposit's capture.
 */
export function occasionPaymentParts(
  request: OccasionRequest,
  order: OccasionOrderState | null,
  now: Date,
  attemptWindowMs: number,
): OccasionPaymentPart[] {
  if (request.quoted === null || request.depositPct === null) return [];
  const { deposit, balance } = splitOccasionDeposit(
    request.quoted,
    request.depositPct,
  );
  const payments = order?.payments ?? [];
  const refunded =
    order === null ? new Map<string, Money>() : refundedPerPayment(order);
  const captured = (kind: Kind): OccasionOrderPayment | undefined =>
    payments.find((p) => p.part === kind && isPaidOccasionPayment(p));
  const part = (
    kind: Kind,
    amount: Money,
    payable: boolean,
  ): OccasionPaymentPart => {
    const paid = captured(kind);
    const opensAt = kind === 'balance' ? request.depositPaidAt : null;
    if (paid !== undefined) {
      const back: Money = refunded.get(paid.id) ?? Money.zero();
      return {
        part: kind,
        status: back.isLessThan(paid.amount) ? 'paid' : 'refunded',
        amount,
        refunded: back,
        method: paid.method,
        paidAt:
          request.events.find((event) => event.kind === PAID_KIND[kind])
            ?.createdAt ?? null,
        opensAt,
      };
    }
    const base = {
      part: kind,
      amount,
      refunded: Money.zero(),
      method: null,
      paidAt: null,
      opensAt,
    };
    const cod = kind === 'balance' && request.balanceMethod === 'cod';
    if (cod && OCCASION_CASH_COLLECTED_AT.includes(order?.status ?? ''))
      return {
        ...base,
        status: 'paid',
        method: 'cod',
        paidAt:
          request.events.find((event) => event.kind === 'fulfilled')
            ?.createdAt ?? null,
      };
    const late = payments.find((p) => p.part === kind && p.late);
    const lateRefund: OccasionPaymentPart | null =
      late === undefined
        ? null
        : {
            ...base,
            status: 'refunded',
            refunded: late.amount,
            method: late.method,
          };
    if (request.status === 'cancelled')
      return (
        lateRefund ?? { ...base, status: 'void', method: cod ? 'cod' : null }
      );
    if (cod) return { ...base, status: 'cod', method: 'cod' };
    if (
      payments.some(
        (p) => p.part === kind && isPaymentUnderWay(p, now, attemptWindowMs),
      )
    )
      return { ...base, status: 'pending' };
    if (payable) return { ...base, status: 'due' };
    return lateRefund ?? { ...base, status: 'locked' };
  };
  if (captured('full') !== undefined)
    return [part('full', request.quoted, false)];
  const first = part(
    'deposit',
    deposit,
    occasionRuleFor(request, 'pay_deposit', 'customer', now) !== null,
  );
  if (balance.halalas === 0) return [first];
  return [
    first,
    part(
      'balance',
      balance,
      occasionRuleFor(request, 'pay_balance', 'customer', now) !== null,
    ),
  ];
}
