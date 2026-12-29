/** The customer's `allowedActions` (animals.md §2.2), in the contract's order. */
export const RESERVED_ANIMAL_CUSTOMER_ACTIONS = [
  'pay_deposit',
  'schedule',
  'link_occasion',
  'cancel',
] as const;
