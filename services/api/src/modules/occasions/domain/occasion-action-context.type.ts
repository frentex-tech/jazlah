/**
 * What the state machine can't see on the request itself (#122): whether its order can
 * still be cancelled by the customer (`pending_payment`, `new` or `confirmed`) and
 * whether the balance may be paid in cash now (contract §4.3). Both false by default.
 */
export type OccasionActionContext = Readonly<{
  orderCancellable: boolean;
  codBalance: boolean;
}>;
