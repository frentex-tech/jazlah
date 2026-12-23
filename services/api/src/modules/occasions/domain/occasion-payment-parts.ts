import { Money } from '@common/money/money';
import { isPaymentUnderWay } from './is-payment-under-way';
import { OCCASION_ATTEMPT_WINDOW_MS } from './occasion-attempt-window-ms.constants';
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
 * `[deposit, balance]`, or `[full]` once paid in full. A part is `paid` (or `refunded`
 * when refunded whole) once its payment was captured, `pending` while an attempt of it is
 * under way, `cod` for a balance in cash, `due` while it can be paid now, else `locked`.
 * `paidAt` is the capture's timeline row; the balance `opensAt` the deposit's capture.
 */
export function occasionPaymentParts(
  request: OccasionRequest,
  order: OccasionOrderState | null,
  now: Date,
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
    payments.find(
      (p) =>
        p.part === kind && (p.status === 'captured' || p.status === 'refunded'),
    );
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
    if (kind === 'balance' && request.balanceMethod === 'cod')
      return { ...base, status: 'cod', method: 'cod' };
    if (
      payments.some(
        (p) =>
          p.part === kind &&
          isPaymentUnderWay(p, now, OCCASION_ATTEMPT_WINDOW_MS),
      )
    )
      return { ...base, status: 'pending' };
    return { ...base, status: payable ? 'due' : 'locked' };
  };
  if (captured('full') !== undefined)
    return [part('full', request.quoted, false)];
  return [
    part(
      'deposit',
      deposit,
      occasionRuleFor(request, 'pay_deposit', 'customer', now) !== null,
    ),
    part(
      'balance',
      balance,
      occasionRuleFor(request, 'pay_balance', 'customer', now) !== null,
    ),
  ];
}
