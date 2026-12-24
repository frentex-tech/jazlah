import type { OrderStatusKey } from "@/content/orders";

const STAGES: Partial<Record<OrderStatusKey, number>> = {
  pending_payment: 0,
  new: 1,
  confirmed: 2,
  preparing: 3,
  ready: 3,
  picked_up: 4,
  out_for_delivery: 4,
  delivered: 5,
  collected: 5,
};

/** How far an order has come, at a glance. The status beside it says the same in words. */
export function OrderProgress({ status }: { status: string }) {
  const stage = STAGES[status as OrderStatusKey];
  if (stage === undefined) return null;
  return (
    <span aria-hidden className="order-progress">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} data-on={n <= stage} />
      ))}
    </span>
  );
}
