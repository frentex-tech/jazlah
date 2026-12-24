import type { Money } from '@common/money/money';

/** A cook option an admin sets on a product (KIT-API-1): the dish and its extra per unit. */
export type CookOptionInput = Readonly<{ dishId: string; extraPrice: Money }>;
