import type { Money } from '@common/money/money';

/** One priced part of a line's unit price: the size, the cutting style, the packaging or the cook option. */
export type PriceComponent = Readonly<{
  kind: 'size' | 'cutting' | 'packaging' | 'cook';
  /** The size id, the cutting style id, the packaging name or the cook option's dish id. */
  optionId: string;
  amount: Money;
}>;
