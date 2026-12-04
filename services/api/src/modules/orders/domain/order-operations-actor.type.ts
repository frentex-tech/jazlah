import type { OrderTransitionActor } from './order-transition-actor.type';
export type OrderOperationsActor = Exclude<
  OrderTransitionActor,
  { type: 'system' }
>;
