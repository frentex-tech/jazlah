import type { ProductCookOption } from './product-cook-option.type';

/** A product's cook option as admins read it: every one stored, with its dish's state. */
export type AdminCookOption = ProductCookOption &
  Readonly<{
    /** The dish is active (it is offered only then, and only if a kitchen cooks it). */
    isActive: boolean;
  }>;
