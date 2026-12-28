import type { Money } from '@common/money/money';
import type {
  NewOrderLine,
  OrderAddressSnapshot,
  priceOrder,
} from '@modules/orders';

/** An animal's schedule order priced from the customer's choices (`AnimalOrderPricer`), before anything is held. */
export type PricedAnimalOrder = Readonly<{
  /** The one line: agreed price + the packaging's, quantity 1. */
  line: NewOrderLine;
  /** The chosen packaging's price; zero without one. */
  packaging: Money;
  /** The delivery address as it is now; null for pickup. */
  address: OrderAddressSnapshot | null;
  /** The order's money as `CreateOrderUseCase` will store it. */
  pricing: ReturnType<typeof priceOrder>;
}>;
