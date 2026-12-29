import type { RESERVED_ANIMAL_CUSTOMER_ACTIONS } from './reserved-animal-customer-actions.constants';

export type ReservedAnimalCustomerAction =
  (typeof RESERVED_ANIMAL_CUSTOMER_ACTIONS)[number];
