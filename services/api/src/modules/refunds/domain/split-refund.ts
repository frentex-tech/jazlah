import { Money } from '@common/money/money';
import type { Refundable } from './refundable.type';
import type { RefundChoice } from './refund-choice.type';

/** `amount` by destination: with `card`, to the card as far as it can take it, the rest to the wallet. */
export function splitRefund(
  amount: Money,
  refundable: Refundable,
  choice: RefundChoice,
): { card: Money; wallet: Money } {
  const card =
    choice === 'card'
      ? (Money.min([amount, refundable.card]) ?? Money.zero())
      : Money.zero();
  return { card, wallet: amount.subtract(card) };
}
