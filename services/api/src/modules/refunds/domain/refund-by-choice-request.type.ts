import type { Money } from '@common/money/money';
import type { RefundChoice } from './refund-choice.type';

/**
 * A refund the way an admin or customer asks for it (`RefundOrderByChoiceUseCase`):
 * `amount` null for everything still refundable; `choice` `card` sends what the card
 * takes and the rest to the wallet. Each part is made once per `idempotencyKey`.
 */
export type RefundByChoiceRequest = Readonly<{
  orderId: string;
  amount: Money | null;
  choice: RefundChoice;
  reason: string;
  actorId: string | null;
  idempotencyKey: string;
}>;
