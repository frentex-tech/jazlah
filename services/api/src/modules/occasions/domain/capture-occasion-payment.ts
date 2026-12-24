import type { OccasionRequest } from './occasion-request.type';
import { occasionRuleFor } from './occasion-request.state-machine';
import type { OccasionRequestTransition } from './occasion-request-transition.type';
import { splitOccasionDeposit } from './split-occasion-deposit';

/**
 * A payment of the request's order was captured (contract §6.1): the deposit →
 * `deposit_paid` (`scheduled`, with no `balanceDueAt`, when there is no balance), the
 * balance opening now and due at `balanceDueAt` or now, whichever is later; the full amount or the balance →
 * `scheduled`, the balance `online`. Null when the request already moved or ended (a
 * repeat, or a late capture the order refunds): nothing to change.
 */
export function captureOccasionPayment(
  request: OccasionRequest,
  part: 'deposit' | 'balance' | 'full',
  now: Date,
  balanceDueAt: Date,
): OccasionRequestTransition | null {
  const rule = occasionRuleFor(request, `capture_${part}`, 'system', now);
  if (rule === null || rule.to === null) return null;
  const event = {
    actorType: 'system',
    actorId: null,
    note: null,
    at: now,
  } as const;
  if (part === 'deposit') {
    const noBalance =
      request.quoted !== null &&
      request.depositPct !== null &&
      splitOccasionDeposit(request.quoted, request.depositPct).balance
        .halalas === 0;
    return {
      request: {
        ...request,
        status: noBalance ? 'scheduled' : rule.to,
        depositPaidAt: now,
        balanceDueAt: noBalance
          ? null
          : balanceDueAt.getTime() < now.getTime()
            ? now
            : balanceDueAt,
        updatedAt: now,
      },
      event: { ...event, kind: 'deposit_paid' },
    };
  }
  return {
    request: {
      ...request,
      status: rule.to,
      ...(part === 'balance' ? { balanceMethod: 'online' as const } : {}),
      updatedAt: now,
    },
    event: { ...event, kind: part === 'full' ? 'paid_full' : 'balance_paid' },
  };
}
