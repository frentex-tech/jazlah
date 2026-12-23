/**
 * The callers that can ask the orders module to move an order; a customer only cancels their own (`CancelOrderUseCase`);
 * a kitchen user only marks its cooking job's order ready (KIT-API-2, D-4).
 */
export type OrderTransitionActor =
  | Readonly<{ type: 'system'; id: null }>
  | Readonly<{ type: 'customer'; id: string }>
  | Readonly<{ type: 'admin'; id: string }>
  | Readonly<{ type: 'vendor'; id: string; vendorId: string }>
  | Readonly<{ type: 'kitchen'; id: string }>;
