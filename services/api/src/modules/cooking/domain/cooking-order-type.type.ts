/** The kind of a job's order: the orders' `OrderType` (ORDER_TYPES), which the domain cannot import (R8); the mapper's Prisma enum keeps the two equal. */
export type CookingOrderType =
  'ready_meat' | 'carcass' | 'cooked' | 'occasion' | 'adha' | 'mixed';
