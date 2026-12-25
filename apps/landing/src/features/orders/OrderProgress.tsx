import { trackStage } from "./status";

/** How far an order has come, at a glance. The status beside it says the same in words. */
export function OrderProgress({ status }: { status: string }) {
  const stage = trackStage(status);
  if (stage === undefined) return null;
  return (
    <span aria-hidden className="order-progress">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} data-on={n <= stage} />
      ))}
    </span>
  );
}
